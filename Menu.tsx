
import React, { useState } from 'react';

interface MenuProps {
  onStart: () => void;
  onUpgrades: () => void;
  shards: number;
}

const Menu: React.FC<MenuProps> = ({ onStart, onUpgrades, shards }) => {
  const [showInfo, setShowInfo] = useState(false);

  const projectFiles = [
    'index.html (Główny kontener)',
    'index.tsx (Punkt startowy)',
    'App.tsx (Zarządzanie ekranami)',
    'types.ts (Definicje danych)',
    'constants.ts (Ustawienia gry)',
    'utils/math.ts (Obliczenia)',
    'components/Game.tsx (Silnik gry)',
    'components/Menu.tsx (To menu)',
    'components/Upgrades.tsx (Sklep)'
  ];

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-sm p-6 text-white h-full relative">
      <div className="mb-8 text-center animate-fade-in">
        <div className="relative inline-block">
            <h1 className="text-5xl font-black italic tracking-tighter glow-text text-cyan-400 mb-0 leading-none">
              NEON<br/>DEFENSE
            </h1>
            <div className="absolute -right-4 -top-2 bg-pink-600 text-[8px] font-black px-1.5 py-0.5 rounded rotate-12 shadow-lg">MOBILE</div>
        </div>
        <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-4 opacity-80">Evolution Protocol v2.0</p>
      </div>

      <div className="w-full space-y-3">
        <button 
          onClick={onStart}
          className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-2xl font-black text-lg shadow-[0_10px_20px_rgba(6,182,212,0.3)] active:scale-95 transition-all border-b-4 border-blue-800"
        >
          START MISSION
        </button>
        
        <button 
          onClick={onUpgrades}
          className="w-full py-4 bg-slate-800/80 hover:bg-slate-700 rounded-2xl font-bold text-lg border border-slate-600 active:scale-95 transition-all flex items-center justify-center gap-3 backdrop-blur-sm"
        >
          <i className="fas fa-microchip text-pink-500"></i>
          UPGRADES
        </button>

        <button 
          onClick={() => setShowInfo(!showInfo)}
          className="w-full py-2 text-slate-500 font-black text-[10px] uppercase tracking-widest hover:text-slate-300 transition-colors"
        >
          {showInfo ? 'Hide Project Files' : 'System Info & Files'}
        </button>
      </div>

      {showInfo && (
        <div className="mt-4 p-4 bg-slate-900/90 border border-white/5 rounded-2xl w-full animate-in slide-in-from-bottom-4 duration-300">
            <p className="text-[9px] font-black text-cyan-500 mb-2 tracking-widest uppercase text-center">Required Source Files:</p>
            <div className="grid grid-cols-1 gap-1">
                {projectFiles.map(f => (
                    <div key={f} className="text-[8px] font-medium text-slate-400 flex items-center gap-2">
                        <i className="fas fa-file-code text-slate-600"></i> {f}
                    </div>
                ))}
            </div>
            <div className="mt-4 pt-4 border-t border-white/5 text-[8px] text-slate-500 leading-relaxed italic text-center">
                Copy each block from the chat into its respective file in the AI Studio editor to build the full game.
            </div>
        </div>
      )}

      <div className="mt-auto mb-4 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-900/80 px-5 py-2.5 rounded-full border border-slate-700 shadow-inner">
            <i className="fas fa-gem text-cyan-400 animate-pulse"></i>
            <span className="font-black text-xl tracking-tight">{shards}</span>
            <span className="text-slate-500 text-[9px] font-black ml-1">SHARDS</span>
          </div>
          
          <div className="flex gap-4 opacity-30">
              <i className="fab fa-react text-xs"></i>
              <i className="fab fa-js text-xs"></i>
              <i className="fas fa-bolt text-xs"></i>
          </div>
      </div>

      <style>{`
        @keyframes fade-in {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
            animation: fade-in 0.8s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default Menu;
