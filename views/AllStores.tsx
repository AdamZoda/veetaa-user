import React, { useState, useMemo } from 'react';
import { Store, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { Search, X, Filter } from 'lucide-react';

interface AllStoresProps {
  stores: Store[];
  language: Language;
  categories?: { id: string; name: string }[];
  subCategories: any[];
  onSelectStore: (store: Store) => void;
}

const AllStores: React.FC<AllStoresProps> = ({ stores, language, categories = [], subCategories, onSelectStore }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);

  const subCategoriesList = useMemo(() => {
    if (!selectedCategory) {
      // If no category selected, show all unique subcategories from the official list
      const subs = new Set<string>();
      subCategories.forEach(sc => subs.add(sc.name));
      return Array.from(subs);
    }
    // If category selected, show only official subcategories for that category
    return subCategories
      .filter(sc => sc.category_id === selectedCategory)
      .map(sc => sc.name);
  }, [subCategories, selectedCategory]);

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.name || t(categoryId);
  };

  const filteredStores = useMemo(() => {
    return stores.filter(store => {
      const matchesSearch = store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        store.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (store.sub_category && store.sub_category.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = !selectedCategory || store.category === selectedCategory;
      const matchesSubCategory = !selectedSubCategory || store.sub_category === selectedSubCategory;
      return matchesSearch && matchesCategory && matchesSubCategory;
    });
  }, [stores, searchQuery, selectedCategory, selectedSubCategory]);

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-300">
      <div className="px-2 space-y-4">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2.5">
          {t('allStores')}
        </h2>

        {/* Search Bar */}
        <div className="relative">
          <Search className={`absolute ${language === 'ar' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className={`w-full bg-slate-50 border border-slate-100 rounded-2xl py-3.5 ${language === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} text-sm font-bold text-slate-700 focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 outline-none transition-all shadow-sm`}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className={`absolute ${language === 'ar' ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 p-1.5 bg-slate-200/50 hover:bg-slate-200 rounded-full transition-colors`}
            >
              <X className="w-3.5 h-3.5 text-slate-500" />
            </button>
          )}
        </div>

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar -mx-2 px-2">
          <button
            onClick={() => { setSelectedCategory(null); setSelectedSubCategory(null); }}
            className={`flex-shrink-0 px-4 py-2 rounded-xl font-black text-xs transition-all ${!selectedCategory
              ? 'bg-orange-600 text-white shadow-md shadow-orange-100'
              : 'bg-white border border-slate-100 text-slate-500 hover:bg-slate-50'}`}
          >
            {language === 'fr' ? 'Tous' : language === 'en' ? 'All' : 'الكل'}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => { setSelectedCategory(cat.id); setSelectedSubCategory(null); }}
              className={`flex-shrink-0 px-4 py-2 rounded-xl font-black text-xs transition-all ${selectedCategory === cat.id
                ? 'bg-orange-600 text-white shadow-md shadow-orange-100'
                : 'bg-white border border-slate-100 text-slate-500 hover:bg-slate-50'}`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Subcategory Filter */}
        {subCategoriesList.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar -mx-2 px-2 animate-in slide-in-from-left-4 duration-300">
            <button
              onClick={() => setSelectedSubCategory(null)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all ${!selectedSubCategory
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
            >
              {language === 'fr' ? 'Tout' : language === 'en' ? 'Everything' : 'الكل'}
            </button>
            {subCategoriesList.map((sub) => (
              <button
                key={sub}
                onClick={() => setSelectedSubCategory(sub)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all ${selectedSubCategory === sub
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 px-2">
        {filteredStores.length > 0 ? (
          filteredStores.map(store => (
            <div
              key={store.id}
              onClick={() => onSelectStore(store)}
              className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-all active:scale-[0.98] cursor-pointer flex flex-col"
            >
              <div className="relative aspect-square overflow-hidden shrink-0">
                <img src={store.image} className="w-full h-full object-cover" alt={store.name} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              </div>
              <div className="p-3 flex flex-col flex-1">
                <h4 className="font-bold text-slate-800 text-sm line-clamp-1">{store.name}</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">{getCategoryName(store.category)}</p>
                <div className="mt-2 text-[10px] font-black text-orange-600">
                  {t('delivery')} {store.deliveryFee || 15} DH
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-2 py-12 text-center space-y-3">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
              <Search className="w-8 h-8 text-slate-200" />
            </div>
            <p className="text-slate-400 font-bold text-sm">{t('noResults')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllStores;
