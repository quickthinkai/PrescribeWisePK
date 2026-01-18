
import React, { useState, useRef, useMemo } from 'react';
import { analyzePrescription } from './services/geminiService';
import { AnalysisResult, AppStatus, SelectionState, Language } from './types';
import { PrescriptionCard } from './components/PrescriptionCard';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [lang, setLang] = useState<Language>('en');
  const [otherConditions, setOtherConditions] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<{title: string, detail: string} | null>(null);
  const [isManualMode, setIsManualMode] = useState(false);
  const [manualMedName, setManualMedName] = useState('');
  
  const [selections, setSelections] = useState<SelectionState>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalPrice = useMemo(() => {
    if (!result) return 0;
    return result.medicines.reduce((sum, med, idx) => {
      const sel = selections[idx] || { alternativeIndex: 0, quantity: 0 };
      const price = med.alternatives[sel.alternativeIndex]?.approxPricePKR || 0;
      return sum + (price * sel.quantity);
    }, 0);
  }, [result, selections]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImagePreview(base64);
        process(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const process = async (input: string) => {
    setStatus(AppStatus.LOADING);
    setError(null);
    try {
      const data = await analyzePrescription(input, lang, otherConditions);
      
      if (!data.medicines || data.medicines.length === 0) {
        throw new Error("UNREADABLE");
      }

      setResult(data);
      const initial: SelectionState = {};
      data.medicines.forEach((_, i) => initial[i] = { alternativeIndex: 0, quantity: 1 });
      setSelections(initial);
      setStatus(AppStatus.SUCCESS);
    } catch (err: any) {
      console.error(err);
      let errorTitle = lang === 'en' ? "Analysis Failed" : "تجزیہ ناکام رہا";
      let errorDetail = lang === 'en' 
        ? "We couldn't process this request. Please try again with a clearer photo." 
        : "ہم اس درخواست پر کارروائی نہیں کر سکے۔ براہ کرم واضح تصویر کے ساتھ دوبارہ کوشش کریں۔";

      if (err.message === "UNREADABLE") {
        errorDetail = lang === 'en' 
          ? "The image is too blurry or no medicines were found. Please take a steadier photo." 
          : "تصویر بہت دھندلی ہے یا کوئی دوائیں نہیں ملی۔ براہ کرم واضح تصویر کھینچیں۔";
      } else if (err.status === 429) {
        errorDetail = lang === 'en' 
          ? "Too many requests. Please wait a moment and try again." 
          : "بہت زیادہ درخواستیں بھیجی گئیں۔ براہ کرم تھوڑی دیر بعد دوبارہ کوشش کریں۔";
      }

      setError({ title: errorTitle, detail: errorDetail });
      setStatus(AppStatus.ERROR);
    }
  };

  const updateSelection = (mIdx: number, aIdx: number, qty: number) => {
    setSelections(prev => ({ ...prev, [mIdx]: { alternativeIndex: aIdx, quantity: qty } }));
  };

  const reset = () => {
    setStatus(AppStatus.IDLE);
    setResult(null);
    setImagePreview(null);
    setSelections({});
    setIsManualMode(false);
    setManualMedName('');
    setError(null);
  };

  const t = {
    title: lang === 'en' ? 'PrescribeWise PK' : 'پریسکرائب وائز پاکستان',
    upload: lang === 'en' ? 'Scan Prescription' : 'نسخہ سکین کریں',
    manual: lang === 'en' ? 'Manual Entry' : 'خود سے لکھیں',
    other: lang === 'en' ? 'Other Medical Conditions' : 'دیگر بیماریاں',
    foodRec: lang === 'en' ? 'Best Foods' : 'بہترین غذائیں',
    foodAvoid: lang === 'en' ? 'Avoid Foods' : 'پرہیز والی غذائیں',
    total: lang === 'en' ? 'Grand Total' : 'کل قیمت',
    search: lang === 'en' ? 'Search' : 'تلاش کریں',
    retry: lang === 'en' ? 'Try Again' : 'دوبارہ کوشش کریں',
  };

  const isRtl = lang === 'ur';

  return (
    <div className={`min-h-screen bg-slate-50 flex flex-col pb-32 ${isRtl ? 'text-right' : 'text-left'}`} dir={isRtl ? 'rtl' : 'ltr'}>
      <header className="bg-white border-b p-4 sticky top-0 z-30 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black">P</div>
          <h1 className="font-bold text-slate-900">{t.title}</h1>
        </div>
        <div className="flex bg-slate-100 rounded-lg p-1" dir="ltr">
          <button onClick={() => setLang('en')} className={`px-3 py-1 text-xs font-bold rounded ${lang === 'en' ? 'bg-white shadow text-blue-600' : 'text-slate-500'}`}>EN</button>
          <button onClick={() => setLang('ur')} className={`px-3 py-1 text-xs font-bold rounded ${lang === 'ur' ? 'bg-white shadow text-blue-600' : 'text-slate-500'}`}>اردو</button>
        </div>
      </header>

      <main className="max-w-xl mx-auto w-full p-4">
        {status === AppStatus.IDLE && (
          <div className="space-y-6 pt-8">
            <div className="bg-white p-6 rounded-2xl border shadow-sm">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-3">{t.other}</label>
              <textarea 
                className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                rows={2}
                placeholder={lang === 'en' ? "e.g. Diabetes, BP..." : "مثلاً شوگر، بلڈ پریشر..."}
                value={otherConditions}
                onChange={e => setOtherConditions(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <label className="cursor-pointer bg-blue-600 text-white p-6 rounded-2xl shadow-xl shadow-blue-100 text-center flex flex-col items-center gap-2 hover:bg-blue-700 transition-all">
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                <span className="font-bold text-lg">{t.upload}</span>
              </label>

              <button onClick={() => setIsManualMode(true)} className="p-4 rounded-2xl border-2 border-slate-200 bg-white text-slate-700 font-bold hover:bg-slate-50 transition-all">
                {t.manual}
              </button>
            </div>
            
            {isManualMode && (
              <div className="bg-white p-6 rounded-2xl border animate-in slide-in-from-top-4">
                <input 
                  type="text"
                  placeholder={lang === 'en' ? "Medicine Name..." : "دوا کا نام لکھیں..."}
                  className="w-full p-4 rounded-xl border mb-4 outline-none focus:ring-2 focus:ring-blue-500"
                  value={manualMedName}
                  onChange={e => setManualMedName(e.target.value)}
                />
                <button onClick={() => process(manualMedName)} className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold">{t.search}</button>
              </div>
            )}
          </div>
        )}

        {status === AppStatus.LOADING && (
          <div className="py-20 text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="font-bold text-slate-700">{lang === 'en' ? 'Analyzing...' : 'تجزیہ ہو رہا ہے...'}</p>
          </div>
        )}

        {status === AppStatus.ERROR && error && (
          <div className="py-12 text-center animate-in zoom-in-95">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">⚠️</div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">{error.title}</h2>
            <p className="text-slate-600 mb-8 max-w-sm mx-auto">{error.detail}</p>
            <button 
              onClick={reset}
              className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-blue-100"
            >
              {t.retry}
            </button>
          </div>
        )}

        {status === AppStatus.SUCCESS && result && (
          <div className="space-y-6 pt-4 animate-in fade-in">
            <div className="space-y-4">
              {result.medicines.map((med, i) => (
                <PrescriptionCard 
                  key={i} 
                  index={i} 
                  medicine={med} 
                  selection={selections[i]} 
                  onUpdate={(altIdx, qty) => updateSelection(i, altIdx, qty)}
                  lang={lang}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-green-50 border border-green-100 p-5 rounded-2xl">
                <h4 className="text-sm font-black text-green-700 uppercase mb-3 flex items-center gap-2">
                  <span>🥗</span> {t.foodRec}
                </h4>
                <ul className="text-sm text-green-800 space-y-1">
                  {result.recommendedFoods.map((f, i) => <li key={i}>• {f}</li>)}
                </ul>
              </div>
              <div className="bg-red-50 border border-red-100 p-5 rounded-2xl">
                <h4 className="text-sm font-black text-red-700 uppercase mb-3 flex items-center gap-2">
                  <span>🚫</span> {t.foodAvoid}
                </h4>
                <ul className="text-sm text-red-800 space-y-1">
                  {result.restrictedFoods.map((f, i) => <li key={i}>• {f}</li>)}
                </ul>
              </div>
            </div>

            {result.summaryNote && (
              <div className="bg-blue-50 border border-blue-100 p-5 rounded-2xl">
                <p className="text-sm text-blue-900 leading-relaxed">{result.summaryNote}</p>
              </div>
            )}

            <div className="bg-slate-100 p-4 rounded-xl text-[11px] text-slate-500 italic border border-slate-200 leading-relaxed text-center">
              {result.disclaimer}
            </div>
          </div>
        )}
      </main>

      {status === AppStatus.SUCCESS && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t shadow-2xl z-40" dir="ltr">
          <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.total}</span>
              <span className="text-2xl font-black text-blue-600">Rs. {totalPrice.toFixed(2)}</span>
            </div>
            <button onClick={reset} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold text-sm">
              {lang === 'en' ? 'Start New' : 'دوبارہ شروع کریں'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
