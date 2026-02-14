
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { TRANSLATIONS } from '../constants';
import { CategoryID, Language, Product, Store } from '../types';
import { Heart, Star, MapPin, Search, ChevronDown, Loader2, Navigation, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getCityFromCoordinates } from '../lib/location';

interface HomeProps {
  onSelectCategory: (id: CategoryID) => void;
  onSelectStore: (store: Store) => void;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  language: Language;
  isExplorerMode: boolean;
  onToggleExplorer: (active: boolean) => void;
  onSelectProduct: (product: Product) => void;
  stores?: Store[];
  categories?: { id: CategoryID; name: string; icon?: any; color?: string }[];
  onSeeMoreStores?: () => void;
}

const Home: React.FC<HomeProps> = ({ onSelectCategory, onSelectStore, favorites, onToggleFavorite, language, isExplorerMode, onToggleExplorer, onSelectProduct, stores, categories, onSeeMoreStores }) => {
  const [activeBanner, setActiveBanner] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const t = (key: string) => TRANSLATIONS[language][key] || key;

  // Announcements state
  const [announcements, setAnnouncements] = useState<any[]>([]);

  // Location state
  const [location, setLocation] = useState<{ lat: number; lon: number; city: string } | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);



  // Get user's location on component mount
  useEffect(() => {
    // Check localStorage first
    const savedLocation = localStorage.getItem('userLocation');
    if (savedLocation) {
      try {
        const parsed = JSON.parse(savedLocation);
        setLocation(parsed);
        setLoadingLocation(false);
        return;
      } catch (e) {
        localStorage.removeItem('userLocation');
      }
    }

    // Request geolocation
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const city = await getCityFromCoordinates(latitude, longitude);
          const locationData = { lat: latitude, lon: longitude, city };
          setLocation(locationData);
          localStorage.setItem('userLocation', JSON.stringify(locationData));
          setLoadingLocation(false);
          setLocationError(null);
          console.log('Location acquired:', locationData);
        },
        (error) => {
          console.error('Geolocation error:', error);
          // Default to Casablanca if geolocation fails
          const defaultLocation = { lat: 33.5731, lon: -7.5898, city: 'Casablanca' };
          setLocation(defaultLocation);
          localStorage.setItem('userLocation', JSON.stringify(defaultLocation));
          setLoadingLocation(false);
          setLocationError(error.message);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        }
      );
    } else {
      // Default to Casablanca if geolocation not available
      const defaultLocation = { lat: 33.5731, lon: -7.5898, city: 'Casablanca' };
      setLocation(defaultLocation);
      localStorage.setItem('userLocation', JSON.stringify(defaultLocation));
      setLoadingLocation(false);
    }
  }, []);

  // Refresh location
  const handleRefreshLocation = () => {
    setLoadingLocation(true);
    setLocationError(null);

    // Clear cached location to force fresh request
    localStorage.removeItem('userLocation');

    if ('geolocation' in navigator) {
      console.log('Requesting fresh location...');
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          console.log('Got coordinates:', { latitude, longitude });
          const city = await getCityFromCoordinates(latitude, longitude);
          const locationData = { lat: latitude, lon: longitude, city };
          setLocation(locationData);
          localStorage.setItem('userLocation', JSON.stringify(locationData));
          setLoadingLocation(false);
          console.log('Location refreshed:', locationData);
        },
        (error) => {
          console.error('Location refresh error:', error.code, error.message);
          setLoadingLocation(false);
          setLocationError(error.message);

          // Show more specific error messages
          let errorMsg = 'Unable to get location: ';
          if (error.code === 1) {
            errorMsg += 'Location permission denied. Please allow location access in your browser settings.';
          } else if (error.code === 2) {
            errorMsg += 'Location unavailable. Make sure GPS is enabled.';
          } else if (error.code === 3) {
            errorMsg += 'Location request timed out. Please try again.';
          } else {
            errorMsg += error.message;
          }
          alert(errorMsg);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        }
      );
    } else {
      setLoadingLocation(false);
      alert('Geolocation is not supported by your browser.');
    }
  };

  const storeSource = stores && stores.length > 0 ? stores : [];
  const categorySource = categories && categories.length > 0 ? categories : [];

  const allProducts = useMemo(() => {
    return storeSource.flatMap(store =>
      (store.products || []).map(p => ({ ...p, storeName: store.name, storeId: store.id, category: store.category }))
    );
  }, [storeSource]);

  // Filter products and stores based on search query
  const searchLower = searchQuery.toLowerCase();
  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return allProducts.filter(p =>
      p.name.toLowerCase().includes(searchLower) ||
      p.storeName.toLowerCase().includes(searchLower) ||
      (p.description && p.description.toLowerCase().includes(searchLower))
    );
  }, [searchQuery, allProducts]);

  const filteredStores = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return storeSource.filter(store =>
      store.name.toLowerCase().includes(searchLower) ||
      store.category.toLowerCase().includes(searchLower)
    );
  }, [searchQuery, storeSource]);

  const hasSearchResults = searchQuery.trim().length > 0;

  // Fetch announcements from database
  useEffect(() => {
    const fetchAnnouncements = async () => {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false })
        .limit(5);

      if (data && data.length > 0) {
        setAnnouncements(data);
      } else {
        console.log('📢 Announcements table is empty. Using default promotional banners.');
        // Fallback to default banners if no announcements
        setAnnouncements([
          { title: t('freeDelivery'), content: t('onFirstOrder'), images: [], color: 'from-orange-400 to-orange-600' },
          { title: t('pharmacy247'), content: t('medsIn15'), images: [], color: 'from-emerald-400 to-emerald-600' },
          { title: t('bakeryPromo'), content: t('bakeryDiscount'), images: [], color: 'from-amber-400 to-amber-600' },
        ]);
      }
    };
    fetchAnnouncements();
  }, [language]);

  useEffect(() => {
    if (announcements.length > 0) {
      const timer = setInterval(() => {
        setActiveBanner(prev => (prev + 1) % announcements.length);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [announcements.length]);

  return (
    <div ref={containerRef} className="space-y-6 animate-in fade-in duration-500">

      {!isExplorerMode && (
        <div className="mt-2 bg-gradient-to-r from-orange-50 to-orange-50/50 rounded-2xl p-4 sm:p-5 border border-orange-100 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="flex-shrink-0 p-2.5 bg-orange-100 rounded-xl">
                <MapPin className="w-5 h-5 text-orange-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{t('deliveringTo')}</p>
                {loadingLocation ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 text-orange-600 animate-spin" />
                    <span className="text-sm font-bold text-slate-600">{t('detecting')}</span>
                  </div>
                ) : location ? (
                  <div>
                    <p className="text-base sm:text-lg font-black text-slate-800">{location.city}</p>
                    {locationError && <p className="text-[9px] text-amber-600 mt-0.5 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{t('defaultLocation')}</p>}
                  </div>
                ) : (
                  <p className="text-sm font-bold text-slate-600">{t('unavailable')}</p>
                )}
              </div>
            </div>
            <button
              onClick={handleRefreshLocation}
              disabled={loadingLocation}
              className="flex-shrink-0 p-2.5 bg-white hover:bg-orange-50 text-orange-600 rounded-xl transition-all active:scale-90 disabled:opacity-50"
            >
              {loadingLocation ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Navigation className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      )}

      {!isExplorerMode && (
        <div className="relative">
          <Search className={`absolute ${language === 'ar' ? 'right-3 sm:right-4' : 'left-3 sm:left-4'} top-1/2 -translate-y-1/2 text-slate-300 w-4 h-4 sm:w-5 sm:h-5`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className={`w-full bg-slate-50 border border-slate-100 rounded-xl sm:rounded-2xl py-2.5 sm:py-3 text-sm ${language === 'ar' ? 'pr-9 sm:pr-10 pl-3 sm:pl-4' : 'pl-9 sm:pl-10 pr-3 sm:pr-4'} focus:ring-2 focus:ring-orange-500 outline-none font-medium`}
          />
        </div>
      )}

      {hasSearchResults && !isExplorerMode && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300">
          {filteredStores.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-black text-slate-800 px-1 uppercase tracking-wider text-sm">{t('stores')}</h3>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
                {filteredStores.map((store) => (
                  <button
                    key={store.id}
                    onClick={() => onSelectCategory(store.category)}
                    className="min-w-[200px] bg-white border border-slate-50 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all active:scale-95"
                  >
                    <img src={store.image} className="w-full h-24 object-cover" alt={store.name} />
                    <div className="p-3">
                      <h4 className="font-black text-slate-800 text-sm">{store.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{store.products?.length || 0} {t('products')}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredProducts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-black text-slate-800 px-1 uppercase tracking-wider text-sm">{t('products')}</h3>
              <div className="grid grid-cols-2 gap-3">
                {filteredProducts.map((p, idx) => (
                  <div
                    key={`${p.id}-${idx}`}
                    onClick={() => onSelectProduct(p)}
                    className="bg-white rounded-2xl border border-slate-50 p-3 shadow-sm hover:shadow-md transition-all active:scale-95 cursor-pointer flex flex-col gap-2"
                  >
                    <div className="relative">
                      <img src={p.image} className="w-full aspect-square object-cover rounded-xl" alt={p.name} />
                      <div className="absolute bottom-2 right-2 bg-white/90 backdrop-blur-md px-2 py-0.5 rounded-lg">
                        <span className="text-[9px] font-black text-orange-600">{p.price} DH</span>
                      </div>
                    </div>
                    <div className="px-0.5 flex-1 flex flex-col">
                      <h4 className="font-bold text-xs text-slate-800 line-clamp-2">{p.name}</h4>
                      <p className="text-[8px] font-black text-slate-400 uppercase truncate mt-0.5">{p.storeName}</p>
                    </div>
                    <button className="w-full bg-orange-600 text-white py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-orange-700 transition-colors">{t('buy')}</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredProducts.length === 0 && filteredStores.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Search className="w-12 h-12 text-slate-200 mb-3" />
              <p className="text-slate-500 font-semibold">{t('noResults')}</p>
              <p className="text-xs text-slate-400 mt-1">{t('tryAnotherSearch')}</p>
            </div>
          )}
        </div>
      )}

      {!hasSearchResults && !isExplorerMode && announcements.length > 0 && (
        <div className="relative h-44 w-full rounded-[2.5rem] overflow-hidden shadow-xl shadow-orange-50">
          {announcements.map((announcement, idx) => (
            <div
              key={announcement.id || idx}
              className={`absolute inset-0 transition-opacity duration-1000 ${idx === activeBanner ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
            >
              {announcement.images && announcement.images.length > 0 ? (
                <div className="relative w-full h-full">
                  <img
                    src={announcement.images[0]}
                    alt={announcement.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute inset-0 p-6 flex flex-col justify-end">
                    <h3 className="text-xl font-black text-white mb-1 leading-tight">{announcement.title}</h3>
                    {announcement.content && <p className="text-white/90 font-medium text-xs">{announcement.content}</p>}
                  </div>
                </div>
              ) : (
                <div className={`w-full h-full p-6 flex flex-col justify-center bg-gradient-to-r ${announcement.color || 'from-orange-400 to-orange-600'}`}>
                  <h3 className="text-xl font-black text-white mb-1 leading-tight">{announcement.title}</h3>
                  {announcement.content && <p className="text-white/80 font-medium text-xs">{announcement.content}</p>}
                </div>
              )}
            </div>
          ))}
          <div className={`absolute bottom-4 ${language === 'ar' ? 'right-6' : 'left-6'} flex gap-1.5 z-20`}>
            {announcements.map((_, idx) => (
              <div key={idx} className={`h-1 rounded-full transition-all ${idx === activeBanner ? 'bg-white w-6' : 'bg-white/40 w-1.5'}`} />
            ))}
          </div>
        </div>
      )}

      {!hasSearchResults && (
        <div className="space-y-4">
          <h3 className="text-lg font-black text-slate-800 px-1">{t('services')}</h3>
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
            {categorySource.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className="flex flex-col items-center gap-2 group min-w-[68px]"
              >
                <div className="w-[68px] h-[68px] flex items-center justify-center transition-transform active:scale-90">
                  {typeof cat.icon === 'string' ? <img src={cat.icon} alt={cat.name} className="w-full h-full object-contain" /> : cat.icon}
                </div>
                <span className="text-[10px] font-black text-slate-600 text-center leading-tight whitespace-nowrap">
                  {cat.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {isExplorerMode ? (
        <div className="space-y-4 animate-in slide-in-from-bottom-6 duration-700 pb-10">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-lg font-black text-slate-800">{t('allProducts')}</h3>
            <button onClick={() => onToggleExplorer(false)} className="text-[10px] font-black uppercase text-orange-600">{t('collapse')}</button>
          </div>
          <div className="overflow-y-auto max-h-[70vh] flex flex-col gap-4 px-1">
            {allProducts.map((p, idx) => (
              <div
                key={`${p.id}-${idx}`}
                onClick={() => onSelectProduct(p)}
                className="bg-white rounded-[2rem] border border-slate-50 p-3 shadow-sm flex flex-col gap-3 group active:scale-95 transition-all cursor-pointer"
              >
                <div className="relative">
                  <img src={p.image} className="w-full aspect-square object-cover rounded-2xl" alt={p.name} />
                  <div className="absolute bottom-2 right-2 bg-white/90 backdrop-blur-md px-2 py-0.5 rounded-lg">
                    <span className="text-[9px] font-black text-orange-600">{p.price} DH</span>
                  </div>
                </div>
                <div className="px-1">
                  <h4 className="font-bold text-[11px] text-slate-800 line-clamp-1">{p.name}</h4>
                  <p className="text-[8px] font-black text-slate-400 uppercase truncate">{p.storeName}</p>
                </div>
                <button className="w-full bg-slate-900 text-white py-2 rounded-xl text-[9px] font-black uppercase tracking-widest">{t('buy')}</button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-lg font-black text-slate-800 tracking-tight">{t('popularStores')}</h3>
              {storeSource.length > 3 && onSeeMoreStores && (
                <button
                  className="text-xs font-bold text-orange-600 underline hover:text-orange-800 focus:outline-none"
                  style={{ padding: 0, background: 'none', border: 'none' }}
                  onClick={onSeeMoreStores}
                >
                  {t('seeMore')}
                </button>
              )}
            </div>
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1 px-1">
              {storeSource.slice(0, 3).map((store, idx) => (
                <div
                  key={`${store.id}-${idx}`}
                  className="min-w-[220px] bg-white rounded-[2rem] border border-slate-50 p-3 shadow-sm flex flex-col gap-3 group active:scale-95 transition-all cursor-pointer"
                >
                  <div className="relative">
                    <img src={store.image} className="w-full aspect-square object-cover rounded-2xl" alt={store.name} />
                  </div>
                  <div className="px-1">
                    <h4 className="font-bold text-[11px] text-slate-800 line-clamp-1">{store.name}</h4>
                    <p className="text-[8px] font-black text-slate-400 uppercase truncate">{store.category}</p>
                  </div>
                  <button className="w-full bg-slate-900 text-white py-2 rounded-xl text-[9px] font-black uppercase tracking-widest" onClick={() => onSelectStore(store)}>{t('viewStore')}</button>
                </div>
              ))}
            </div>
          </div>

          {/* New Stores Row */}
          {storeSource.some(s => s.is_new) && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-lg font-black text-slate-800 tracking-tight">{t('newStores')}</h3>
              </div>
              <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1 px-1">
                {storeSource.filter(s => s.is_new).map((store, idx) => (
                  <div
                    key={`new-${store.id}-${idx}`}
                    className="min-w-[220px] bg-white rounded-[2rem] border border-slate-50 p-3 shadow-sm flex flex-col gap-3 group active:scale-95 transition-all cursor-pointer"
                  >
                    <div className="relative">
                      <img src={store.image} className="w-full aspect-square object-cover rounded-2xl" alt={store.name} />
                      <div className="absolute top-3 left-3 bg-orange-600 text-white text-[8px] font-black px-2 py-1 rounded-full uppercase tracking-widest shadow-lg">
                        NEW
                      </div>
                    </div>
                    <div className="px-1">
                      <h4 className="font-bold text-[11px] text-slate-800 line-clamp-1">{store.name}</h4>
                      <p className="text-[8px] font-black text-slate-400 uppercase truncate">{store.category}</p>
                    </div>
                    <button className="w-full bg-slate-900 text-white py-2 rounded-xl text-[9px] font-black uppercase tracking-widest" onClick={() => onSelectStore(store)}>{t('viewStore')}</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Home;
