
import React, { useState } from 'react';
import { Order, Language } from '../types';
import { Check, MapPin, Home as HomeIcon, Star, AlertCircle } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface ConfirmationProps {
  language: Language;
  order: Order;
  onHome: () => void;
  onTrack: () => void;
  onRate?: (id: string, deliveryRating: number) => void;
}

const Confirmation: React.FC<ConfirmationProps> = ({ language, order, onHome, onTrack, onRate }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;
  const [deliveryRating, setDeliveryRating] = useState<number>(0);
  const [hasRated, setHasRated] = useState(false);

  const handleRatingSubmit = () => {
    if (deliveryRating > 0 && onRate) {
      onRate(order.id, deliveryRating);
      setHasRated(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col p-6 space-y-8 text-center bg-slate-50 overflow-y-auto pb-10">
      <div className="mt-8 space-y-4">
        <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center text-white mx-auto shadow-xl shadow-emerald-200 animate-bounce">
          <Check className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">{t('orderConfirmed')} 🚀</h1>
        <p className="text-slate-500 font-medium max-w-[280px] mx-auto text-sm">
          {t('orderConfirmedMsg')} <span className="text-slate-900 font-black">#{order.id}</span> {t('isConfirmed')}
        </p>

        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-3 text-left">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 font-bold leading-relaxed">{t('adminValidationMessage')}</p>
        </div>
      </div>

      <button
        onClick={onTrack}
        className="w-full bg-orange-600 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 shadow-xl shadow-orange-100 hover:scale-[1.02] active:scale-95 transition-all"
      >
        <MapPin className="w-5 h-5" />
        {t('trackMyDelivery')}
      </button>

      {/* Delivery Rating Section */}
      <div className="bg-white rounded-3xl p-6 shadow-lg border border-slate-100 space-y-4">
        <h3 className="text-lg font-black text-slate-800">{t('deliveryRatingPrompt')}</h3>

        {!hasRated ? (
          <>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setDeliveryRating(star)}
                  className="transition-all active:scale-90"
                >
                  <Star
                    className={`w-10 h-10 ${star <= deliveryRating
                      ? 'text-orange-500 fill-orange-500'
                      : 'text-slate-200'
                      }`}
                  />
                </button>
              ))}
            </div>

            {deliveryRating > 0 && (
              <button
                onClick={handleRatingSubmit}
                className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold text-sm active:scale-95 transition-all"
              >
                {t('submitRating')}
              </button>
            )}
          </>
        ) : (
          <div className="space-y-2">
            <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-6 h-6 text-emerald-600" />
            </div>
            <p className="text-emerald-600 font-bold text-sm">{t('thankYouRating')}</p>
            <p className="text-slate-600 text-center mb-8">{t('orderConfirmed').replace('{orderId}', order.id)}</p>
          </div>
        )}
      </div>

      <div className="mt-auto pt-4">
        <button
          onClick={onHome}
          className="w-full bg-white text-slate-900 border-2 border-slate-100 py-4 rounded-2xl font-black flex items-center justify-center gap-2 active:scale-95 transition-all shadow-sm"
        >
          <HomeIcon className="w-5 h-5" />
          {t('backHome')}
        </button>
      </div>
    </div>
  );
};

export default Confirmation;
