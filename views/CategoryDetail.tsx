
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
  subCategories: any[];
  onToggleFavorite: (id: string) => void;
  onSelectStore: (store: Store) => void;
}

const CategoryDetail: React.FC<CategoryDetailProps> = ({ language, category, stores, categories, subCategories, favorites, onToggleFavorite, onSelectStore }) => {
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const t = (key: string) => TRANSLATIONS[language][key] || key;

  const filteredStoresByCategory = stores.filter(s => s.category === category);
  const categoryInfo = categories.find(c => c.id === category);

  const subCategoriesList = React.useMemo(() => {
    return subCategories
      .filter(sc => sc.category_id === category)
      .map(sc => sc.name);
  }, [subCategories, category]);

  const filteredStores = React.useMemo(() => {
    if (!selectedSubCategory) return filteredStoresByCategory;
    return filteredStoresByCategory.filter(s => s.sub_category === selectedSubCategory);
  }, [filteredStoresByCategory, selectedSubCategory]);

  const isDirectOrder = [CategoryID.EXPRESS, CategoryID.BOULANGERIE, CategoryID.PRESSING, CategoryID.MARKET].includes(category);

  if (isDirectOrder && filteredStoresByCategory.length === 0) {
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
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{filteredStoresByCategory.length} {t('establishments')}</p>
        </div>
      </div>

      {/* Subcategory Filter */}
      {subCategoriesList.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar -mx-4 px-4">
          <button
            onClick={() => setSelectedSubCategory(null)}
            className={`flex-shrink-0 px-5 py-2.5 rounded-2xl font-black text-xs transition-all ${!selectedSubCategory
              ? 'bg-orange-600 text-white shadow-md shadow-orange-100'
              : 'bg-white border border-slate-100 text-slate-500 hover:bg-slate-50'
              }`}
          >
            {language === 'fr' ? 'Tout' : language === 'en' ? 'All' : 'الكل'}
          </button>
          {subCategoriesList.map((sub) => (
            <button
              key={sub}
              onClick={() => setSelectedSubCategory(sub)}
              className={`flex-shrink-0 px-5 py-2.5 rounded-2xl font-black text-xs transition-all ${selectedSubCategory === sub
                ? 'bg-orange-600 text-white shadow-md shadow-orange-100'
                : 'bg-white border border-slate-100 text-slate-500 hover:bg-slate-50'
                }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {filteredStores.map(store => (
          <div
            key={store.id}
            onClick={() => onSelectStore(store)}
            className="flex flex-col bg-white rounded-2xl border border-slate-50 shadow-sm relative overflow-hidden group active:scale-[0.98] transition-all cursor-pointer"
          >
            <button
              onClick={(e) => { e.stopPropagation(); onToggleFavorite(store.id); }}
              className="absolute top-2 right-2 p-2 bg-white/90 backdrop-blur-md rounded-full z-10 shadow-sm"
            >
              <Heart className={`w-4 h-4 ${favorites.includes(store.id) ? 'text-red-500 fill-red-500' : 'text-slate-300'}`} />
            </button>
            <div className="relative aspect-square overflow-hidden shrink-0">
              <img
                src={store.image}
                className="w-full h-full object-cover"
                alt={store.name}
              />
            </div>
            <div className="p-3 space-y-1.5 flex flex-col flex-1">
              <div className="flex justify-between items-start gap-1">
                <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{store.name}</h3>
                <div className="flex items-center gap-0.5 shrink-0">
                  <Star className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
                  <span className="text-[9px] font-black text-amber-700">4.8</span>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[9px] font-bold text-slate-500">25-40 min</span>
                <span className="text-[9px] font-black text-orange-600">
                  {t('delivery')} {store.deliveryFee || 15} DH
                </span>
              </div>
              <div className="flex gap-1 pt-1 overflow-hidden">
                <span className="text-[8px] font-black uppercase bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full border border-emerald-100 shrink-0">{t('open')}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

export default CategoryDetail;
