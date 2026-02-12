
import React, { useState } from 'react';
import { Product, CategoryID, Language } from '../types';
import { Camera, FileText, Send, CheckCircle2, X, ZoomIn } from 'lucide-react';
import { setZoomEnabled } from '../lib/zoomUtils';
import { TRANSLATIONS } from '../constants';

// Icône personnalisée Coupe d'Hygie pour la zone d'upload
const HygieiaIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 512 512" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M256 0c-44.2 0-80 35.8-80 80 0 16.6 5.1 32 13.8 44.8C117.7 143.7 64 203.6 64 275.6v20.4H0v32h512v-32h-64v-20.4c0-72-53.7-131.9-125.8-150.8 8.7-12.8 13.8-28.2 13.8-44.8 0-44.2-35.8-80-80-80zm0 32c26.5 0 48 21.5 48 48s-21.5 48-48 48-48-21.5-48-48 21.5-48 48-48zm0 128c61.9 0 112 50.1 112 112v13.6c-41.5 6.3-84.6 10.4-112 10.4s-70.5-4.1-112-10.4V272c0-61.9 50.1-112 112-112zm0 168c34.8 0 83.2-5.4 128-13.3v7.3c0 88.4-71.6 160-160 160S96 452.4 96 364v-7.3c44.8 7.9 93.2 13.3 128 13.3zm-32 152v32h64v-32H224z" />
  </svg>
);

interface ProductOrderViewProps {
  product: Product;
  category: CategoryID;
  language: Language;
  onConfirm: (product: Product, text: string, image: string | null) => void;
}

const ProductOrderView: React.FC<ProductOrderViewProps> = ({ product, category, language, onConfirm }) => {
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [isMagnified, setIsMagnified] = useState(false);
  const isPharmacy = category === CategoryID.PHARMACIE;
  const t = (key: string) => TRANSLATIONS[language][key] || key;

  React.useEffect(() => {
    if (isImageZoomed) {
      setZoomEnabled(true);
    } else {
      setZoomEnabled(false);
    }
    return () => setZoomEnabled(false);
  }, [isImageZoomed]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="p-6 space-y-8 animate-in slide-in-from-bottom-10 duration-500">
      <div className="flex flex-col items-center text-center space-y-4">
        <div
          className="w-48 h-48 rounded-[3rem] overflow-hidden shadow-2xl ring-4 ring-slate-50 cursor-pointer active:scale-95 transition-transform relative group"
          onClick={() => setIsImageZoomed(true)}
        >
          <img src={product.image} className="w-full h-full object-cover" alt={product.name} />
          {/* Zoom indicator */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
            <div className="bg-white/90 backdrop-blur-sm rounded-full p-2 opacity-0 group-hover:opacity-100 group-active:scale-90 transition-all shadow-lg">
              <ZoomIn className="w-6 h-6 text-slate-800" />
            </div>
          </div>
          {/* Mobile tap hint */}
          <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-sm rounded-full p-1.5 shadow-lg">
            <ZoomIn className="w-4 h-4 text-white" />
          </div>
        </div>
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">{product.name}</h2>
          <p className="text-orange-600 font-black text-xl">{product.price} DH</p>
          <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest mt-1">{product.storeName}</p>
          {product.description && (
            <p className="text-sm text-slate-600 mt-2 font-medium">{product.description}</p>
          )}
        </div>
      </div>

      {/* Image Zoom Modal */}
      {isImageZoomed && (
        <div
          className={`fixed inset-0 z-50 bg-black/95 animate-in fade-in duration-200 ${isMagnified ? 'overflow-auto' : 'flex items-center justify-center p-4'}`}
          onClick={() => { setIsImageZoomed(false); setIsMagnified(false); }}
        >
          <button
            onClick={() => { setIsImageZoomed(false); setIsMagnified(false); }}
            className="fixed top-4 right-4 bg-white/10 rounded-full text-white hover:bg-white/20 z-[60] p-3"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            className={`transition-all duration-300 ${isMagnified ? 'w-[200vw] cursor-zoom-out min-h-screen flex items-center justify-center' : 'relative cursor-zoom-in'}`}
            onClick={(e) => {
              e.stopPropagation();
              setIsMagnified(!isMagnified);
            }}
          >
            <img
              src={product.image}
              className={`${isMagnified ? 'w-full h-auto' : 'max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl'}`}
              alt={product.name}
            />
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div className="space-y-3">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 flex items-center gap-2">
            <FileText className="w-3 h-3" />
            {isPharmacy ? "Détails de l'ordonnance / Médicaments" : "Instructions spéciales (Cuisson, Note, etc.)"}
          </label>
          <textarea
            className="w-full p-6 bg-slate-50 border border-slate-200 rounded-[2rem] focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none min-h-[140px] font-bold text-sm leading-relaxed shadow-inner"
            placeholder={isPharmacy ? t('pharmacyPlaceholder') : t('writeOrderPlaceholder')}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <div className="space-y-3">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 flex items-center gap-2">
            <Camera className="w-3 h-3" />
            {isPharmacy ? "Uploader votre Ordonnance" : "Photo de référence (Reçu ou Article)"}
          </label>
          <div className={`p-8 rounded-[2.5rem] border-2 border-dashed flex flex-col items-center justify-center gap-3 transition-all ${image ? 'bg-emerald-50 border-emerald-500' : 'bg-slate-50 border-slate-200'}`}>
            {image ? (
              <div className="relative w-full h-40">
                <img src={image} className="w-full h-full object-cover rounded-2xl" alt="Preview" />
                <button onClick={() => setImage(null)} className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full"><X className="w-4 h-4" /></button>
              </div>
            ) : (
              <>
                <div className={`w-14 h-14 rounded-full flex items-center justify-center ${isPharmacy ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'}`}>
                  {isPharmacy ? <HygieiaIcon className="w-7 h-7" /> : <Camera className="w-7 h-7" />}
                </div>
                <input type="file" accept="image/*" id="product-img" className="hidden" onChange={handleImageUpload} />
                <label htmlFor="product-img" className="text-[10px] font-black uppercase tracking-widest bg-slate-900 text-white px-6 py-3 rounded-xl cursor-pointer hover:scale-105 active:scale-95 transition-all">SÉLECTIONNER PHOTO</label>
              </>
            )}
          </div>
        </div>
      </div>

      <button
        onClick={() => onConfirm(product, text, image)}
        className="w-full bg-orange-600 text-white py-5 rounded-[2rem] font-black text-lg shadow-xl shadow-orange-200 flex items-center justify-center gap-3 active:scale-95 transition-all uppercase tracking-tight"
      >
        Valider pour l'achat <Send className="w-5 h-5" />
      </button>
    </div>
  );
};

export default ProductOrderView;
