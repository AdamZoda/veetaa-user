
import React, { useState } from 'react';
import { CategoryID, Store, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { Info, Heart, Star } from 'lucide-react';

interface CategoryDetailProps {
  language: Language;
  category: CategoryID;
  stores: Store[];
  categories: { id: CategoryID; name: string; icon?: any; color?: string }[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onSelectStore: (store: Store) => void;
}

const CategoryDetail: React.FC<CategoryDetailProps> = ({ language, category, stores, categories, favorites, onToggleFavorite, onSelectStore }) => {
  const filteredStores = stores.filter(s => s.category === category);
  const categoryInfo = categories.find(c => c.id === category);
  const t = (key: string) => TRANSLATIONS[language][key] || key;

  const isDirectOrder = [CategoryID.EXPRESS, CategoryID.BOULANGERIE, CategoryID.PRESSING, CategoryID.MARKET].includes(category);

  if (isDirectOrder && filteredStores.length === 0) {
    const systemStore: Store = {
      id: `sys-${category}`,
      name: `${t(category)} ${t('expressService')}`,
      category,
      type: 'text-only',
      image: 'https://images.unsplash.com/photo-1596701062351-8c2c14d1fdd0?auto=format&fit=crop&q=80&w=400',
    };
    return (
      <div className="p-10 pt-12 flex flex-col items-center justify-center min-h-[70vh] text-center space-y-8 animate-in slide-in-from-bottom duration-500">
        <div className="w-32 h-32 flex items-center justify-center">
          {categoryInfo?.icon && (typeof categoryInfo.icon === 'string' ? <img src={categoryInfo.icon} alt={categoryInfo.name} className="w-full h-full object-contain" /> : categoryInfo.icon)}
        </div>
        <div className="space-y-3">
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">{categoryInfo?.name || t(category)} {t('expressService')}</h2>
          <p className="text-slate-500 max-w-[280px] mx-auto text-sm font-bold">{t('ourCouriersHandleEverything')}</p>
        </div>
        <button
          onClick={() => onSelectStore(systemStore)}
          className="w-full bg-slate-900 text-white py-5 rounded-[2rem] font-black text-lg shadow-xl shadow-slate-200 active:scale-95 transition-all"
        >
          {t('orderNow')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24 pt-2">
      <div className="flex items-center gap-4 mb-4">
        <div className="w-16 h-16 flex items-center justify-center">
          {categoryInfo?.icon && (typeof categoryInfo.icon === 'string' ? <img src={categoryInfo.icon} alt={categoryInfo.name} className="w-full h-full object-contain" /> : categoryInfo.icon)}
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">{categoryInfo?.name || t(category)}</h2>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{filteredStores.length} {t('establishments')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {filteredStores.map(store => (
          <div
            key={store.id}
            onClick={() => onSelectStore(store)}
            className="flex flex-col bg-white rounded-[2.5rem] border border-slate-50 shadow-md relative overflow-hidden group active:scale-[0.98] transition-all"
          >
            <button
              onClick={(e) => { e.stopPropagation(); onToggleFavorite(store.id); }}
              className="absolute top-4 right-4 p-3 bg-white/90 backdrop-blur-md rounded-full z-10 shadow-sm"
            >
              <Heart className={`w-5 h-5 ${favorites.includes(store.id) ? 'text-red-500 fill-red-500' : 'text-slate-300'}`} />
            </button>
            <div className="relative">
              <img
                src={store.image}
                className="w-full h-44 object-cover"
                alt={store.name}
              />
            </div>
            <div className="p-6 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-xl text-slate-900">{store.name}</h3>
                <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg">
                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                  <span className="text-xs font-black text-amber-700">4.8</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-xs font-bold text-slate-500">
                  <span className="bg-slate-100 px-2 py-1 rounded-lg italic">25-40 min</span>
                </div>
                <div className="flex items-center gap-1 text-xs font-black text-orange-600">
                  {t('delivery')} 15 DH
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="text-[10px] font-black uppercase bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full border border-emerald-100">{t('open')}</span>
                <span className="text-[10px] font-black uppercase bg-blue-50 text-blue-600 px-3 py-1 rounded-full border border-blue-100">{t('popularStore')}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

export default CategoryDetail;
