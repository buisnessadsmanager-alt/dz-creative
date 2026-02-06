
import React from 'react';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (tier: string) => void;
}

const PricingModal: React.FC<PricingModalProps> = ({ isOpen, onClose, onSelect }) => {
  if (!isOpen) return null;

  const plans = [
    { id: 'Starter', name: 'Starter', price: '2.500', credits: 20, features: ['20 Shootings / mois', 'Analyse Marketing standard', 'Filigrane DzCreative'] },
    { id: 'Pro', name: 'Pro Business', price: '7.500', credits: 100, popular: true, features: ['100 Shootings / mois', 'Analyse Marketing avancée', 'Sans filigrane', 'Support prioritaire'] },
    { id: 'Agency', name: 'Agence', price: '15.000', credits: 500, features: ['500 Shootings / mois', 'Multi-utilisateurs', 'Exports HD 4K', 'API Access'] },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-5xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
        <div className="p-8 text-center border-b border-slate-100">
          <h2 className="text-3xl font-extrabold text-slate-900 mb-2">Boostez votre production publicitaire</h2>
          <p className="text-slate-500">Choisissez le plan adapté à la croissance de votre agence en Algérie.</p>
          <button onClick={onClose} className="absolute top-6 right-8 text-slate-400 hover:text-slate-600 font-bold">Fermer</button>
        </div>
        
        <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div key={plan.id} className={`relative p-8 rounded-2xl border ${plan.popular ? 'border-indigo-500 shadow-xl ring-4 ring-indigo-50' : 'border-slate-200'}`}>
              {plan.popular && <div className="absolute top-0 right-8 -translate-y-1/2 bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest">Le plus populaire</div>}
              
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-900 mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-900">{plan.price}</span>
                  <span className="text-slate-500 font-medium text-sm">DZD/mois</span>
                </div>
              </div>

              <ul className="space-y-4 mb-8">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm text-slate-600">
                    <svg className="w-5 h-5 text-emerald-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    {f}
                  </li>
                ))}
              </ul>

              <button 
                onClick={() => onSelect(plan.id)}
                className={`w-full py-4 rounded-xl font-bold transition-all ${plan.popular ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
              >
                S'abonner maintenant
              </button>
            </div>
          ))}
        </div>

        <div className="p-6 bg-slate-50 text-center text-xs text-slate-400">
          Prix HT. Paiement par BaridiMob ou Carte CIB bientôt disponible.
        </div>
      </div>
    </div>
  );
};

export default PricingModal;
