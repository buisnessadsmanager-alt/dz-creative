import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import { ShootConfig, AlgerianContext, GeneratedShoot, ModelType, MarketingSuggestion } from './types';
import { generateShoot, analyzeProductMarketing, generateEcomShoot, generateVariation } from './services/geminiService';
import { storage } from './services/storageService';
import JSZip from 'jszip';
import GenerationModeModal from './components/GenerationModeModal';
import BatchCatalogView from './components/BatchCatalogView';


// Interface for batch generation results
interface BatchResult {
  suggestion: MarketingSuggestion;
  imageUrl: string | null;
  status: 'pending' | 'generating' | 'done' | 'error';
  selected: boolean;
}

const App: React.FC = () => {
  const [isDataReady, setIsDataReady] = useState(false);
  const [activeTab, setActiveTab] = useState('new');
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // States for "Nouveau Shooting"
  const [productImage, setProductImage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<MarketingSuggestion[]>([]);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState<number | null>(null);
  const [selectedContext, setSelectedContext] = useState<AlgerianContext>(AlgerianContext.STUDIO_MINIMALIST);
  const [isGenerationModalOpen, setIsGenerationModalOpen] = useState(false);
  const [batchResults, setBatchResults] = useState<BatchResult[]>([]);
  const [isBatchGenerating, setIsBatchGenerating] = useState(false);

  // States for "Pack E-commerce"
  const [ecomProductImage, setEcomProductImage] = useState<string | null>(null);
  const [ecomProductName, setEcomProductName] = useState('');
  const [ecomAngles, setEcomAngles] = useState<string[]>([]);
  const [ecomBgColor, setEcomBgColor] = useState('#FFFFFF');
  const [isGeneratingEcomPack, setIsGeneratingEcomPack] = useState(false);
  const [ecomProgress, setEcomProgress] = useState({ current: 0, total: 0, status: '' });

  // States for "Studio Variation"
  const [variationImage, setVariationImage] = useState<string | null>(null);
  const [selectedVarStyle, setSelectedVarStyle] = useState('Cinematic Ad');
  const [customVarInstruction, setCustomVarInstruction] = useState('');
  const [isGeneratingVariation, setIsGeneratingVariation] = useState(false);
  
  const ECOM_ANGLES = ["Face", "Profil", "Dos", "3/4", "Dessus", "Détail"];

  const VAR_STYLES = [
    { id: 'Cinematic Ad', label: 'Cinématique Pro', icon: '🎬', thumb: 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?q=80&w=200&auto=format&fit=crop' },
    { id: 'Cyberpunk Neon', label: 'Cyberpunk Futuriste', icon: '⚡', thumb: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=200&auto=format&fit=crop' },
    { id: 'Summer Vibrant', label: 'Été Solaire', icon: '☀️', thumb: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=200&auto=format&fit=crop' },
    { id: 'Noir Luxury', label: 'Luxe Minimaliste', icon: '💎', thumb: 'https://images.unsplash.com/photo-1501127122-f385ca6ddd9d?q=80&w=200&auto=format&fit=crop' },
    { id: 'Moody Shadows', label: 'Ombres Dramatiques', icon: '🌑', thumb: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?q=80&w=200&auto=format&fit=crop' },
  ];

  const [generatedShoots, setGeneratedShoots] = useState<GeneratedShoot[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const shoots = await storage.getItem<GeneratedShoot[]>('dz_global_shoots') || [];
        setGeneratedShoots(shoots);
      } catch (err) {
        console.error("Storage Error:", err);
      }
      setIsDataReady(true);
    };
    loadData();
  }, []);

  useEffect(() => {
    if (productImage && activeTab === 'new') {
      const runAnalysis = async () => {
        setIsAnalyzing(true);
        setSuggestions([]);
        setSelectedSuggestionIndex(null);
        setBatchResults([]);
        try {
          const res = await analyzeProductMarketing(productImage);
          setSuggestions(res);
          if (res.length > 0) setSelectedSuggestionIndex(0);
        } catch (e) {
          console.error("Auto-analysis error:", e);
        } finally {
          setIsAnalyzing(false);
        }
      };
      runAnalysis();
    }
  }, [productImage, activeTab]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent, setter: (val: string | null) => void) => {
    let file: File | undefined;
    if ('dataTransfer' in e) {
      e.preventDefault();
      file = e.dataTransfer.files?.[0];
    } else {
      file = (e.target as HTMLInputElement).files?.[0];
    }

    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setter(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const saveShoots = async (updatedShoots: GeneratedShoot[]) => {
    try {
      await storage.setItem('dz_global_shoots', updatedShoots);
      setGeneratedShoots(updatedShoots);
    } catch (err) {
      setError("Erreur de sauvegarde locale.");
    }
  };

  const handleSaveBatchToGallery = async (shoots: { imageUrl: string; prompt: string }[]) => {
    const newShoots: GeneratedShoot[] = shoots.map(s => ({
        id: Date.now().toString() + s.prompt,
        imageUrl: s.imageUrl,
        prompt: `Catalogue: ${s.prompt}`,
        timestamp: Date.now()
    }));

    if (newShoots.length > 0) {
      await saveShoots([...newShoots, ...generatedShoots]);
      setActiveTab('gallery');
    }
  };


  const deleteShoot = async (id: string) => {
    const updated = generatedShoots.filter(s => s.id !== id);
    await saveShoots(updated);
  };

  const downloadImage = (imageUrl: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `dzstudio_${fileName.replace(/\s+/g, '_')}.png`;
    link.click();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleGenerateRequest = () => {
    if (!productImage || isGenerating || isAnalyzing || selectedSuggestionIndex === null) return;
    setIsGenerationModalOpen(true);
  };

  const handleGenerationModeSelect = (mode: 'single' | 'batch') => {
    setIsGenerationModalOpen(false);
    if (mode === 'single') {
      runSingleGeneration();
    } else {
      runBatchGeneration();
    }
  };

  const runSingleGeneration = async () => {
    if (!productImage || selectedSuggestionIndex === null) return;
    setIsGenerating(true);
    setError(null);
    try {
      const selectedSugg = suggestions[selectedSuggestionIndex];
      const config: ShootConfig = {
        productName: "Produit Campagne",
        targetAudience: "Marché Algérien",
        context: selectedContext,
        modelType: ModelType.NONE,
        vibe: "Luxe",
        additionalPrompt: "",
        storeName: "Studio",
        marketingText: "",
        selectedSuggestion: `${selectedSugg.angle}: ${selectedSugg.context_visual}`
      };
      
      const imageUrl = await generateShoot(productImage, config);
      const newShoot: GeneratedShoot = {
        id: Date.now().toString(),
        imageUrl,
        prompt: selectedSugg.angle,
        timestamp: Date.now(),
      };
      await saveShoots([newShoot, ...generatedShoots]);
      setActiveTab('gallery');
    } catch (err) {
      setError("Erreur lors de la génération du shooting.");
    } finally {
      setIsGenerating(false);
    }
  };

  const runBatchGeneration = async () => {
    if (!productImage) return;
    setIsBatchGenerating(true);
    setError(null);
    setBatchResults(suggestions.map(s => ({ suggestion: s, imageUrl: null, status: 'pending', selected: true })));

    for (let i = 0; i < suggestions.length; i++) {
        setBatchResults(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'generating' } : r));
        try {
            const sugg = suggestions[i];
            const config: ShootConfig = {
              productName: "Produit Campagne",
              targetAudience: "Marché Algérien",
              context: selectedContext,
              modelType: ModelType.NONE,
              vibe: "Luxe",
              additionalPrompt: "",
              storeName: "Studio",
              marketingText: "",
              selectedSuggestion: `${sugg.angle}: ${sugg.context_visual}`
            };
            const imageUrl = await generateShoot(productImage, config);
            setBatchResults(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'done', imageUrl } : r));
        } catch (err) {
            console.error(`Error generating for angle: ${suggestions[i].angle}`, err);
            setBatchResults(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'error' } : r));
        }
    }
    setIsBatchGenerating(false);
  };
  
  const handleRedoBatchItem = async (index: number) => {
    if (!productImage) return;

    setBatchResults(prev => prev.map((r, idx) => idx === index ? { ...r, status: 'generating', imageUrl: null } : r));
    try {
        const sugg = suggestions[index];
        const config: ShootConfig = {
          productName: "Produit Campagne",
          targetAudience: "Marché Algérien",
          context: selectedContext,
          modelType: ModelType.NONE,
          vibe: "Luxe",
          additionalPrompt: "",
          storeName: "Studio",
          marketingText: "",
          selectedSuggestion: `${sugg.angle}: ${sugg.context_visual}`
        };
        const imageUrl = await generateShoot(productImage, config);
        setBatchResults(prev => prev.map((r, idx) => idx === index ? { ...r, status: 'done', imageUrl, selected: true } : r));
    } catch (err) {
        setBatchResults(prev => prev.map((r, idx) => idx === index ? { ...r, status: 'error' } : r));
    }
  }

  const handleToggleBatchSelection = (index: number) => {
      setBatchResults(prev => prev.map((r, idx) => idx === index ? { ...r, selected: !r.selected } : r));
  }

  const handleSaveBatchSelection = async () => {
      const toSave = batchResults.filter(r => r.selected && r.imageUrl);
      const newShoots: GeneratedShoot[] = toSave.map(r => ({
          id: Date.now().toString() + r.suggestion.angle,
          imageUrl: r.imageUrl!,
          prompt: r.suggestion.angle,
          timestamp: Date.now()
      }));

      if (newShoots.length > 0) {
        await saveShoots([...newShoots, ...generatedShoots]);
        setBatchResults([]);
        setActiveTab('gallery');
      } else {
        setError("Aucune image sélectionnée ou valide à sauvegarder.");
      }
  }

  const handleGenerateVariation = async () => {
    if (!variationImage) return;
    setIsGeneratingVariation(true);
    setError(null);
    try {
      const imageUrl = await generateVariation(variationImage, selectedVarStyle, customVarInstruction);
      const newShoot: GeneratedShoot = {
        id: Date.now().toString(),
        imageUrl,
        prompt: `Variation ${selectedVarStyle}`,
        timestamp: Date.now(),
      };
      await saveShoots([newShoot, ...generatedShoots]);
      setActiveTab('gallery');
    } catch (err) {
      setError("Erreur lors de la génération de la variation.");
    } finally {
      setIsGeneratingVariation(false);
    }
  };

  const handleGenerateEcomPack = async () => {
    if (!ecomProductImage || !ecomProductName || ecomAngles.length === 0) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }
    setError(null);
    setIsGeneratingEcomPack(true);
    const totalCount = ecomAngles.length;
    setEcomProgress({ current: 0, total: totalCount, status: 'Initialisation...' });
    
    const zip = new JSZip();
    const tempNewShoots: GeneratedShoot[] = [];

    try {
      for (let i = 0; i < totalCount; i++) {
        const angle = ecomAngles[i];
        setEcomProgress({ current: i + 1, total: totalCount, status: `Rendu : ${angle}` });
        const imageUrl = await generateEcomShoot(ecomProductImage, ecomProductName, angle, ecomBgColor);
        
        if (imageUrl) {
          const base64Data = imageUrl.split('base64,')[1];
          zip.file(`${ecomProductName.replace(/\s+/g, '_')}_${angle}.png`, base64Data, { base64: true });
          tempNewShoots.push({ id: Date.now().toString() + i, imageUrl, prompt: `${ecomProductName} (${angle})`, timestamp: Date.now() });
        }
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `Pack_${ecomProductName}.zip`;
      link.click();

      await saveShoots([...tempNewShoots, ...generatedShoots]);
      setActiveTab('gallery');
    } catch (err) {
      setError("Erreur lors de la génération du pack.");
    } finally {
      setIsGeneratingEcomPack(false);
    }
  };

  if (!isDataReady) return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white space-y-6">
      <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      <div className="text-xl font-black tracking-widest uppercase animate-pulse">DzCreative Studio</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex selection:bg-indigo-500 selection:text-white">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-grow ml-72 p-10">
        <div className="max-w-7xl mx-auto">
          
          <GenerationModeModal 
            isOpen={isGenerationModalOpen}
            onClose={() => setIsGenerationModalOpen(false)}
            onSelect={handleGenerationModeSelect}
          />

          <header className="flex justify-between items-end mb-12">
            <div>
              <div className="flex items-center gap-3 text-indigo-600 mb-2">
                <div className="h-px w-8 bg-indigo-600"></div>
                <span className="text-[10px] font-black uppercase tracking-widest">Workspace Personnel</span>
              </div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                {activeTab === 'new' ? 'Shooting Créatif Strategic' : 
                 activeTab === 'ecom' ? 'Catalogue E-com Pro' :
                 activeTab === 'batch-catalog' ? 'Générateur de Catalogue en Masse' :
                 activeTab === 'variation' ? 'Studio Variation' :
                 activeTab === 'gallery' ? 'Galerie Finale' : 'Paramètres'}
              </h1>
            </div>
          </header>

          {error && (
            <div className="bg-red-500 text-white p-5 rounded-3xl mb-8 flex justify-between items-center shadow-lg shadow-red-200 animate-in slide-in-from-top-4 duration-300">
              <div className="flex items-center gap-3">
                <span className="text-xl">⚠️</span>
                <p className="font-bold">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="p-2 hover:bg-white/20 rounded-xl transition">✕</button>
            </div>
          )}

          {activeTab === 'new' && (
            <div className="space-y-12 animate-in fade-in duration-500">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
                {/* Upload Section */}
                <div className="lg:col-span-1">
                  <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 sticky top-10">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 text-center">Produit Client</h3>
                    <div 
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => handleFileChange(e, setProductImage)}
                      className={`aspect-square rounded-[1.5rem] border-4 border-dashed transition-all relative overflow-hidden flex flex-col items-center justify-center cursor-pointer group ${
                        productImage ? 'border-indigo-500 bg-indigo-50/10' : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-indigo-300'
                      }`}
                    >
                      {productImage ? (
                        <>
                          <img src={productImage} className="w-full h-full object-contain p-4" alt="Preview" />
                          <div className="absolute inset-0 bg-indigo-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                             <button onClick={(e) => {e.stopPropagation(); setProductImage(null); setSuggestions([]);}} className="bg-white text-indigo-600 px-4 py-2 rounded-xl font-black text-[10px]">REMPLACER</button>
                          </div>
                        </>
                      ) : (
                        <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-4 text-center">
                          <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">📸</span>
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Uploader le produit</span>
                          <input type="file" className="sr-only" onChange={e => handleFileChange(e, setProductImage)} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                {/* Analysis and Decisions Section */}
                <div className="lg:col-span-3 space-y-10">
                  <div className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-slate-100 min-h-[500px] flex flex-col">
                    <div className="flex items-center justify-between mb-8">
                       <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Stratégie Marketing (Gemini 3)</h3>
                       {isAnalyzing && <span className="text-[10px] font-bold text-indigo-600 animate-pulse flex items-center gap-2">
                         <div className="w-2 h-2 bg-indigo-600 rounded-full animate-ping"></div>
                         DÉFINITION DES 10 VARIATIONS...
                       </span>}
                    </div>

                    {!productImage && (
                      <div className="flex-grow flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-slate-50 rounded-[2rem]">
                         <div className="text-4xl mb-4 opacity-20">📊</div>
                         <p className="text-slate-400 font-bold max-w-xs">Uploadez une photo du produit pour que l'IA puisse générer les 10 angles marketing les plus impactants.</p>
                      </div>
                    )}

                    {suggestions.length > 0 && (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                          {suggestions.map((s, idx) => (
                            <button 
                              key={idx} 
                              onClick={() => setSelectedSuggestionIndex(idx)}
                              className={`p-5 rounded-3xl border-2 transition-all text-left relative group flex flex-col hover:-translate-y-1 ${
                                selectedSuggestionIndex === idx ? 'border-indigo-600 bg-indigo-50 shadow-lg shadow-indigo-100' : 'border-slate-50 hover:border-indigo-200 bg-slate-50/50'
                              }`}
                            >
                              {idx === 0 && <span className="absolute -top-2 -right-2 bg-emerald-500 text-white text-[7px] font-black px-2 py-1 rounded-full uppercase shadow-lg z-10">Top</span>}
                              <h4 className="font-black text-indigo-600 text-xs uppercase mb-2 leading-tight flex-grow">{s.angle}</h4>
                              <p className="text-[10px] text-slate-600 font-medium leading-snug line-clamp-2">{s.description}</p>
                              {selectedSuggestionIndex === idx && (
                                <div className="absolute top-3 right-3 text-indigo-600">
                                   <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                                </div>
                              )}
                            </button>
                          ))}
                        </div>

                        {/* Ad Copy Section */}
                        {selectedSuggestionIndex !== null && !isBatchGenerating && batchResults.length === 0 && (
                          <div className="bg-slate-50 rounded-3xl p-8 my-8 border border-slate-100 animate-in fade-in slide-in-from-top-4 duration-300">
                             <div className="flex items-center gap-3 mb-6">
                                <span className="text-lg">✍️</span>
                                <div className="flex flex-col">
                                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Contenu Publicitaire : {suggestions[selectedSuggestionIndex].angle}</h3>
                                  <p className="text-[10px] text-slate-400 font-bold">Variations de textes prêtes à l'emploi</p>
                                </div>
                             </div>
                             
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                   <div className="flex justify-between items-center"><span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Version Arabe (Darija/Fusha)</span><button onClick={() => copyToClipboard(suggestions[selectedSuggestionIndex].adCopyAr)} className="text-[10px] font-bold text-slate-400 hover:text-indigo-600 transition uppercase tracking-tighter flex items-center gap-1"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>Copier</button></div>
                                   <div className="bg-white p-5 rounded-2xl border border-slate-200 text-right font-medium text-slate-800 leading-relaxed shadow-sm min-h-[120px]" dir="rtl">{suggestions[selectedSuggestionIndex].adCopyAr}</div>
                                </div>
                                <div className="space-y-4">
                                   <div className="flex justify-between items-center"><span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Version Française Premium</span><button onClick={() => copyToClipboard(suggestions[selectedSuggestionIndex].adCopyFr)} className="text-[10px] font-bold text-slate-400 hover:text-indigo-600 transition uppercase tracking-tighter flex items-center gap-1"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>Copier</button></div>
                                   <div className="bg-white p-5 rounded-2xl border border-slate-200 text-left font-medium text-slate-800 leading-relaxed shadow-sm min-h-[120px]">{suggestions[selectedSuggestionIndex].adCopyFr}</div>
                                </div>
                             </div>
                          </div>
                        )}
                        
                        {batchResults.length === 0 && (
                        <div className="mt-auto flex flex-col items-center pt-8 border-t border-slate-50">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Prêt pour la production ?</p>
                          <button 
                            onClick={handleGenerateRequest}
                            disabled={!productImage || isGenerating || isAnalyzing || selectedSuggestionIndex === null || isBatchGenerating}
                            className="bg-indigo-600 text-white px-20 py-8 rounded-[2rem] font-black text-xl shadow-2xl shadow-indigo-300 hover:scale-105 active:scale-95 transition-all disabled:opacity-30 disabled:hover:scale-100 flex items-center gap-5"
                          >
                            {(isGenerating || isBatchGenerating) ? (
                              <>
                                <svg className="animate-spin h-7 w-7 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                RENDU EN COURS...
                              </>
                            ) : (
                              <>
                                <span>GÉNÉRER LE VISUEL CAMPAGNE</span>
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
                              </>
                            )}
                          </button>
                          <p className="text-[9px] text-slate-400 mt-6 font-bold uppercase tracking-tighter italic">Qualité publicitaire 8K • Moteur Gemini 2.5 Image</p>
                        </div>
                        )}
                      </>
                    )}
                  </div>

                  {batchResults.length > 0 && (
                    <div className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-slate-100 animate-in fade-in duration-500">
                        <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-8">Production du Pack Campagne</h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                            {batchResults.map((result, index) => (
                                <div key={index} className="flex flex-col gap-2">
                                    <div className={`aspect-square rounded-2xl border-4 flex items-center justify-center relative overflow-hidden group transition-all
                                        ${result.status === 'done' && result.selected ? 'border-green-500' : 'border-slate-100'}
                                        ${result.status === 'generating' ? 'border-indigo-500 animate-pulse' : ''}
                                        ${result.status === 'error' ? 'border-red-500' : ''}
                                    `}>
                                        {result.status === 'generating' && <svg className="animate-spin h-8 w-8 text-indigo-500" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>}
                                        {result.status === 'error' && <span className="text-red-500 text-3xl">⚠️</span>}
                                        {result.imageUrl && <img src={result.imageUrl} className="w-full h-full object-cover" />}
                                        
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                            {result.status === 'done' && (
                                                <button onClick={() => handleToggleBatchSelection(index)} className={`w-10 h-10 rounded-full flex items-center justify-center transition ${result.selected ? 'bg-green-500 text-white' : 'bg-white/80 text-slate-800'}`}>
                                                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                                                </button>
                                            )}
                                            {(result.status === 'done' || result.status === 'error') && (
                                                <button onClick={() => handleRedoBatchItem(index)} className="w-10 h-10 rounded-full bg-white/80 text-slate-800 flex items-center justify-center"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5M4 4l1.5 1.5A9 9 0 0120.5 15" /></svg></button>
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-[9px] font-bold text-slate-500 text-center truncate">{result.suggestion.angle}</p>
                                </div>
                            ))}
                        </div>

                        {!isBatchGenerating && (
                            <div className="mt-10 flex justify-center items-center gap-4">
                                <button onClick={() => setBatchResults([])} className="px-6 py-4 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 transition">Annuler</button>
                                <button onClick={handleSaveBatchSelection} className="px-8 py-5 bg-green-600 text-white rounded-2xl font-black text-sm hover:bg-green-700 transition shadow-lg shadow-green-200">
                                    Sauvegarder la Sélection ({batchResults.filter(r => r.selected && r.imageUrl).length})
                                </button>
                            </div>
                        )}
                    </div>
                  )}

                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'batch-catalog' && (
            <BatchCatalogView saveToGallery={handleSaveBatchToGallery} />
          )}

          {activeTab === 'variation' && (
            <div className="animate-in fade-in duration-500 space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-1 space-y-8">
                  <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 text-center">Image Originale</h3>
                    <div 
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => handleFileChange(e, setVariationImage)}
                      className={`aspect-square rounded-[2rem] border-4 border-dashed transition-all relative overflow-hidden flex flex-col items-center justify-center cursor-pointer group ${
                        variationImage ? 'border-violet-500 bg-violet-50/10' : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-violet-300'
                      }`}
                    >
                      {variationImage ? (
                        <>
                          <img src={variationImage} className="w-full h-full object-contain p-6" alt="Preview" />
                          <div className="absolute inset-0 bg-violet-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                             <button onClick={(e) => {e.stopPropagation(); setVariationImage(null);}} className="bg-white text-violet-600 px-6 py-3 rounded-2xl font-black text-xs">CHANGER</button>
                          </div>
                        </>
                      ) : (
                        <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer">
                          <span className="text-5xl mb-4 group-hover:scale-110 transition-transform">🔄</span>
                          <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Image à transformer</span>
                          <input type="file" className="sr-only" onChange={e => handleFileChange(e, setVariationImage)} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-2 space-y-8">
                  <div className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-slate-100">
                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-8">Styles de Variation</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
                      {VAR_STYLES.map(style => (
                        <button 
                          key={style.id}
                          onClick={() => setSelectedVarStyle(style.id)}
                          className={`flex flex-col items-center p-3 rounded-2xl border-2 transition-all gap-2 ${
                            selectedVarStyle === style.id ? 'border-violet-600 bg-violet-50' : 'border-slate-100 hover:border-violet-200'
                          }`}
                        >
                          <div className="w-full aspect-square rounded-xl overflow-hidden mb-1">
                             <img src={style.thumb} className="w-full h-full object-cover" />
                          </div>
                          <span className="text-[9px] font-black uppercase text-slate-800 text-center">{style.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-8 space-y-4">
                       <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Instructions Spécifiques (Optionnel)</label>
                       <textarea 
                        placeholder="Ex: Rendre les couleurs plus chaudes, ajouter un effet de reflet sur le sol..."
                        className="w-full p-6 bg-slate-50 border border-slate-100 rounded-3xl text-sm font-medium outline-none focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 transition h-32 resize-none"
                        value={customVarInstruction}
                        onChange={e => setCustomVarInstruction(e.target.value)}
                       />
                    </div>
                    
                    <div className="mt-10 flex justify-center">
                       <button 
                        onClick={handleGenerateVariation}
                        disabled={!variationImage || isGeneratingVariation}
                        className="bg-violet-600 text-white px-12 py-6 rounded-[1.5rem] font-black text-lg shadow-2xl shadow-violet-200 hover:scale-105 active:scale-95 transition-all disabled:opacity-30 disabled:hover:scale-100 flex items-center gap-3"
                      >
                        {isGeneratingVariation ? (
                          <>
                            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            CRÉATION...
                          </>
                        ) : 'GÉNÉRER VARIATION'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ecom' && (
            <div className="bg-white p-12 rounded-[3rem] shadow-sm border border-slate-100 animate-in zoom-in-95 duration-500">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                <div className="space-y-10">
                  <div className="space-y-4">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Photo d'origine</label>
                    <div className="aspect-square bg-slate-50 rounded-[2.5rem] border-4 border-dashed border-slate-200 overflow-hidden relative group">
                      {ecomProductImage ? (
                        <img src={ecomProductImage} className="w-full h-full object-contain p-8 animate-in fade-in" />
                      ) : (
                        <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer">
                           <span className="text-4xl mb-3 opacity-30">📦</span>
                           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Uploader Produit</span>
                           <input type="file" className="sr-only" onChange={e => handleFileChange(e, setEcomProductImage)} />
                        </label>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Nom de la collection</label>
                    <input 
                      type="text" 
                      placeholder="Ex: Sneakers Air Max 2024"
                      className="w-full px-8 py-5 bg-slate-50 border border-slate-100 rounded-3xl text-lg font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                      value={ecomProductName} onChange={e => setEcomProductName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-10">
                   <div className="space-y-4">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Angles à générer</label>
                    <div className="grid grid-cols-2 gap-3">
                      {ECOM_ANGLES.map(angle => (
                        <button 
                          key={angle}
                          onClick={() => setEcomAngles(prev => prev.includes(angle) ? prev.filter(a => a !== angle) : [...prev, angle])}
                          className={`py-4 px-6 rounded-2xl border-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                            ecomAngles.includes(angle) ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-500 hover:border-indigo-200'
                          }`}
                        >
                          {angle}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Couleur Studio</label>
                    <div className="flex gap-4 items-center">
                       {['#FFFFFF', '#F8FAFC', '#1E293B', '#FDE68A'].map(color => (
                         <button key={color} onClick={() => setEcomBgColor(color)} className={`w-12 h-12 rounded-2xl border-2 transition-all ${ecomBgColor === color ? 'border-indigo-600 scale-110 shadow-lg' : 'border-white'}`} style={{backgroundColor: color}} />
                       ))}
                       <input type="color" value={ecomBgColor} onChange={e => setEcomBgColor(e.target.value)} className="w-12 h-12 rounded-2xl cursor-pointer bg-white border-2 border-slate-100 p-1" />
                    </div>
                  </div>

                  <div className="pt-10">
                    {isGeneratingEcomPack ? (
                       <div className="w-full bg-slate-50 p-8 rounded-3xl border border-slate-100">
                          <div className="flex justify-between text-[10px] font-black text-indigo-600 mb-2 uppercase tracking-widest">
                             <span>{ecomProgress.status}</span>
                             <span>{ecomProgress.current}/{ecomProgress.total}</span>
                          </div>
                          <div className="h-2 w-full bg-white rounded-full overflow-hidden">
                             <div className="h-full bg-indigo-600 transition-all duration-500" style={{width: `${(ecomProgress.current/ecomProgress.total)*100}%`}}></div>
                          </div>
                       </div>
                    ) : (
                      <button 
                        onClick={handleGenerateEcomPack}
                        className="w-full py-6 bg-slate-900 text-white rounded-[1.5rem] font-black text-lg shadow-xl shadow-slate-200 hover:bg-black transition-all active:scale-95"
                      >
                        GÉNÉRER LE PACK COMPLET
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gallery' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex justify-between items-center bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                 <p className="text-sm text-slate-500 font-bold px-4">{generatedShoots.length} Créations sauvegardées</p>
                 <button onClick={() => saveShoots([])} className="px-6 py-2.5 bg-red-50 text-red-500 rounded-xl text-xs font-black hover:bg-red-500 hover:text-white transition">VIDER LA GALERIE</button>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {generatedShoots.map(shoot => (
                  <div key={shoot.id} className="group bg-white p-4 rounded-[2.5rem] shadow-sm border border-slate-100 transition-all hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-2 relative overflow-hidden">
                    <div className="aspect-square rounded-3xl overflow-hidden bg-slate-50 mb-4 relative">
                       <img src={shoot.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" loading="lazy" />
                       <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center gap-2">
                          <button onClick={() => downloadImage(shoot.imageUrl, shoot.prompt)} className="p-3 bg-white text-indigo-600 rounded-2xl shadow-xl hover:scale-110 active:scale-90 transition">
                             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                          </button>
                          <button onClick={() => deleteShoot(shoot.id)} className="p-3 bg-red-500 text-white rounded-2xl shadow-xl hover:scale-110 active:scale-90 transition">
                             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                          </button>
                       </div>
                    </div>
                    <div className="px-2">
                       <h4 className="text-xs font-black text-slate-900 truncate uppercase tracking-widest">{shoot.prompt}</h4>
                       <p className="text-[10px] text-slate-400 mt-1 font-bold">{new Date(shoot.timestamp).toLocaleDateString('fr-FR', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})}</p>
                    </div>
                  </div>
                ))}
              </div>

              {generatedShoots.length === 0 && (
                <div className="py-40 text-center flex flex-col items-center">
                  <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6 text-4xl">📸</div>
                  <h3 className="text-xl font-black text-slate-300 uppercase tracking-widest">Galerie Vide</h3>
                  <p className="text-slate-400 text-sm mt-2">Commencez un shooting pour voir vos créations ici.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto animate-in slide-in-from-bottom-8 duration-500">
              <div className="bg-white p-12 rounded-[3rem] shadow-sm border border-slate-100">
                <h3 className="text-2xl font-black text-slate-900 mb-8">Préférences Studio</h3>
                <div className="space-y-10">
                   <div className="flex items-center justify-between py-6 border-b border-slate-50">
                      <div>
                        <div className="font-bold text-slate-900">Stockage de Haute Précision</div>
                        <div className="text-xs text-slate-400 mt-1">Utilise IndexedDB pour conserver les images en résolution 4K.</div>
                      </div>
                      <div className="w-12 h-6 bg-indigo-600 rounded-full relative"><div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div></div>
                   </div>
                   <div className="flex items-center justify-between py-6 border-b border-slate-50">
                      <div>
                        <div className="font-bold text-slate-900">IA Améliorée (Gemini 2.5)</div>
                        <div className="text-xs text-slate-400 mt-1">Utilise le dernier moteur pour la cohérence des produits.</div>
                      </div>
                      <div className="w-12 h-6 bg-indigo-600 rounded-full relative"><div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div></div>
                   </div>
                   <div className="pt-4">
                      <button onClick={() => saveShoots([])} className="w-full py-5 bg-red-50 text-red-600 rounded-2xl font-black text-sm hover:bg-red-600 hover:text-white transition">RÉINITIALISER TOUTE LA MÉMOIRE CACHE</button>
                   </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;