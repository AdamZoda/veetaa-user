import React from 'react';
import { Store, Language } from '../types';
import { TRANSLATIONS } from '../constants';

interface AllStoresProps {
  stores: Store[];
  language: Language;
  categories?: { id: string; name: string }[];
  onSelectStore: (store: Store) => void;
}

const AllStores: React.FC<AllStoresProps> = ({ stores, language, categories = [], onSelectStore }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.name || t(categoryId);
  };

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-300">
      <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight px-2 flex items-center gap-2.5">
        {t('allStores')}
      </h2>
      <div className="grid grid-cols-1 gap-4 px-2">
        {stores.map(store => (
          <div
            key={store.id}
            className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
          >
            <div onClick={() => onSelectStore(store)} className="cursor-pointer relative">
              <img src={store.image} className="w-full h-40 object-cover" alt={store.name} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            </div>
            <div className="p-4 flex justify-between items-start gap-4">
              <div className="flex-1 min-w-0">
                <h4 className="font-black text-slate-800 text-lg">{store.name}</h4>
                <p className="text-xs text-slate-400 mt-0.5">{getCategoryName(store.category)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AllStores;
