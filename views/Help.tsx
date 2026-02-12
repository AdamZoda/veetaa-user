
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Phone, Mail, ChevronRight } from 'lucide-react';
import { Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { getSupportInfo, SupportInfo } from '../lib/ribService';

interface HelpProps {
  language: Language;
  onBack: () => void;
}

const Help: React.FC<HelpProps> = ({ language, onBack }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;
  const [supportInfo, setSupportInfo] = useState<SupportInfo | null>(null);

  useEffect(() => {
    getSupportInfo().then(setSupportInfo);
  }, []);

  const faqs = language === 'ar' ? [
    'أين طلبي؟',
    'وصل الطلب باردًا',
    'لديّ مشكلة في الدفع',
    'تعديل عنوان التوصيل'
  ] : language === 'en' ? [
    'Where is my order?',
    'The order arrived cold',
    'I have a payment problem',
    'Change my delivery address'
  ] : [
    'Où est ma commande ?',
    'La commande est arrivée froide',
    'J\'ai un problème de paiement',
    'Modifier mon adresse de livraison'
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-24">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2"><ArrowLeft className="w-6 h-6" /></button>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">{t('helpSupport')}</h2>
      </div>

      <div className="bg-slate-900 text-white p-8 rounded-[2.5rem] space-y-6 shadow-xl shadow-slate-200">
        <div className="space-y-2">
          <h3 className="text-xl font-black text-orange-500">{t('emergency')}</h3>
          <p className="text-slate-400 text-sm font-medium">{t('agentsAvailable')}</p>
        </div>
        {supportInfo && (
          <>
            <a 
              href={`tel:${supportInfo.phone}`}
              className="w-full bg-orange-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-900/20 active:scale-95 transition-all"
            >
              <Phone className="w-5 h-5" />
              {t('callLabel')}
            </a>
            <div className="text-center mt-2">
              <span className="block text-xs font-bold text-white">{supportInfo.phone}</span>
              <span className="block text-xs font-bold text-white">{supportInfo.email}</span>
            </div>
          </>
        )}
      </div>

      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">{t('commonQuestions')}</h4>
        <div className="space-y-2">
          {faqs.map((faq, i) => (
            <button key={i} className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 text-left hover:bg-slate-50 transition-colors">
              <span className="text-sm font-bold text-slate-700">{faq}</span>
              <ChevronRight className={`w-4 h-4 text-slate-300 ${language === 'ar' ? 'rotate-180' : ''}`} />
            </button>
          ))}
        </div>
      </div>

      {supportInfo && (
        <a href={`tel:${supportInfo.phone}`} className="flex items-center justify-center p-6 bg-slate-50 rounded-[2rem] border border-slate-100 gap-3">
          <Phone className="w-6 h-6 text-orange-600" />
          <div className="text-left">
            <span className="text-xs font-bold text-slate-800 block">{t('callLabel')}</span>
            <span className="text-[10px] text-slate-500">{supportInfo.phone}</span>
            <span className="text-[10px] text-slate-500">{supportInfo.email}</span>
          </div>
        </a>
      )}
    </div>
  );
};

export default Help;
