
import React, { useState, useEffect, useCallback } from 'react';
import { CartItem, Store, Order, CategoryID, UserProfile, Language } from '../types';

import { MapPin, User, Banknote, Landmark, CheckCircle, Camera, X, AlertCircle, Navigation, ShoppingCart, Plus, Minus, FileText, ShieldCheck } from 'lucide-react';

import { TRANSLATIONS } from '../constants';
import { getRibs, Rib } from '../lib/ribService';
import { compressDataUrl } from '../lib/imageUtils';

import { getCityFromCoordinates, isLocationServiceable } from '../lib/location';

interface CheckoutProps {
  language: Language;
  user: UserProfile | null;
  cart: CartItem[];
  textOrder: string;
  prescriptionImage: string | null;
  total: number;
  deliveryFee?: number;
  selectedStore: Store | null;
  selectedCategory: CategoryID;
  onPlaceOrder: (order: Order) => void;
  onUpdateCartItem?: (index: number, quantity: number) => void;
  onRemoveCartItem?: (index: number) => void;
  onClearCart?: () => void;
  onBack?: () => void;
}

const Checkout: React.FC<CheckoutProps> = ({
  language, user, cart, total, deliveryFee = 15, textOrder, prescriptionImage, selectedStore, selectedCategory,
  onPlaceOrder, onUpdateCartItem, onRemoveCartItem, onClearCart, onBack
}) => {
  const [location, setLocation] = useState<{ lat: number, lng: number, city?: string } | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'method' | 'rib' | 'receipt'>('method');
  const [method, setMethod] = useState<'cash' | 'transfer'>('cash');
  const [selectedRib, setSelectedRib] = useState<string | null>(null);
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [ribs, setRibs] = useState<Rib[]>([]);
  const [notification, setNotification] = useState<string | null>(null);
  const [deliveryNote, setDeliveryNote] = useState('');

  // Memoize t function to prevent infinite loop in useEffect
  const t = useCallback((key: string) => TRANSLATIONS[language][key] || key, [language]);

  useEffect(() => {
    getRibs().then(setRibs);
  }, []);

  const handleRibClick = async (rib: string) => {
    try {
      await navigator.clipboard.writeText(rib);
      setNotification(t('ribCopied'));
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
    setSelectedRib(rib);
    // Determine if we wait or immediate transition
    // User wants "notify user when u click on it"
    // We can delay slightly or just let the toast show on this screen if it stays, 
    // BUT we usually transition to 'receipt'.
    // The previous code did: setSelectedRib(item.rib); setPaymentStep('receipt');
    setPaymentStep('receipt');
  };

  const requestLocation = useCallback(async () => {
    setIsLocating(true);
    setLocError(null);

    try {
      const { Geolocation } = await import('@capacitor/geolocation');

      // Check/Request permissions first
      try {
        const status = await Geolocation.checkPermissions();
        if (status.location !== 'granted') {
          const request = await Geolocation.requestPermissions();
          if (request.location !== 'granted') {
            throw new Error('PERMISSION_DENIED');
          }
        }

        const coordinates = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 3000
        });

        const { latitude, longitude } = coordinates.coords;
        // Still get city for display purposes
        const city = await getCityFromCoordinates(latitude, longitude);

        setLocation({ lat: latitude, lng: longitude, city });

        if (!isLocationServiceable(latitude, longitude)) {
          setLocError(t('notAvailableInYourCity'));
        }
      } catch (capError: any) {
        console.warn('Capacitor Geolocation failed, trying fallback...', capError);

        // Fallback to standard web API
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              const { latitude, longitude } = pos.coords;
              const city = await getCityFromCoordinates(latitude, longitude);
              setLocation({ lat: latitude, lng: longitude, city });
              if (!isLocationServiceable(latitude, longitude)) {
                setLocError(t('notAvailableInYourCity'));
              }
            },
            (navError) => {
              console.error('Fallback location error:', navError);
              handleLocationError(navError);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
        } else {
          handleLocationError(capError);
        }
      }

    } catch (error: any) {
      console.error('Location init error:', error);
      handleLocationError(error);
    } finally {
      setIsLocating(false);
    }
  }, [t]);

  const handleLocationError = (error: any) => {
    if (error.message === 'PERMISSION_DENIED' || error.code === 1) {
      setLocError(t('permissionDenied'));
    } else if (error.code === 3) { // Timeout
      setLocError("Timeout. Veuillez réessayer.");
    } else if (error.code === 2) { // Position Unavailable
      setLocError("Position indisponible. Activez le GPS.");
    } else {
      setLocError(error.message || t('geolocationNotSupported')); // Show specific error if available
    }
  };

  useEffect(() => { requestLocation(); }, [requestLocation]);

  const handleConfirm = async () => {
    if (!user || !location) return;
    if (method === 'transfer' && !receiptImage) {
      alert(t('pleaseUploadReceipt'));
      return;
    }

    setIsUploading(true);
    // ID will be generated by the database (UUID)

    try {
      // Compress images aggressively to reduce database size (max 600px width, 40% quality)
      let receiptBase64: string | undefined;
      let prescriptionBase64: string | undefined;

      if (receiptImage) {
        const compressed = await compressDataUrl(receiptImage, 600, 0.4);
        receiptBase64 = compressed.split(',')[1]; // Remove data URL prefix
      }

      if (prescriptionImage) {
        const compressed = await compressDataUrl(prescriptionImage, 600, 0.4);
        prescriptionBase64 = compressed.split(',')[1]; // Remove data URL prefix
      }

      const order: Order = {
        id: '', // Will be filled by DB
        userId: user.id || undefined,
        storeId: selectedStore?.id,
        customerName: user.fullName,
        phone: user.phone || user.email || '',
        location,
        items: cart,
        textOrder: textOrder || undefined,
        delivery_note: deliveryNote || undefined,
        prescriptionImage: prescriptionBase64,
        paymentReceiptImage: receiptBase64,
        total,
        status: 'pending',
        paymentMethod: method,
        rib: selectedRib || undefined,
        timestamp: Date.now(),
        category: selectedCategory,
        storeName: selectedStore?.name,
        deliveryFee
      };

      await onPlaceOrder(order);
    } catch (e) {
      console.error(e);
      alert(t('errorUploadingImages'));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6 pb-40 relative">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">{t('finalize')}</h2>
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
            <User className="w-4 h-4 text-orange-600" />
            <p className="text-sm font-bold text-slate-700">{user?.fullName} • {user?.phone || user?.email}</p>
          </div>
        </div>
        {onBack && (
          <button onClick={onBack} className="p-4 bg-slate-100 rounded-2xl active:scale-95 transition-all">
            <X className="w-6 h-6 text-slate-600" />
          </button>
        )}
      </div>

      {notification && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-6 py-3 rounded-full shadow-xl animate-in fade-in slide-in-from-top-4 pointer-events-none">
          <p className="text-sm font-bold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            {notification}
          </p>
        </div>
      )}

      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider px-2">{t('yourOrder')}</h3>
        <div className="space-y-3">
          {cart.map((item, idx) => (
            <div key={idx} className="bg-white border-2 border-slate-50 rounded-3xl p-4 shadow-sm space-y-3 relative group">
              <div className="flex gap-4">
                {item.product?.image || item.image_base64 ? (
                  <div className="w-20 h-20 bg-slate-100 rounded-2xl overflow-hidden shrink-0 border border-slate-100">
                    <img
                      src={item.image_base64 ? (item.image_base64.startsWith('data:') ? item.image_base64 : `data:image/jpeg;base64,${item.image_base64}`) : item.product?.image}
                      className="w-full h-full object-cover"
                      alt=""
                    />
                  </div>
                ) : (
                  <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center shrink-0 border border-slate-100">
                    <ShoppingCart className="w-8 h-8 text-slate-300" />
                  </div>
                )}

                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold text-orange-600 uppercase tracking-tight">{item.storeName}</p>
                      <h4 className="font-black text-slate-900 text-base leading-tight truncate">{item.product?.name}</h4>
                    </div>
                    <button
                      onClick={() => onRemoveCartItem?.(idx)}
                      className="p-2 bg-red-50 text-red-500 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity active:scale-95"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-black text-slate-400 uppercase tracking-widest">{t('totalAmount')}</span>
                    <span className="text-xl font-black text-slate-900">{item.product?.price || 0} DH</span>
                  </div>
                </div>
              </div>

              {item.note && (
                <div className="bg-slate-50 p-3 rounded-2xl border border-dashed border-slate-200 flex gap-2 items-start">
                  <FileText className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
                  <p className="text-[10px] text-slate-500 leading-relaxed italic">{item.note}</p>
                </div>
              )}
            </div>
          ))}
          {cart.length === 0 && (
            <div className="text-center py-10 bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200">
              <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-400 font-bold">{t('cartEmpty') || "Votre panier est vide"}</p>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">{t('address')}</h3>
        <div className={`p-4 rounded-3xl border flex flex-col gap-3 ${location ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50'}`}>
          <div className="flex items-center gap-4">
            <MapPin className={`w-6 h-6 ${location ? 'text-emerald-500' : 'text-red-500'}`} />
            <div className="flex-1">
              <p className="text-sm font-black">{location ? location.city : t('positionRequired')}</p>

              <p className="text-[10px] opacity-70">
                {locError || (location && !isLocationServiceable(location.lat, location.lng)
                  ? (t('notAvailableInYourCity') || "Service not available in this city")
                  : t('precisionRequired'))}
              </p>
            </div>
            {!location && (
              <button
                onClick={requestLocation}
                disabled={isLocating}
                className="w-full mt-3 bg-slate-900 text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-slate-900/20 active:scale-95 transition-all flex items-center justify-center gap-2 animate-pulse"
              >
                {isLocating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t('detecting')}
                  </>
                ) : (
                  <>
                    <Navigation className="w-4 h-4" />
                    {t('activateLocation')}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
            {language === 'ar' ? 'عنوان آخر / رابط خرائط جوجل (إختياري)' : 'Autre adresse / Lien Google Maps (Optionnel)'}
          </label>
          <textarea
            value={deliveryNote}
            onChange={(e) => setDeliveryNote(e.target.value)}
            placeholder={language === 'ar' ? 'أريد إرسال هذا إلى...' : 'Je veux envoyer ceci à...'}
            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none min-h-[80px] font-bold text-sm text-slate-700 placeholder:font-normal"
          />
        </div>
      </section >

      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">{t('paymentMethod')}</h3>
        {paymentStep === 'method' && (
          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => setMethod('cash')} className={`p-6 rounded-3xl border-2 flex flex-col items-center gap-3 ${method === 'cash' ? 'border-orange-500 bg-orange-50' : 'opacity-60'}`}>
              <Banknote className="w-8 h-8 text-orange-600" />
              <span className="text-sm font-bold">{t('cash')}</span>
            </button>
            <button onClick={() => { setMethod('transfer'); setPaymentStep('rib'); }} className={`p-6 rounded-3xl border-2 flex flex-col items-center gap-3 ${method === 'transfer' ? 'border-orange-500' : 'opacity-60'}`}>
              <Landmark className="w-8 h-8 text-orange-600" />
              <span className="text-sm font-bold">{t('transfer')}</span>
            </button>
          </div>
        )}

        {paymentStep === 'rib' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center"><p className="text-xs font-bold text-slate-400">{t('bank')}</p><button onClick={() => setPaymentStep('method')} className="text-orange-600 text-xs font-bold">{t('back')}</button></div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-xs text-emerald-800 font-bold leading-relaxed">{t('ribSecurityMessage')}</p>
            </div>

            {ribs.map((item, idx) => (
              <div key={idx} className="w-full p-4 rounded-2xl border-2 border-slate-100 bg-white hover:bg-slate-50 transition-colors">
                <p className="text-xs font-bold text-slate-500 mb-2">{item.label}</p>

                {item.full_name && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(item.full_name!);
                      setNotification(t('nameCopied'));
                      setTimeout(() => setNotification(null), 3000);
                    }}
                    className="w-full flex items-center justify-between p-3 bg-slate-50 rounded-xl mb-2 active:scale-95 transition-transform"
                  >
                    <div className="flex flex-col text-left">
                      <span className="text-[10px] text-slate-400 uppercase font-bold">{t('fullName')}</span>
                      <span className="text-sm font-bold text-slate-800">{item.full_name}</span>
                    </div>
                    <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-1 rounded-full font-bold">Copier</span>
                  </button>
                )}

                <button
                  onClick={() => handleRibClick(item.rib)}
                  className="w-full flex items-center justify-between p-3 bg-orange-50 border border-orange-100 rounded-xl active:scale-95 transition-transform"
                >
                  <div className="flex flex-col text-left">
                    <span className="text-[10px] text-orange-400 uppercase font-bold">RIB</span>
                    <span className="text-sm font-mono font-bold text-slate-800 truncate max-w-[200px]">{item.rib}</span>
                  </div>
                  <span className="text-[10px] bg-orange-200 text-orange-700 px-2 py-1 rounded-full font-bold">Copier</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {paymentStep === 'receipt' && (
          <div className="space-y-4">
            <div className="flex justify-between"><p className="text-xs font-bold uppercase">{t('proofRequired')}</p><button onClick={() => setPaymentStep('rib')} className="text-orange-600 text-xs font-bold">{t('back')}</button></div>
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-[10px] text-amber-800 font-bold">{t('receiptRequired')}</p>
            </div>
            <div className="p-8 rounded-[2.5rem] border-2 border-dashed flex flex-col items-center justify-center gap-3 bg-slate-50">
              {receiptImage ? (
                <div className="relative w-full h-40">
                  <img src={receiptImage} className="w-full h-full object-cover rounded-2xl" alt="Reçu" />
                  <button onClick={() => setReceiptImage(null)} className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <>
                  <Camera className="w-8 h-8 text-slate-400" />
                  <input type="file" accept="image/*" id="receipt" className="hidden" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => setReceiptImage(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }} />
                  <label htmlFor="receipt" className="bg-slate-900 text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase">{t('selectReceipt')}</label>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="bg-slate-900 text-white p-6 rounded-[2.5rem] space-y-4 shadow-2xl">
        {/* Temporairement désactivé pour les tests - Service Restriction Warning
        {location && !isLocationServiceable(location.lat, location.lng) && (
          <div className="bg-red-500/10 border border-red-500/50 rounded-xl p-3 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-red-500">{t('notAvailableInYourCity')}</p>
              <p className="text-xs text-red-400 mt-1">
                {language === 'ar' ? 'نحن نعمل على توسيع نطاق خدماتنا. شكراً لتفهمكم.' : 'Nous travaillons à étendre nos zones de livraison. Merci de votre compréhension.'}
              </p>
            </div>
          </div>
        )}
        */}
        <div className="flex justify-between items-center"><span className="text-xl font-bold">{t('total')}</span><span className="text-3xl font-black text-orange-500">{total + deliveryFee} DH</span></div>
        <button
          onClick={handleConfirm}
          disabled={!location || (method === 'transfer' && !receiptImage) || isUploading}
          className="w-full bg-white text-slate-900 py-4 rounded-2xl font-black text-lg active:scale-95 disabled:opacity-30 disabled:scale-100 flex items-center justify-center gap-2"
        >
          {isUploading ? <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" /> : t('confirm')}
        </button>
      </section>
    </div >
  );
};

export default Checkout;
