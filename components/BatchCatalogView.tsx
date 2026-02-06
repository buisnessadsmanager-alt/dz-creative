import React, { useState, useCallback, useRef } from 'react';
import { generateEcomShoot } from '../services/geminiService';
import JSZip from 'jszip';

const ECOM_ANGLES = ["Face", "Profil", "Dos", "3/4", "Dessus", "Détail"];

type ItemStatus = 'pending' | 'generating' | 'done' | 'error';

interface BatchItem {
  id: string;
  file: File;
  originalUrl: string;
  generatedUrl: string | null;
  status: ItemStatus;
  selected: boolean;
}

interface BatchCatalogViewProps {
  saveToGallery: (shoots: { imageUrl: string, prompt: string }[]) => void;
}

const BatchCatalogView: React.FC<BatchCatalogViewProps> = ({ saveToGallery }) => {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [angle, setAngle] = useState('Face');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>) => {
    let files: FileList | null = null;
    if ('dataTransfer' in e) {
      e.preventDefault();
      files = e.dataTransfer.files;
    } else {
      files = e.target.files;
    }

    if (files) {
      const newItems = Array.from(files)
        .filter(file => file.type.startsWith('image/'))
        .map(file => ({
          id: `${file.name}-${Date.now()}`,
          file,
          originalUrl: URL.createObjectURL(file),
          generatedUrl: null,
          status: 'pending' as const,
          selected: true,
        }));
      setItems(prev => [...prev, ...newItems]);
    }
  };

  const handleContainerClick = () => {
    fileInputRef.current?.click();
  };

  const updateItem = (id: string, updates: Partial<BatchItem>) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
  };
  
  const handleGenerate = async () => {
    setIsProcessing(true);
    setError(null);
    const itemsToProcess = items.filter(i => i.status !== 'done');
    setProgress({ current: 0, total: itemsToProcess.length });

    let currentProgress = 0;
    for (const item of itemsToProcess) {
      updateItem(item.id, { status: 'generating' });
      try {
        const reader = new FileReader();
        const fileAsBase64 = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(item.file);
        });
        
        const productName = item.file.name.split('.').slice(0, -1).join('.');
        const generatedUrl = await generateEcomShoot(fileAsBase64, productName, angle, bgColor);
        updateItem(item.id, { status: 'done', generatedUrl });

      } catch (err) {
        console.error(`Failed to generate for ${item.file.name}`, err);
        updateItem(item.id, { status: 'error' });
      }
      currentProgress++;
      setProgress(p => ({ ...p, current: currentProgress }));
    }

    setIsProcessing(false);
  };
  
  const handleDownloadZip = async () => {
    const zip = new JSZip();
    const selectedItems = items.filter(i => i.selected && i.generatedUrl);

    for (const item of selectedItems) {
      const base64Data = item.generatedUrl!.split('base64,')[1];
      const fileName = item.file.name.split('.').slice(0, -1).join('.') + '_catalogue.png';
      zip.file(fileName, base64Data, { base64: true });
    }

    const content = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = `Catalogue_DzCreative_${Date.now()}.zip`;
    link.click();
  };

  const handleSaveToGallery = () => {
    const shootsToSave = items
      .filter(i => i.selected && i.generatedUrl)
      .map(i => ({
        imageUrl: i.generatedUrl!,
        prompt: i.file.name.split('.').slice(0, -1).join('.')
      }));
    if(shootsToSave.length > 0) {
      saveToGallery(shootsToSave);
    } else {
      setError("Aucune image valide n'est sélectionnée pour la galerie.");
    }
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {items.length === 0 ? (
        <div 
          onClick={handleContainerClick}
          onDragOver={e => e.preventDefault()}
          onDrop={handleFilesChange}
          className="w-full h-[60vh] bg-white rounded-[3rem] border-4 border-dashed border-slate-200 flex flex-col items-center justify-center text-center transition hover:border-indigo-400 hover:bg-indigo-50/50 cursor-pointer"
        >
          <div className="text-6xl mb-6">📚</div>
          <h2 className="text-2xl font-black text-slate-700">Importez vos produits</h2>
          <p className="text-slate-500 mt-2">Glissez-déposez plusieurs images ici ou cliquez pour les sélectionner.</p>
          <input ref={fileInputRef} type="file" multiple accept="image/*" className="sr-only" onChange={handleFilesChange} />
        </div>
      ) : (
        <>
          <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-8 items-end">
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Angle de vue unique</label>
              <select value={angle} onChange={e => setAngle(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl font-bold outline-none focus:ring-2 focus:ring-indigo-500/50">
                {ECOM_ANGLES.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Couleur de fond studio</label>
              <div className="flex gap-2 items-center">
                 {['#FFFFFF', '#F8FAFC', '#E2E8F0'].map(color => (
                   <button key={color} onClick={() => setBgColor(color)} className={`w-10 h-10 rounded-xl border-2 transition-all ${bgColor === color ? 'border-indigo-600 scale-110' : 'border-white'}`} style={{backgroundColor: color}} />
                 ))}
                 <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-2 border-slate-100 p-0.5" />
              </div>
            </div>
            <div className="flex gap-3">
                <button 
                  onClick={handleGenerate}
                  disabled={isProcessing}
                  className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition active:scale-95 disabled:opacity-50 disabled:cursor-wait"
                >
                  {isProcessing ? `Génération... (${progress.current}/${progress.total})` : 'Générer le Catalogue'}
                </button>
                <button onClick={() => setItems([])} className="p-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-200 transition">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
            </div>
          </div>

          {isProcessing && (
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 transition-all duration-300" style={{width: `${(progress.current / progress.total) * 100}%`}}></div>
            </div>
          )}
          
          <div className="flex justify-end gap-4">
            <button onClick={handleSaveToGallery} className="px-5 py-3 bg-green-100 text-green-700 rounded-xl text-xs font-bold hover:bg-green-200 transition">Sauvegarder en Galerie</button>
            <button onClick={handleDownloadZip} className="px-5 py-3 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-black transition">Télécharger le Pack (.zip)</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map(item => (
              <div key={item.id} className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <img src={item.originalUrl} className="aspect-square rounded-2xl object-contain bg-slate-50" />
                  <div className={`aspect-square rounded-2xl flex items-center justify-center relative ${item.status === 'done' ? 'bg-slate-50' : 'bg-slate-100'}`}>
                    {item.status === 'generating' && <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>}
                    {item.status === 'error' && <span className="text-red-500 text-2xl" title="Erreur de génération">⚠️</span>}
                    {item.status === 'pending' && <span className="text-slate-400 text-3xl">?</span>}
                    {item.generatedUrl && <img src={item.generatedUrl} className="w-full h-full object-contain" />}
                  </div>
                </div>
                <div className="flex justify-between items-center px-2">
                   <p className="text-xs font-bold text-slate-600 truncate w-4/5" title={item.file.name}>{item.file.name}</p>
                   <button onClick={() => removeItem(item.id)} className="text-slate-400 hover:text-red-500 p-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                   </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default BatchCatalogView;
