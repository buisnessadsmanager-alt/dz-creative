import React from 'react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const menuItems = [
    { id: 'new', label: 'Shootings Créatifs', icon: '✨' },
    { id: 'ecom', label: 'Catalogue E-com', icon: '📦' },
    { id: 'batch-catalog', label: 'Catalogue de Masse', icon: '📚' },
    { id: 'variation', label: 'Studio Variation', icon: '🔄' },
    { id: 'gallery', label: 'Ma Galerie', icon: '🖼️' },
    { id: 'settings', label: 'Configuration', icon: '⚙️' },
  ];

  return (
    <aside className="w-72 bg-slate-950 text-white h-screen fixed left-0 top-0 flex flex-col z-50 border-r border-slate-800/50">
      <div className="p-8">
        <div className="flex items-center gap-3 mb-12">
          <div className="bg-gradient-to-tr from-indigo-600 to-violet-500 p-2.5 rounded-xl shadow-lg shadow-indigo-500/20">
             <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
             </svg>
          </div>
          <div>
            <span className="text-xl font-black tracking-tight block leading-none">DZCREATIVE</span>
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.2em]">Studio Pro</span>
          </div>
        </div>

        <nav className="space-y-1.5">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
                activeTab === item.id 
                ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-500/10' 
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
            >
              <span className={`text-xl transition-transform group-hover:scale-110 ${activeTab === item.id ? 'opacity-100' : 'opacity-50'}`}>
                {item.icon}
              </span>
              <span className="font-bold text-sm tracking-wide">{item.label}</span>
              {activeTab === item.id && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white shadow-glow"></div>}
            </button>
          ))}
        </nav>
      </div>

      <div className="mt-auto p-8 border-t border-slate-900/50">
        <div className="bg-slate-900/50 rounded-3xl p-5 border border-slate-800/50">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center font-black text-sm shadow-inner ring-1 ring-white/10">
              AD
            </div>
            <div className="overflow-hidden">
              <div className="text-sm font-bold text-slate-100 truncate">Station Agence</div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Workspace Actif</div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;