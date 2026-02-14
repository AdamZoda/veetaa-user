
import React, { useState, useEffect } from 'react';
import { Order, OrderStatus, Language } from '../types';
import { MapPin, Phone, ChevronLeft, Package, Clock, CheckCircle2, Navigation, Star, PhoneCall } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import { makePhoneCall } from '../lib/nativeUtils';
import { getSupportInfo, SupportInfo } from '../lib/ribService';
import { QRCodeSVG } from 'qrcode.react';
import { updateDriverRating } from '../lib/database';

interface TrackingProps {
  language: Language;
  orders: Order[];
  onBack: () => void;
}

const Tracking: React.FC<TrackingProps> = ({ language, orders, onBack }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;
  const [supportInfo, setSupportInfo] = useState<SupportInfo | null>(null);
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [hasRated, setHasRated] = useState(false);

  useEffect(() => {
    // Fetch support info (phone and email)
    getSupportInfo().then(setSupportInfo);

    // Check location permission
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        setLocationPermission(result.state as 'granted' | 'denied' | 'prompt');
        result.onchange = () => setLocationPermission(result.state as 'granted' | 'denied' | 'prompt');
      });
    }
  }, []);

  // Show rating modal when order is delivered
  useEffect(() => {
    const activeOrder = orders[0];
    if (activeOrder && (activeOrder.status === 'delivered' || activeOrder.status === 'livree') && !hasRated && !activeOrder.driverRating) {
      // Small delay for better UX
      const timer = setTimeout(() => {
        setShowRatingModal(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [orders, hasRated]);

  const handleRatingSubmit = async () => {
    if (selectedRating > 0 && orders[0]) {
      try {
        await updateDriverRating(orders[0].id, selectedRating);
        setHasRated(true);
        setShowRatingModal(false);
      } catch (error) {
        console.error('Error submitting rating:', error);
      }
    }
  };

  if (!orders || orders.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="text-center">
          <Package className="w-16 h-16 mx-auto text-slate-400 mb-4" />
          <p className="text-slate-600 font-medium">{t('no_active_orders')}</p>
          <button
            onClick={onBack}
            className="mt-4 px-6 py-2 bg-orange-600 text-white rounded-full font-black text-sm hover:bg-orange-700 transition-colors"
          >
            {t('back')}
          </button>
        </div>
      </div>
    );
  }

  const activeOrder = orders[0];

  const statusMap: Record<string, { label: string; color: string; bgColor: string; icon: any }> = {
    'pending': { label: t('en_attente'), color: 'text-slate-400', bgColor: 'bg-slate-100', icon: <Clock className="w-8 h-8" /> },
    'en_attente': { label: t('en_attente'), color: 'text-slate-400', bgColor: 'bg-slate-100', icon: <Clock className="w-8 h-8" /> },
    'verification': { label: t('en_verification'), color: 'text-orange-600', bgColor: 'bg-orange-50', icon: <CheckCircle2 className="w-8 h-8" /> },
    'en_verification': { label: t('en_verification'), color: 'text-orange-600', bgColor: 'bg-orange-50', icon: <CheckCircle2 className="w-8 h-8" /> },
    'accepted': { label: t('en_verification'), color: 'text-orange-600', bgColor: 'bg-orange-50', icon: <CheckCircle2 className="w-8 h-8" /> },
    'traitement': { label: t('en_traitement'), color: 'text-blue-600', bgColor: 'bg-blue-50', icon: <Package className="w-8 h-8" /> },
    'en_traitement': { label: t('en_traitement'), color: 'text-blue-600', bgColor: 'bg-blue-50', icon: <Package className="w-8 h-8" /> },
    'treatment': { label: t('en_traitement'), color: 'text-blue-600', bgColor: 'bg-blue-50', icon: <Package className="w-8 h-8" /> },
    'preparing': { label: t('en_traitement'), color: 'text-blue-600', bgColor: 'bg-blue-50', icon: <Package className="w-8 h-8" /> },
    'progression': { label: t('en_progression'), color: 'text-purple-600', bgColor: 'bg-purple-50', icon: <Navigation className="w-8 h-8" /> },
    'en_progression': { label: t('en_progression'), color: 'text-purple-600', bgColor: 'bg-purple-50', icon: <Navigation className="w-8 h-8" /> },
    'progress': { label: t('en_progression'), color: 'text-purple-600', bgColor: 'bg-purple-50', icon: <Navigation className="w-8 h-8" /> },
    'course': { label: t('en_course'), color: 'text-orange-600', bgColor: 'bg-orange-50', icon: <Navigation className="w-8 h-8" /> },
    'en_course': { label: t('en_course'), color: 'text-orange-600', bgColor: 'bg-orange-50', icon: <Navigation className="w-8 h-8" /> },
    'delivering': { label: t('en_course'), color: 'text-orange-600', bgColor: 'bg-orange-50', icon: <Navigation className="w-8 h-8" /> },
    'livree': { label: t('livree'), color: 'text-emerald-600', bgColor: 'bg-emerald-50', icon: <CheckCircle2 className="w-8 h-8" /> },
    'delivered': { label: t('livree'), color: 'text-emerald-600', bgColor: 'bg-emerald-50', icon: <CheckCircle2 className="w-8 h-8" /> }
  };

  const getStatusConfig = (status: string) => {
    return statusMap[status] || { label: status, color: 'text-slate-600', bgColor: 'bg-slate-50', icon: <Package className="w-8 h-8" /> };
  };

  const currentStatus = getStatusConfig(activeOrder.status);

  // Determine which point the motorcycle should be at
  const getActivePoint = () => {
    const status = activeOrder.status;
    if (status === 'refusee' || status === 'refused' || status === 'indisponible') return -1; // Refused/rejected
    if (status === 'en_attente' || status === 'pending') return 0;
    if (status === 'en_verification' || status === 'verification' || status === 'accepted') return 1;
    if (status === 'en_traitement' || status === 'traitement' || status === 'treatment' || status === 'preparing') return 2;
    if (status === 'en_progression' || status === 'progression' || status === 'progress' || status === 'en_course' || status === 'course' || status === 'delivering') return 3;
    if (status === 'livree' || status === 'delivered') return 4;
    return 0;
  };

  const activePoint = getActivePoint();

  const trackingPoints = [
    { id: 0, label: t('en_attente'), icon: <Clock className="w-6 h-6" />, color: 'slate' },
    { id: 1, label: t('en_verification'), icon: <CheckCircle2 className="w-6 h-6" />, color: 'orange' },
    { id: 2, label: t('en_traitement'), icon: <Package className="w-6 h-6" />, color: 'blue' },
    { id: 3, label: t('en_course'), icon: <Navigation className="w-6 h-6" />, color: 'purple' },
    { id: 4, label: t('livree'), icon: <CheckCircle2 className="w-6 h-6" />, color: 'emerald' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="flex items-center justify-between p-4">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <ChevronLeft className="w-6 h-6 text-slate-700" />
          </button>
          <h1 className="text-lg font-black text-slate-800">{t('tracking')}</h1>
          <div className="w-8" />
        </div>
      </div>

      {/* Metro Line Tracking Container */}
      <div className="relative h-auto py-16 px-4 sm:px-6 overflow-hidden bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
        {/* Decorative background pattern */}
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="20" cy="20" r="1" fill="#f97316" opacity="0.3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-pattern)" />
          </svg>
        </div>
        <div className="relative w-full max-w-4xl mx-auto">
          {/* Horizontal Line */}
          <div className={`absolute top-1/2 left-8 right-8 sm:left-12 sm:right-12 h-2 ${activePoint === -1
            ? 'bg-gradient-to-r from-red-600 via-red-500 to-red-600'
            : 'bg-gradient-to-r from-orange-600 via-orange-500 to-orange-600'
            } rounded-full shadow-lg transform -translate-y-1/2`}></div>

          {/* Red X overlay for refused orders */}
          {activePoint === -1 && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30">
              <div className="relative">
                <div className="w-20 h-20 sm:w-24 sm:h-24 bg-red-600 rounded-full flex items-center justify-center shadow-2xl border-4 border-white animate-pulse">
                  <span className="text-5xl sm:text-6xl text-white font-black">✕</span>
                </div>
                <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded-full shadow-lg whitespace-nowrap">
                  <p className="text-xs sm:text-sm font-black">{t('refusee')}</p>
                </div>
              </div>
            </div>
          )}

          {/* Status Points Container */}
          <div className="relative flex justify-between items-center px-4 sm:px-8">
            {trackingPoints.map((point, index) => {
              const isActive = index === activePoint;
              const isPassed = index < activePoint;
              const isRefused = activePoint === -1;
              const colorClass = isActive ? 'orange' : isPassed ? 'emerald' : 'slate';

              return (
                <div key={point.id} className="group relative flex flex-col items-center flex-1">
                  {/* Point Circle */}
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border-4 ${isRefused
                    ? 'bg-red-100 border-red-400 opacity-50'
                    : isActive
                      ? 'bg-orange-600 border-orange-800 scale-125 shadow-2xl'
                      : isPassed
                        ? 'bg-emerald-600 border-emerald-800'
                        : 'bg-white border-slate-800'
                    } transition-all duration-500 cursor-pointer hover:scale-150 hover:border-8 z-10 flex items-center justify-center`}>
                    {/* Checkmark on Passed Points */}
                    {isPassed && !isActive && !isRefused && (
                      <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                    )}
                  </div>

                  {/* Label Below Point */}
                  <p className={`absolute -bottom-10 sm:-bottom-12 text-[9px] sm:text-[10px] font-black ${isRefused ? 'text-red-400' : 'text-slate-700'
                    } whitespace-nowrap opacity-100 group-hover:opacity-0 transition-opacity text-center max-w-[60px] sm:max-w-none`}>
                    {point.label}
                  </p>

                  {/* Info Card on Hover */}
                  <div className={`absolute -top-28 sm:-top-32 left-1/2 -translate-x-1/2 w-28 sm:w-36 ${isRefused ? 'bg-red-600' : 'bg-orange-600'
                    } rounded-2xl p-3 sm:p-4 opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-2xl z-20 pointer-events-none`}>
                    <p className="text-white text-xs sm:text-sm font-black text-center mb-2">{point.label}</p>
                    <div className={`bg-white rounded-lg p-2 sm:p-3 border-2 border-slate-900 flex items-center justify-center ${isRefused ? 'text-red-600' : isActive ? 'text-orange-600' : isPassed ? 'text-emerald-600' : 'text-slate-600'
                      }`}>
                      {point.icon}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Order Details */}
      <div className="px-4 pb-6 space-y-4">
        {/* Current Status Card */}
        <div className={`${currentStatus.bgColor} rounded-[2rem] p-6 border border-slate-200`}>
          <div className="flex items-center gap-4">
            <div className={`${currentStatus.color}`}>
              {currentStatus.icon}
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('status')}</p>
              <p className={`text-lg font-black ${currentStatus.color}`}>{currentStatus.label}</p>
            </div>
          </div>
        </div>

        {/* Order Info */}
        <div className="bg-white rounded-[2rem] p-6 border border-slate-200">
          <h3 className="text-sm font-black text-slate-800 mb-4 uppercase tracking-wider">{t('order_details')}</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">{t('order_id')}</span>
              <span className="text-sm font-black text-slate-800">#{activeOrder.id.slice(0, 8)}</span>
            </div>
            {activeOrder.storeName && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-600">{t('store')}</span>
                <span className="text-sm font-black text-slate-800">{activeOrder.storeName}</span>
              </div>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-slate-100 mt-2">
              <span className="text-lg font-black text-slate-800">{t('total')}</span>
              <span className="text-2xl font-black text-orange-600">{(activeOrder.total + (activeOrder.deliveryFee || 0)).toFixed(2)} DH</span>
            </div>
          </div>
        </div>

        {/* Contact Support */}
        {supportInfo && (
          <div className="bg-white rounded-[2rem] p-6 border border-slate-200">
            <h3 className="text-sm font-black text-slate-800 mb-4 uppercase tracking-wider">{t('support')}</h3>
            <div className="flex gap-3">
              {supportInfo.phone && (
                <button
                  onClick={() => makePhoneCall(supportInfo.phone!)}
                  className="flex-1 bg-orange-600 text-white py-3 rounded-[1.25rem] flex items-center justify-center gap-2 font-black text-sm hover:bg-orange-700 active:scale-95 transition-all"
                >
                  <PhoneCall className="w-5 h-5" />
                  {t('call')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* QR Code for Delivery Confirmation */}
        {(activeOrder.status === 'en_course' || activeOrder.status === 'course' || activeOrder.status === 'delivering' || activeOrder.status === 'en_progression' || activeOrder.status === 'progression' || activeOrder.status === 'progress') && (
          <div className="bg-white rounded-[2rem] p-6 border border-slate-200">
            <h3 className="text-sm font-black text-slate-800 mb-4 uppercase tracking-wider text-center">{t('delivery_qr')}</h3>
            <div className="flex justify-center">
              <div className="bg-white p-4 rounded-2xl border-4 border-slate-900 shadow-xl">
                <QRCodeSVG value={activeOrder.id} size={180} level="H" />
              </div>
            </div>
            <p className="text-xs text-slate-600 text-center mt-4">{t('show_qr_to_driver')}</p>
          </div>
        )}
      </div>

      {/* Rating Modal */}
      {showRatingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full">
            <h3 className="text-xl font-black text-slate-800 mb-2 text-center">{t('rate_delivery')}</h3>
            <p className="text-sm text-slate-600 mb-6 text-center">{t('rate_delivery_description')}</p>

            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setSelectedRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110 active:scale-95"
                >
                  <Star
                    className={`w-12 h-12 ${star <= (hoverRating || selectedRating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-slate-300'
                      }`}
                  />
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowRatingModal(false)}
                className="flex-1 bg-slate-200 text-slate-800 py-3 rounded-[1.25rem] font-black text-sm hover:bg-slate-300 active:scale-95 transition-all"
              >
                {t('skip')}
              </button>
              <button
                onClick={handleRatingSubmit}
                disabled={selectedRating === 0}
                className="flex-1 bg-orange-600 text-white py-3 rounded-[1.25rem] font-black text-sm hover:bg-orange-700 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('submit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tracking;
