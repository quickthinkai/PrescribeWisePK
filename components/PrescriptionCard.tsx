
import React, { useEffect, useState } from 'react';
import { PrescribedMedicine, Language } from '../types';
import { generateMedicineImage } from '../services/geminiService';

interface Props {
  medicine: PrescribedMedicine;
  index: number;
  selection: { alternativeIndex: number; quantity: number };
  onUpdate: (altIndex: number, qty: number) => void;
  lang: Language;
}

export const PrescriptionCard: React.FC<Props> = ({ medicine, index, selection, onUpdate, lang }) => {
  const isUr = lang === 'ur';
  const [images, setImages] = useState<{ [key: number]: string }>({});

  useEffect(() => {
    const fetchImages = async () => {
      const newImages: { [key: number]: string } = {};
      for (let i = 0; i < medicine.alternatives.length; i++) {
        const alt = medicine.alternatives[i];
        if (alt.visualDescriptor) {
          const img = await generateMedicineImage(alt.visualDescriptor);
          if (img) newImages[i] = img;
        }
      }
      setImages(prev => ({ ...prev, ...newImages }));
    };
    fetchImages();
  }, [medicine.alternatives]);

  const t = {
    purpose: isUr ? 'استعمال اور بیماری کا علاج' : 'Usage & Disease Treatment',
    altBrands: isUr ? 'سستی متبادل ادویات منتخب کریں' : 'Select Cheaper Alternative',
    qty: isUr ? 'مقدار (تعداد)' : 'Quantity',
    price: isUr ? 'قیمت' : 'Price',
    suggestedPrice: isUr ? 'ڈاکٹر کی تجویز کردہ قیمت' : 'Doctor Suggested Price',
    rs: isUr ? 'روپے' : 'Rs.'
  };

  const selectedIdx = selection?.alternativeIndex ?? 0;
  const currentAlt = medicine.alternatives[selectedIdx];
  const itemPrice = Number(currentAlt?.approxPricePKR) || 0;
  const currentQty = Number(selection?.quantity) || 0;
  const totalMedPrice = (itemPrice * currentQty).toFixed(2);

  const handleAltSelection = (aIdx: number) => {
    onUpdate(aIdx, currentQty);
  };

  const handleQtyChange = (val: string) => {
    const newQty = Math.max(0, parseInt(val) || 0);
    onUpdate(selectedIdx, newQty);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-4">
      <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-start">
        <div className={isUr ? 'text-right' : 'text-left'}>
          <h3 className="text-lg font-bold text-slate-800">{medicine.originalName || medicine.activeIngredient}</h3>
          <p className="text-xs text-slate-500 italic">{medicine.activeIngredient} - {medicine.strength}</p>
          {medicine.suggestedBrandPricePerItem && (
            <p className="text-[10px] text-blue-600 font-bold mt-1">
              {t.suggestedPrice}: {medicine.suggestedBrandPricePerItem}
            </p>
          )}
        </div>
        <span className="text-[10px] font-bold px-2 py-1 bg-blue-100 text-blue-700 rounded uppercase">{medicine.dosageForm}</span>
      </div>

      <div className="p-4">
        <div className="mb-4">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{t.purpose}</label>
          <p className={`text-sm text-slate-700 leading-relaxed font-medium ${isUr ? 'text-right' : 'text-left'}`}>
            {medicine.purpose}
          </p>
        </div>

        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">{t.altBrands}</label>
          <div className="space-y-2">
            {medicine.alternatives.map((alt, aIdx) => {
              const isSelected = selectedIdx === aIdx;
              const hasImage = !!images[aIdx];
              
              return (
                <div 
                  key={aIdx} 
                  onClick={() => handleAltSelection(aIdx)}
                  className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-all ${
                    isSelected 
                      ? 'border-green-600 bg-green-50 shadow-sm' 
                      : 'border-white bg-white hover:border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-green-600 bg-green-600' : 'border-slate-300'
                    }`}>
                      {isSelected && <div className="w-2 h-2 bg-white rounded-full"></div>}
                    </div>
                    
                    {hasImage ? (
                      <img src={images[aIdx]} alt={alt.brandName} className="w-10 h-10 rounded-md object-cover border border-slate-200 shrink-0" />
                    ) : (
                      <div className="w-10 h-10 bg-slate-200 rounded-md flex items-center justify-center shrink-0">
                        <span className="text-lg">💊</span>
                      </div>
                    )}

                    <div className={isUr ? 'text-right' : 'text-left'}>
                      <p className="text-sm font-bold text-slate-800 leading-tight">{alt.brandName}</p>
                      <p className="text-[10px] text-slate-500 font-medium">{alt.pricePerItem}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-green-600">{t.rs} {alt.approxPricePKR}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between">
            <div className={`flex items-center gap-2 ${isUr ? 'flex-row-reverse' : 'flex-row'}`}>
              <label className="text-xs font-bold text-slate-500 uppercase">{t.qty}:</label>
              <input 
                type="number" 
                min="0"
                className="w-16 p-2 border rounded-lg text-sm text-center font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                value={currentQty}
                onChange={(e) => handleQtyChange(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400 uppercase font-bold">{t.price}</p>
              <p className="text-lg font-black text-slate-900">
                {isUr ? totalMedPrice + ' ' + t.rs : t.rs + ' ' + totalMedPrice}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
