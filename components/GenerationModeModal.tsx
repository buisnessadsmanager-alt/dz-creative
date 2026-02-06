import React from 'react';

interface GenerationModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (mode: 'single' | 'batch') => void;
}

const GenerationModeModal: React.FC<GenerationModeModalProps> = ({ isOpen, onClose, onSelect }) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-[2rem] w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-8 text-center border-b border-slate-100 relative">
          <h2 className="text-2xl font-extrabold text-slate-900">Comment voulez-vous générer ?</h2>
          <p className="text-slate-500 mt-2">Choisissez votre mode de production pour cette campagne.</p>
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2 rounded-full transition">
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Single Generation */}
          <button 
            onClick={() => onSelect('single')}
            className="p-8 rounded-3xl border-2 border-slate-100 text-center hover:border-indigo-500 hover:bg-indigo-50 transition-all hover:-translate-y-1 group"
          >
            <div className="text-5xl mb-4 transition-transform group-hover:scale-110">🎯</div>
            <h3 className="font-bold text-slate-900">Visuel Unique</h3>
            <p className="text-xs text-slate-500 mt-1">Génère uniquement l'angle marketing actuellement sélectionné.</p>
          </button>

          {/* Batch Generation */}
          <button 
            onClick={() => onSelect('batch')}
            className="p-8 rounded-3xl border-2 border-slate-100 text-center hover:border-green-500 hover:bg-green-50 transition-all hover:-translate-y-1 group"
          >
            <div className="text-5xl mb-4 transition-transform group-hover:scale-110">📦</div>
            <h3 className="font-bold text-slate-900">Pack Complet</h3>
            <p className="text-xs text-slate-500 mt-1">Produit les 10 angles marketing pour un maximum de choix.</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default GenerationModeModal;
