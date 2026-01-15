
import React, { useState, useEffect } from 'react';
import Game from './components/Game';
import Menu from './components/Menu';
import Upgrades from './components/Upgrades';
import { MetaUpgrades } from './types';
import { INITIAL_META_UPGRADES } from './constants';

const App: React.FC = () => {
  const [screen, setScreen] = useState<'menu' | 'game' | 'upgrades'>('menu');
  const [metaUpgrades, setMetaUpgrades] = useState<MetaUpgrades>(() => {
    const saved = localStorage.getItem('metaUpgrades');
    return saved ? JSON.parse(saved) : INITIAL_META_UPGRADES;
  });
  const [totalShards, setTotalShards] = useState(() => {
    const saved = localStorage.getItem('totalShards');
    return saved ? parseInt(saved, 10) : 0;
  });

  useEffect(() => {
    localStorage.setItem('metaUpgrades', JSON.stringify(metaUpgrades));
  }, [metaUpgrades]);

  useEffect(() => {
    localStorage.setItem('totalShards', totalShards.toString());
  }, [totalShards]);

  const handleGameOver = (shardsEarned: number) => {
    setTotalShards(prev => prev + shardsEarned);
    setScreen('menu');
  };

  return (
    <div className="relative w-full h-screen bg-slate-950 flex flex-col items-center justify-center overflow-hidden">
      {screen === 'menu' && (
        <Menu 
          onStart={() => setScreen('game')} 
          onUpgrades={() => setScreen('upgrades')} 
          shards={totalShards}
        />
      )}
      {screen === 'game' && (
        <Game 
          metaUpgrades={metaUpgrades} 
          onGameOver={handleGameOver} 
          onQuit={() => setScreen('menu')}
        />
      )}
      {screen === 'upgrades' && (
        <Upgrades 
          metaUpgrades={metaUpgrades} 
          shards={totalShards} 
          onUpdateMeta={setMetaUpgrades}
          onUpdateShards={setTotalShards}
          onBack={() => setScreen('menu')}
        />
      )}
    </div>
  );
};

export default App;
