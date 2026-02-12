
import React, { useEffect, useState } from 'react';
import { UserProfile, Language } from '../types';

import { LogOut, Bell, Shield, Headset, ChevronRight, User, Heart } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface SettingsProps {
  user: UserProfile | null;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onLogout: () => void;
  onHelp: () => void;
  onEditProfile?: () => void;
  onGoFavorites?: () => void;
  onNotifications?: () => void;
  onPrivacy?: () => void;
}

const Settings: React.FC<SettingsProps> = ({ user, language, onLanguageChange, onLogout, onHelp, onEditProfile, onGoFavorites, onNotifications, onPrivacy }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;



  const menuItems = [
    { icon: <Heart className="w-5 h-5" />, label: t('favorites'), color: 'text-red-500 bg-red-50', action: onGoFavorites || (() => { }) },
    { icon: <Bell className="w-5 h-5" />, label: t('notifications'), color: 'text-blue-500 bg-blue-50', action: onNotifications || (() => { }) },
    { icon: <Headset className="w-5 h-5" />, label: t('help'), color: 'text-orange-500 bg-orange-50', action: onHelp },
    { icon: <Shield className="w-5 h-5" />, label: t('privacy'), color: 'text-emerald-500 bg-emerald-50', action: onPrivacy || (() => { }) },
  ];

  const languages: { code: Language; label: string; flag: string }[] = [
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'ar', label: 'العربية', flag: '🇲🇦' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
  ];

  return (
    <div className="space-y-8 pb-24 animate-in fade-in duration-300">
      <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight px-1">{t('profile')}</h2>

      <div className="bg-white rounded-2xl sm:rounded-[2.5rem] p-4 sm:p-6 shadow-sm border border-slate-100 flex items-center gap-3 sm:gap-4 mx-1">
        <div className="w-16 sm:w-20 h-16 sm:h-20 bg-orange-100 rounded-xl sm:rounded-[1.75rem] flex items-center justify-center text-orange-600 flex-shrink-0">
          <User className="w-8 sm:w-10 h-8 sm:h-10" />
        </div>
        <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
          <h3 className="text-lg sm:text-xl font-black text-slate-800 truncate">{user?.fullName || t('guest')}</h3>
          <p className="text-xs sm:text-sm text-slate-400 font-medium truncate">{user?.phone || '+212 6XX XXX XXX'}</p>
          <button
            onClick={onEditProfile}
            className="text-orange-600 text-xs font-black bg-orange-50 px-3 py-1 rounded-full active:scale-95 transition-transform"
          >
            {t('edit')}
          </button>
        </div>
      </div>

      <div className="space-y-3 sm:space-y-4">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">{t('language')}</h3>
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 p-1.5 sm:p-2 flex gap-0.5 sm:gap-1 mx-1">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => onLanguageChange(lang.code)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 sm:py-3 px-2 rounded-xl sm:rounded-2xl transition-all text-xs sm:text-sm ${language === lang.code ? 'bg-slate-900 text-white shadow-lg scale-[1.02]' : 'bg-transparent text-slate-400'}`}
            >
              <span className="text-base sm:text-lg">{lang.flag}</span>
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-tight">{lang.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {menuItems.map((item, idx) => (
          <button
            key={idx}
            onClick={item.action}
            className="w-full flex items-center justify-between p-3.5 sm:p-5 bg-white rounded-2xl sm:rounded-3xl border border-slate-50 hover:bg-slate-50 transition-colors shadow-sm mx-1"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className={`p-2 sm:p-3 rounded-lg sm:rounded-2xl flex-shrink-0 ${item.color}`}>
                {item.icon}
              </div>
              <span className="font-bold text-slate-700 text-sm sm:text-base truncate">{item.label}</span>
            </div>
            <ChevronRight className={`w-5 h-5 text-slate-300 flex-shrink-0 ${language === 'ar' ? 'rotate-180' : ''}`} />
          </button>
        ))}
      </div>

      <button
        onClick={onLogout}
        className="w-full mt-4 flex items-center justify-center gap-2 p-3.5 sm:p-5 bg-red-50 text-red-600 rounded-2xl sm:rounded-3xl font-black active:scale-95 transition-all uppercase tracking-widest text-xs sm:text-sm mx-1"
      >
        <LogOut className="w-4 sm:w-5 h-4 sm:h-5" />
        {t('logout')}
      </button>

      <p className="text-center text-[9px] sm:text-[10px] text-slate-300 font-bold uppercase tracking-[0.2em]">Veetaa v1.1.0</p>

    </div>
  );
};

export default Settings;
