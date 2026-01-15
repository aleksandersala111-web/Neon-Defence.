
import React from 'react';
import { MetaUpgrades } from '../types';
import { INITIAL_META_UPGRADES, META_UPGRADE_CAPS } from '../constants';

interface UpgradesProps {
  metaUpgrades: MetaUpgrades;
  shards: number;
  onUpdateMeta: React.Dispatch<React.SetStateAction<MetaUpgrades>>;
  onUpdateShards: React.Dispatch<React.SetStateAction<number>>;
  onBack: () => void;
}

const UPGRADE_COSTS = {
  baseHealth: 50,
  startingGold: 75,
  damageMultiplier: 100,
  globalRange: 150
};

const Upgrades: React.FC<UpgradesProps> = ({ metaUpgrades, shards, onUpdateMeta, onUpdateShards, onBack }) => {
  const handleUpgrade = (key: keyof MetaUpgrades, increment: number) => {
    const currentVal = metaUpgrades[key] as number;
    const maxVal = (META_UPGRADE_CAPS as any)[key];
    
    if (currentVal >= maxVal) return;

    const cost = UPGRADE_COSTS[key as keyof typeof UPGRADE_COSTS] || 50;
    if (shards >= cost) {
      onUpdateShards(prev => prev - cost);
      onUpdateMeta(prev => ({
        ...prev,
        [key]: Math.min(maxVal, (prev[key] as number) + increment)
      }));
    }
  };

  const handleReset = () => {
    if (confirm("Czy na pewno chcesz zresetować cały postęp? Stracisz wszystkie odłamki i ulepszenia!")) {
      onUpdateMeta(INITIAL_META_UPGRADES);
      onUpdateShards(0);
      localStorage.clear();
      alert("Postęp został zresetowany.");
    }
  };

  const UpgradeItem = ({ label, value, icon, cost, onBuy, color, upgradeKey }: any) => {
    const isMax = value >= (META_UPGRADE_CAPS as any)[upgradeKey];
    
    return (
      <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
            <i className={`fas fa-${icon}`}></i>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">{label}</p>
            <p className="text-lg font-bold text-white">
              {typeof value === 'number' ? value.toFixed(1) : value}
              {isMax && <span className="ml-2 text-[8px] bg-slate-900/50 px-2 py-1 rounded text-cyan-400 font-black">MAX</span>}
            </p>
          </div>
        </div>
        <button 
          onClick={onBuy}
          disabled={shards < cost || isMax}
          className={`px-4 py-2 rounded-xl font-bold flex flex-col items-center transition-all ${isMax ? 'bg-slate-900 text-slate-600' : shards >= cost ? 'bg-cyan-500 text-white active:scale-95 shadow-[0_0_10px_rgba(34,211,238,0.2)]' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
        >
          <span className="text-[10px]">{isMax ? 'COMPLETED' : 'UPGRADE'}</span>
          {!isMax && (
            <div className="flex items-center gap-1">
              <i className="fas fa-gem text-[10px]"></i>
              <span className="text-sm">{cost}</span>
            </div>
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="w-full h-full max-w-sm flex flex-col p-6 text-white overflow-y-auto pb-safe">
      <div className="flex items-center justify-between mb-8">
        <button onClick={onBack} className="w-10 h-10 flex items-center justify-center bg-slate-800 rounded-full border border-slate-700 active:scale-90 transition-all">
          <i className="fas fa-arrow-left"></i>
        </button>
        <div className="flex items-center gap-2 bg-slate-900 px-4 py-2 rounded-full border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
          <i className="fas fa-gem text-cyan-400"></i>
          <span className="font-black text-lg">{shards}</span>
        </div>
      </div>

      <h2 className="text-4xl font-black mb-2 italic tracking-tighter glow-text text-white">EVOLUTION LAB</h2>
      <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] mb-8">Permanent Core Upgrades</p>

      <div className="space-y-4 mb-8">
        <UpgradeItem 
          label="Chassis Integrity" 
          value={metaUpgrades.baseHealth} 
          icon="heart" 
          upgradeKey="baseHealth"
          cost={UPGRADE_COSTS.baseHealth}
          color="bg-red-500/20 text-red-500"
          onBuy={() => handleUpgrade('baseHealth', 10)}
        />
        <UpgradeItem 
          label="Starting Budget" 
          value={metaUpgrades.startingGold} 
          icon="coins" 
          upgradeKey="startingGold"
          cost={UPGRADE_COSTS.startingGold}
          color="bg-yellow-500/20 text-yellow-500"
          onBuy={() => handleUpgrade('startingGold', 100)}
        />
        <UpgradeItem 
          label="Weapon Output" 
          value={metaUpgrades.damageMultiplier} 
          icon="bolt" 
          upgradeKey="damageMultiplier"
          cost={UPGRADE_COSTS.damageMultiplier}
          color="bg-pink-500/20 text-pink-500"
          onBuy={() => handleUpgrade('damageMultiplier', 0.1)}
        />
        <UpgradeItem 
          label="Sensor Range" 
          value={metaUpgrades.globalRange} 
          icon="broadcast-tower" 
          upgradeKey="globalRange"
          cost={UPGRADE_COSTS.globalRange}
          color="bg-cyan-500/20 text-cyan-400"
          onBuy={() => handleUpgrade('globalRange', 15)}
        />
      </div>

      <div className="mt-8 pt-8 border-t border-white/5 space-y-4">
        <p className="text-slate-600 text-[10px] font-black uppercase tracking-widest text-center">Data Management</p>
        <button 
          onClick={handleReset}
          className="w-full py-3 bg-red-950/20 border border-red-500/20 text-red-500 rounded-2xl text-xs font-bold hover:bg-red-500/10 transition-all active:scale-95"
        >
          <i className="fas fa-trash-alt mr-2"></i>
          RESET PROGRESS
        </button>
      </div>

      <div className="mt-12 p-5 bg-blue-900/10 border border-blue-500/20 rounded-3xl text-[10px] text-blue-400/80 italic text-center leading-relaxed">
        "Progress is automatically cached in your neural link (browser storage). Manual backup recommended for major system shifts."
      </div>
    </div>
  );
};

export default Upgrades;
