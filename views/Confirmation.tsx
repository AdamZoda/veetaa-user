
import React from 'react';
import { Order, Language } from '../types';
import { Check, MapPin, Home as HomeIcon } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface ConfirmationProps {
  language: Language;
  order: Order;
  onHome: () => void;
  onTrack: () => void;
  onRate?: (id: string, storeRating: number, driverRating: number) => void;
}

const Confirmation: React.FC<ConfirmationProps> = ({ language, order, onHome, onTrack }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;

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
      </div>

      <button
        onClick={onTrack}
        className="w-full bg-orange-600 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 shadow-xl shadow-orange-100 hover:scale-[1.02] active:scale-95 transition-all"
      >
        <MapPin className="w-5 h-5" />
        {t('trackMyDelivery')}
      </button>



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
