import React, { useState } from 'react';
import { Store, Product, CategoryID, Language } from '../types';
import { Heart, Star } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface StoreDetailProps {
  store: Store;
  language: Language;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onSelectProduct: (product: Product) => void;
  onCheckout?: (text?: string, image?: string) => void;
}

const StoreDetail: React.FC<StoreDetailProps> = ({
  store,
  language,
  favorites,
  onToggleFavorite,
  onSelectProduct,
  onCheckout
}) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [customOrderText, setCustomOrderText] = useState('');
  const [customOrderImage, setCustomOrderImage] = useState<string | null>(null);

  // Group products by category if they have category info
  const groupedProducts = React.useMemo(() => {
    if (!store.products) return {};
    const groups: Record<string, Product[]> = {};
    store.products.forEach(p => {
      const category = p.category || 'Other';
      if (!groups[category]) groups[category] = [];
      groups[category].push(p);
    });
    return groups;
  }, [store.products]);

  const categories = Object.keys(groupedProducts);

  return (
    <div className="space-y-6 pb-24 animate-in slide-in-from-bottom-6 duration-500">
      {/* Store Header */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm pt-4 px-4 -mx-4 mb-0 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-4">
          <img
            src={store.image}
            className="w-20 h-20 rounded-[1.5rem] object-cover shadow-md flex-shrink-0"
            alt={store.name}
          />
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">{store.name}</h2>
                <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest mt-0.5">
                  {t(store.category)}
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); onToggleFavorite(store.id); }}
                className="p-2 hover:bg-red-50 rounded-full transition-colors flex-shrink-0"
              >
                <Heart className={`w-5 h-5 ${favorites.includes(store.id) ? 'text-red-500 fill-red-500' : 'text-slate-300'}`} />
              </button>
            </div>
            <div className="flex items-center gap-4 mt-2 text-xs font-bold">
              <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg">
                <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                <span className="text-amber-700">{store.rating?.toFixed(1) || '4.8'}</span>
              </div>
              <span className="text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                {store.deliveryTimeMin ? `${store.deliveryTimeMin} min` : '25-40 min'}
              </span>
              <span className="text-orange-600 font-black">📦 {store.deliveryFee ?? 15} {t('dh')}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4">
        {/* Products Type - Only if store has products */}
        {store.type === 'products' && (store.hasProducts !== false) && store.products && store.products.length > 0 && (
          <div className="space-y-6">
            {categories.length > 1 ? (
              <>
                {/* Category Tabs */}
                <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-2 no-scrollbar">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`whitespace-nowrap px-4 py-2 rounded-full font-black text-sm transition-all ${(selectedCategory === cat || (selectedCategory === null && categories[0] === cat))
                        ? 'bg-orange-600 text-white shadow-lg'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Products Grid */}
                <div className="grid grid-cols-2 gap-4">
                  {(selectedCategory ? groupedProducts[selectedCategory] : groupedProducts[categories[0]]).map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={() => onSelectProduct(product)}
                      language={language}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {store.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelect={() => onSelectProduct(product)}
                    language={language}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Custom Order Interface for Stores without Products */}
        {(store.hasProducts === false) && (
          <div className="space-y-6 text-center animate-in fade-in duration-500">
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-[2.5rem] p-8 border border-orange-100 shadow-sm">
              <h3 className="text-2xl font-black text-slate-800 mb-3">{t('customOrder')}</h3>
              <p className="text-slate-600 font-medium mb-6 leading-relaxed">
                {t('customOrderDescription')}
              </p>

              <div className="grid grid-cols-1 gap-4">
                <textarea
                  value={customOrderText}
                  onChange={(e) => setCustomOrderText(e.target.value)}
                  placeholder={t('writeOrderPlaceholder')}
                  className="w-full p-4 rounded-2xl bg-white border border-orange-100 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none min-h-[100px] text-slate-700 font-medium"
                />

                <div className="flex items-center gap-4">
                  <label className="flex-1 cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => setCustomOrderImage(reader.result as string);
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <div className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-dashed transition-colors ${customOrderImage ? 'bg-orange-50 border-orange-300' : 'bg-white border-slate-200 hover:border-orange-300'}`}>
                      {customOrderImage ? (
                        <div className="relative w-full h-20">
                          <img src={customOrderImage} alt="Preview" className="w-full h-full object-contain rounded-lg" />
                          <button
                            onClick={(e) => { e.preventDefault(); setCustomOrderImage(null); }}
                            className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-md"
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-xl">📸</div>
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">{t('addImage')}</span>
                        </>
                      )}
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <button
              onClick={() => onCheckout?.(customOrderText, customOrderImage || undefined)}
              disabled={!customOrderText && !customOrderImage}
              className="w-full bg-slate-900 text-white py-4 rounded-[2rem] font-black text-lg shadow-xl shadow-slate-200 hover:bg-black active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{t('startOrder')}</span>
            </button>
          </div>
        )}

        {/* Menu Image Type */}
        {store.type === 'menu-image' && store.menuImage && (
          <div className="space-y-4">
            <div
              className="bg-slate-50 rounded-[2.5rem] overflow-hidden shadow-lg border border-slate-100 cursor-pointer active:scale-95 transition-transform"
              onClick={() => {
                const modal = document.createElement('div');
                modal.className = 'fixed inset-0 bg-black z-[9999] flex items-center justify-center p-4';
                modal.onclick = () => modal.remove();
                const img = document.createElement('img');
                img.src = store.menuImage!;
                img.className = 'max-w-full max-h-full object-contain';
                img.style.touchAction = 'pinch-zoom';
                modal.appendChild(img);
                document.body.appendChild(modal);
              }}
            >
              <img
                src={store.menuImage}
                alt={`${store.name} Menu`}
                className="w-full h-auto object-contain"
              />
            </div>
            <button
              onClick={() => onCheckout?.()}
              className="w-full bg-orange-600 text-white py-4 rounded-[2rem] font-black text-lg shadow-lg shadow-orange-200 active:scale-95 transition-all"
            >
              {t('orderNow')}
            </button>
          </div>
        )}

        {/* Text Order Type */}
        {store.type === 'text-only' && (
          <div className="space-y-4 text-center">
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-[2.5rem] p-8 border border-orange-100">
              <h3 className="text-2xl font-black text-slate-800 mb-2">{store.name}</h3>
              <p className="text-slate-600 font-bold mb-4">
                {t('orderByTyping')}
              </p>
              <div className="flex items-center justify-center gap-2 text-4xl">
                ✍️
              </div>
            </div>
            <button
              onClick={() => onCheckout?.()}
              className="w-full bg-slate-900 text-white py-4 rounded-[2rem] font-black text-lg shadow-lg active:scale-95 transition-all"
            >
              {t('orderNow')}
            </button>
          </div>
        )}

        {/* Prescription Type */}
        {store.type === 'prescription' && (
          <div className="space-y-4 text-center">
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-[2.5rem] p-8 border border-emerald-100">
              <h3 className="text-2xl font-black text-slate-800 mb-2">{store.name}</h3>
              <p className="text-slate-600 font-bold mb-4">
                {t('uploadPrescription')}
              </p>
              <div className="flex items-center justify-center gap-2 text-4xl">
                💊
              </div>
            </div>
            <button
              onClick={() => onCheckout?.()}
              className="w-full bg-emerald-600 text-white py-4 rounded-[2rem] font-black text-lg shadow-lg shadow-emerald-200 active:scale-95 transition-all"
            >
              {t('orderNow')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// Product Card Component
const ProductCard: React.FC<{ product: Product; onSelect: () => void; language: Language }> = ({ product, onSelect, language }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;
  return (
    <div
      onClick={onSelect}
      className="bg-white rounded-[1.75rem] p-4 border border-slate-100 shadow-sm flex flex-col gap-3 cursor-pointer active:scale-95 transition-all hover:shadow-md"
    >
      <div className="relative">
        <img
          src={product.image}
          className="w-full aspect-square object-cover rounded-[1.25rem]"
          alt={product.name}
        />
        <span className="absolute top-2 right-2 bg-orange-600 text-white px-3 py-1 rounded-full text-[10px] font-black shadow-lg">
          {product.price} DH
        </span>
      </div>
      <div className="flex-1">
        <h3 className="font-bold text-sm text-slate-800 line-clamp-2 leading-tight">{product.name}</h3>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onSelect(); }}
        className="w-full bg-slate-900 text-white py-2.5 rounded-[1rem] text-[10px] font-black uppercase hover:bg-slate-800 active:scale-95 transition-all"
      >
        {t('select')}
      </button>
    </div>
  );
};

export default StoreDetail;
