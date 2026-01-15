
import { getAngle, getDistance, generateId, moveTowards } from '../utils/math';
import { 
  Shockwave, 
  Coin, 
  Point, 
  UpgradeCard, 
  Rarity, 
  MetaUpgrades, 
  Particle, 
  Projectile, 
  Enemy, 
  UpgradeModule, 
  GameState 
} from '../types';
import { 
  RARITY_DATA, 
  BASE_UPGRADES, 
  CENTER_Y, 
  CENTER_X, 
  CANVAS_HEIGHT, 
  CANVAS_WIDTH 
} from '../constants';
import React, { useRef, useEffect, useState, useCallback } from 'react';

interface GameProps {
  metaUpgrades: MetaUpgrades;
  onGameOver: (shards: number) => void;
  onQuit: () => void;
}

type BossVariant = 'annihilator' | 'phantom' | 'overlord';

type GlitchType = 'HP_OVERLOAD' | 'JUGGER_PANDEMIC' | 'SPEED_GLITCH' | 'GHOST_SWARM' | 'SHIELD_PROTOCOL' | 'REVERSE_REGEN' | 'BOSS_OVERLOAD' | null;

const Game: React.FC<GameProps> = ({ metaUpgrades, onGameOver, onQuit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const droneRotationsRef = useRef<number[]>([]);
  const startTimeRef = useRef(Date.now());
  const lastBossTimeRef = useRef(0);
  const lastGigaWaveTimeRef = useRef(0);
  const gigaWaveCountRef = useRef(0);
  const bossSpawnCountRef = useRef(0);

  // --- Adaptive Performance Monitor Refs ---
  const frameTimesRef = useRef<number[]>([]);
  const stabilityCounterRef = useRef(0);
  const lastOptChangeTimeRef = useRef(0);
  const [optLevel, setOptLevel] = useState(0); 

  const [gameState, setGameState] = useState<GameState>({
    gold: metaUpgrades.startingGold,
    shards: 0,
    health: metaUpgrades.baseHealth,
    maxHealth: metaUpgrades.baseHealth,
    wave: 0,
    isGameOver: false,
    isPaused: false,
    enemies: [],
    projectiles: [],
    particles: [],
    coins: [],
    shockwaves: [],
    weapon: {
      damage: 25, fireRate: 4.5, multiShot: 1, critChance: 0.05, critMultiplier: 3, 
      projectileSize: 4, knockback: 0.8, regen: 0, goldBonus: 1, level: 1, penetration: 0,
      hasLaser: false, laserLevel: 1, laserWidth: 4, laserBeams: 1,
      hasEMP: false, empLevel: 1, empRadius: 180, empFrequency: 1.0, plasmaOrbs: 0, plasmaDamage: 1.0, plasmaSlowIntensity: 0,
      hasDrones: false, droneCount: 0, droneDamage: 15, droneFireRate: 1.5,
      priorityModule: null, priorityCounter: 0
    }
  });

  const [aimAngle, setAimAngle] = useState(0);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [choices, setChoices] = useState<UpgradeCard[]>([]);
  const [shake, setShake] = useState(0);
  const [nukeEffect, setNukeEffect] = useState(0);
  const [lastFire, setLastFire] = useState(0);
  const [lastEMP, setLastEMP] = useState(0);
  const [lastDroneFire, setLastDroneFire] = useState(0);
  const [luckMessage, setLuckMessage] = useState<{text: string, color: string} | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [frenzyTimer, setFrenzyTimer] = useState(0);
  const [isPreparing, setIsPreparing] = useState(true);
  
  const [warning, setWarning] = useState<{text: string, color: string, sub: string} | null>(null);
  const [dragStart, setDragStart] = useState<Point | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [activeGlitch, setActiveGlitch] = useState<GlitchType>(null);
  const nextGlitchTriggerRef = useRef(360000); 
  const lastGlitchIndexRef = useRef(-1);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const nextLevelCost = 150 * Math.pow(1.35, gameState.weapon.level - 1);
  const progressPercent = Math.min(100, (gameState.gold / nextLevelCost) * 100);

  const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (stateRef.current.isPaused || stateRef.current.isGameOver) return;
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * (CANVAS_WIDTH / rect.width);
    const y = (clientY - rect.top) * (CANVAS_HEIGHT / rect.height);
    if (y > CANVAS_HEIGHT * 0.4) {
      setDragStart({ x, y });
      setIsDragging(true);
    }
  };

  const handlePointerMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || !dragStart || stateRef.current.isPaused || stateRef.current.isGameOver) return;
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * (CANVAS_WIDTH / rect.width);
    const y = (clientY - rect.top) * (CANVAS_HEIGHT / rect.height);
    const dx = x - dragStart.x;
    const dy = y - dragStart.y;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      setAimAngle(Math.atan2(dy, dx));
    }
  }, [isDragging, dragStart]);

  const handlePointerUp = () => {
    setIsDragging(false);
    setDragStart(null);
  };

  const createParticles = (x: number, y: number, color: string, count: number) => {
    if (optLevel >= 2 || stateRef.current.enemies.length > 40) return;
    const finalCount = optLevel === 1 ? Math.floor(count * 0.4) : count;

    const newParticles: Particle[] = [];
    for (let i = 0; i < finalCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3 + 1;
      newParticles.push({ id: generateId(), x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1.0, color, size: Math.random() * 2 + 1 });
    }
    setGameState(prev => ({ ...prev, particles: [...prev.particles.slice(-40), ...newParticles] }));
  };

  const triggerWarning = (text: string, sub: string, color: string = 'text-red-500') => {
    setWarning({ text, sub, color });
    setTimeout(() => setWarning(null), 4000);
  };

  const getLightVersion = (hex: string) => {
    if (hex === '#1e293b') return '#ffb3b3'; 
    switch(hex) {
      case '#22d3ee': return '#ccfaff';
      case '#9333ea': return '#f5d0ff';
      case '#d946ef': return '#ffdbff';
      case '#4f46e5': return '#dbeafe';
      case '#60a5fa': return '#dcfce7';
      case '#2563eb': return '#bfdbfe';
      case '#c084fc': return '#f3e8ff';
      default: return '#ffffff';
    }
  }

  const spawnEnemy = useCallback((wave: number, forcedType?: Enemy['type']) => {
    const elapsedMinutes = (Date.now() - startTimeRef.current) / 60000;
    const waveFactor = 1 + (wave * 0.25);
    const hpGrowthFactor = elapsedMinutes > 5 ? Math.pow(elapsedMinutes - 4, 3) * 0.8 : 1;
    const timeFactor = (1 + Math.pow(elapsedMinutes, 1.4) * 0.15) * hpGrowthFactor;
    
    const difficultyFactor = waveFactor * timeFactor;
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(CANVAS_WIDTH, CANVAS_HEIGHT) * 0.95;
    
    let type: Enemy['type'] = 'small';
    if (forcedType) {
        type = forcedType;
    } else if (activeGlitch === 'JUGGER_PANDEMIC') {
        type = 'juggernaut';
    } else if (activeGlitch === 'BOSS_OVERLOAD') {
        type = Math.random() > 0.4 ? 'boss' : 'juggernaut';
    } else {
        const pool: {t: Enemy['type'], w: number}[] = [{ t: 'small', w: 100 }, { t: 'tank', w: 15 + elapsedMinutes * 5 }];
        if (elapsedMinutes > 5) pool.push({ t: 'juggernaut', w: (elapsedMinutes - 5) * 10 });
        if (elapsedMinutes > 4) {
            pool.push({ t: 'speeder', w: 30 });
            pool.push({ t: 'shielded', w: 25 });
            pool.push({ t: 'teleporter', w: 15 });
        }
        const totalWeight = pool.reduce((s, x) => s + x.w, 0);
        let roll = Math.random() * totalWeight;
        for (const item of pool) {
            roll -= item.w;
            if (roll <= 0) { type = item.t; break; }
        }
    }

    const isBoss = type === 'boss';
    let radius = 15;
    let baseHp = 60;
    let speed = 1.45;
    let reward = 30;
    let color = '#22d3ee';
    let shield = 0;
    let bossVariant: BossVariant | undefined = undefined;

    let finalDifficulty = difficultyFactor;

    if (isBoss) {
      bossSpawnCountRef.current++;
      radius = 65; 
      baseHp = 4000; 
      speed = 0.3; 
      reward = 1200; 
      color = '#1e293b';
      
      const bossSpawnMultiplier = Math.pow(1.8, bossSpawnCountRef.current - 1);
      finalDifficulty *= bossSpawnMultiplier;

      const variants: BossVariant[] = ['annihilator', 'phantom', 'overlord'];
      bossVariant = variants[Math.floor(Math.random() * variants.length)];
      if (bossVariant === 'phantom') speed = 0.7;
      if (bossVariant === 'overlord') speed = 0.25;
    } else {
      switch(type) {
          case 'juggernaut': radius = 45; baseHp = 1200; speed = 0.6; reward = 400; color = '#4f46e5'; break;
          case 'tank': radius = 30; baseHp = 250; speed = 0.9; reward = 120; color = '#9333ea'; break;
          case 'speeder': radius = 12; baseHp = 40; speed = 2.8; reward = 45; color = '#60a5fa'; break;
          case 'shielded': radius = 20; baseHp = 100; speed = 1.1; reward = 75; color = '#2563eb'; shield = 150; break;
          case 'teleporter': radius = 18; baseHp = 80; speed = 1.2; reward = 95; color = '#c084fc'; break;
      }
    }

    if (activeGlitch === 'HP_OVERLOAD') finalDifficulty *= 3;
    if (activeGlitch === 'SPEED_GLITCH') speed *= 2.0;
    if (activeGlitch === 'SHIELD_PROTOCOL') shield = (shield || 0) + 200;

    const hp = baseHp * finalDifficulty;
    const newEnemy: Enemy & { bossType?: BossVariant, specialTimer?: number } = {
      id: generateId(), x: CENTER_X + Math.cos(angle) * dist, y: CENTER_Y + Math.sin(angle) * dist,
      type, isBoss, radius, hp, maxHp: hp, speed: speed * (1 + wave * 0.04), reward, color, flash: 0, kx: 0, ky: 0,
      shield, blinkTimer: (type === 'teleporter' || bossVariant === 'phantom' || activeGlitch === 'GHOST_SWARM') ? 120 : 0,
      bossType: bossVariant,
      specialTimer: 0,
      slowTimer: 0,
      slowIntensity: 0
    };
    setGameState(prev => ({ ...prev, enemies: [...prev.enemies, newEnemy] }));
  }, [activeGlitch]);

  const triggerSpin = () => {
    if (isSpinning || gameState.gold < 100) return;
    setIsSpinning(true);
    setGameState(prev => ({ ...prev, gold: prev.gold - 100 }));
    setShake(5);
    setTimeout(() => {
      const roll = Math.random();
      if (roll > 0.96) {
        setLuckMessage({ text: "DOUBLE OR NOTHING!", color: "text-white" });
        setGameState(prev => ({ ...prev, gold: Math.random() > 0.5 ? prev.gold * 2 : 0 }));
        setShake(40);
      } else if (roll > 0.88) {
        setLuckMessage({ text: "HEALTH FOR SHARDS", color: "text-red-500" });
        setGameState(prev => ({ ...prev, health: Math.max(1, prev.health - 25), shards: prev.shards + 75 }));
        setShake(25);
      } else if (roll > 0.75) {
        setLuckMessage({ text: "QUANTUM NUKE", color: "text-red-500" });
        setNukeEffect(1.0);
        setGameState(prev => ({ ...prev, enemies: [], gold: prev.gold + (prev.enemies.length * 20) }));
        setShake(50);
      } else if (roll > 0.55) {
        setLuckMessage({ text: "HYPER FRENZY", color: "text-cyan-400" });
        setFrenzyTimer(8000);
      } else if (roll > 0.35) {
        setLuckMessage({ text: "CORE REPAIR", color: "text-green-400" });
        setGameState(prev => ({ ...prev, health: Math.min(prev.health + 50, prev.maxHealth) }));
      } else {
        setLuckMessage({ text: "BAD LUCK", color: "text-slate-500" });
      }
      setIsSpinning(false);
      setTimeout(() => setLuckMessage(null), 2000);
    }, 600);
  };

  useEffect(() => {
    if (gameState.isGameOver || gameState.isPaused) return;
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = now - startTimeRef.current;
      if (elapsed < 5000) { if (!isPreparing) setIsPreparing(true); return; }
      if (isPreparing) setIsPreparing(false);
      
      const elapsedMinutes = elapsed / 60000;

      if (elapsed >= nextGlitchTriggerRef.current && !activeGlitch) {
        nextGlitchTriggerRef.current = elapsed + 9999999; 

        const possibleGlitches: GlitchType[] = ['HP_OVERLOAD', 'JUGGER_PANDEMIC', 'SPEED_GLITCH', 'GHOST_SWARM', 'SHIELD_PROTOCOL', 'REVERSE_REGEN'];
        if (elapsedMinutes >= 8) possibleGlitches.push('BOSS_OVERLOAD');
        
        lastGlitchIndexRef.current = (lastGlitchIndexRef.current + 1) % possibleGlitches.length;
        const chosen = possibleGlitches[lastGlitchIndexRef.current];
        
        triggerWarning("SYSTEM BREACH", `GLITCH DETECTED: ${chosen?.replace('_', ' ')}`, "text-lime-400 font-black shadow-lg");
        setShake(25);
        setActiveGlitch(chosen);
        
        const duration = Math.random() * 10000 + 20000; 
        window.setTimeout(() => {
          setActiveGlitch(null);
          const restPeriod = Math.random() * 30000 + 30000;
          nextGlitchTriggerRef.current = (Date.now() - startTimeRef.current) + restPeriod;
        }, duration);
      }

      if (elapsedMinutes >= 2 && elapsed - lastBossTimeRef.current >= 120000) {
          lastBossTimeRef.current = elapsed;
          triggerWarning(`BOSS #${bossSpawnCountRef.current + 1}`, "Catastrophic anomaly detected", "text-red-700");
          spawnEnemy(stateRef.current.wave, 'boss');
      }
      if (elapsedMinutes >= 3 && elapsed - lastGigaWaveTimeRef.current >= 180000) {
          lastGigaWaveTimeRef.current = elapsed;
          gigaWaveCountRef.current++;
          triggerWarning("GIGA WAVE", "Swarm concentration rising", "text-purple-600");
          const spawnCount = 10 + gigaWaveCountRef.current * 10;
          for(let i = 0; i < spawnCount; i++) { setTimeout(() => spawnEnemy(stateRef.current.wave), i * 100); }
      }
      
      const baseMax = 6 + (stateRef.current.wave * 2.5);
      const densityCap = Math.min(80, baseMax + Math.floor(elapsedMinutes * 3));
      
      if (stateRef.current.enemies.length < densityCap) spawnEnemy(stateRef.current.wave);
    }, Math.max(50, 1100 - (stateRef.current.weapon.level * 25) - (stateRef.current.wave * 35)));
    
    return () => clearInterval(interval);
  }, [gameState.isGameOver, gameState.isPaused, gameState.wave, spawnEnemy, isPreparing, activeGlitch]);

  useEffect(() => {
    let animationFrameId: number;
    let regenAccumulator = 0;
    let lastPerfTime = performance.now();

    const update = () => {
      if (stateRef.current.isGameOver || stateRef.current.isPaused) return;
      const newState = { ...stateRef.current };
      const now = Date.now();
      const perfNow = performance.now();
      const frameTime = perfNow - lastPerfTime;
      lastPerfTime = perfNow;

      // --- ULTRA STABLE Adaptive Performance Engine (Sticky Engine) ---
      frameTimesRef.current.push(frameTime);
      if (frameTimesRef.current.length > 60) {
          const avg = frameTimesRef.current.reduce((a, b) => a + b) / frameTimesRef.current.length;
          const timeSinceChange = now - lastOptChangeTimeRef.current;
          
          if (avg > 25) { // Lag detected (< 40 FPS)
              setOptLevel(prev => {
                if (prev < 3) {
                  lastOptChangeTimeRef.current = now;
                  stabilityCounterRef.current = 0;
                  return prev + 1;
                }
                return prev;
              });
              frameTimesRef.current = [];
          } else if (avg < 16.8) { // Smooth (> 60 FPS)
              stabilityCounterRef.current++;
              const upgradeCoolDown = 30000; 
              if (timeSinceChange > upgradeCoolDown && stabilityCounterRef.current > 900 && optLevel > 0) {
                  setOptLevel(prev => {
                    lastOptChangeTimeRef.current = now;
                    stabilityCounterRef.current = 0;
                    return prev - 1;
                  });
              }
          } else {
              stabilityCounterRef.current = 0;
          }
          if (frameTimesRef.current.length > 120) frameTimesRef.current.shift();
      }

      const elapsedMinutes = (now - startTimeRef.current) / 60000;
      if (shake > 0) setShake(s => Math.max(0, s - 0.8));
      if (frenzyTimer > 0) setFrenzyTimer(t => Math.max(0, t - 16));
      if (nukeEffect > 0) setNukeEffect(e => Math.max(0, e - 0.08));
      
      if (newState.weapon.regen !== 0 && newState.health > 0) {
          const effectiveRegen = activeGlitch === 'REVERSE_REGEN' ? -Math.max(1, newState.weapon.regen) : newState.weapon.regen;
          regenAccumulator += effectiveRegen / 60;
          if (Math.abs(regenAccumulator) >= 1) {
              const change = Math.floor(regenAccumulator);
              newState.health = Math.min(newState.maxHealth, Math.max(0, newState.health + change));
              regenAccumulator -= change;
              if (newState.health <= 0 && activeGlitch === 'REVERSE_REGEN') newState.health = 1;
          }
      }

      const fireInterval = (1000 / newState.weapon.fireRate) / (frenzyTimer > 0 ? 4 : 1);
      if (now - lastFire > fireInterval) {
        setLastFire(now);
        const damage = newState.weapon.damage * metaUpgrades.damageMultiplier;
        const numProjectiles = newState.weapon.multiShot;
        for (let i = 0; i < numProjectiles; i++) {
          const spread = (i - (numProjectiles - 1) / 2) * 0.12;
          const angle = aimAngle + spread;
          newState.projectiles.push({ 
              id: generateId(), x: CENTER_X, y: CENTER_Y, vx: Math.cos(angle) * 20, vy: Math.sin(angle) * 20, 
              damage, isCrit: Math.random() < newState.weapon.critChance, color: frenzyTimer > 0 ? '#ff00ff' : '#00f2ff', 
              radius: newState.weapon.projectileSize, penetration: newState.weapon.penetration, hitEnemyIds: new Set()
          });
        }
      }

      if (newState.weapon.hasDrones && newState.weapon.droneCount > 0) {
        const droneInterval = (1000 / newState.weapon.droneFireRate);
        if (now - lastDroneFire > droneInterval) {
          setLastDroneFire(now);
          for (let i = 0; i < newState.weapon.droneCount; i++) {
            const droneAngle = (now / 1500) + (i * (Math.PI * 2 / newState.weapon.droneCount));
            const dx = CENTER_X + Math.cos(droneAngle) * 120;
            const dy = CENTER_Y + Math.sin(droneAngle) * 120;
            let nearestEnemy: Enemy | null = null; let minDist = 1000;
            newState.enemies.forEach(e => {
              const d = getDistance({ x: dx, y: dy }, e);
              if (d < minDist) { minDist = d; nearestEnemy = e; }
            });
            if (nearestEnemy) {
              const angleToEnemy = getAngle({ x: dx, y: dy }, nearestEnemy);
              newState.projectiles.push({
                id: generateId(), x: dx, y: dy, vx: Math.cos(angleToEnemy) * 15, vy: Math.sin(angleToEnemy) * 15,
                damage: newState.weapon.droneDamage, isCrit: false, color: '#bc13fe', radius: 3, penetration: 0, hitEnemyIds: new Set()
              });
            }
          }
        }
      }

      if (newState.weapon.hasEMP && now - lastEMP > (4000 / newState.weapon.empFrequency)) {
        setLastEMP(now); setShake(8);
        newState.enemies.forEach(e => {
          if (getDistance(e, { x: CENTER_X, y: CENTER_Y }) < newState.weapon.empRadius) {
            let dmg = newState.weapon.damage * newState.weapon.empLevel * 2;
            if (e.shield && e.shield > 0) { const sDmg = Math.min(e.shield, dmg); e.shield -= sDmg; dmg -= sDmg; }
            e.hp -= dmg; e.flash = 12;
            const kbResistance = e.isBoss ? 1.0 : (e.type === 'juggernaut' ? 0.9 : Math.min(0.9, elapsedMinutes * 0.05));
            const finalKb = newState.weapon.knockback * 8 * (1 - kbResistance);
            const angle = getAngle({ x: CENTER_X, y: CENTER_Y }, e);
            e.kx += Math.cos(angle) * finalKb; e.ky += Math.sin(angle) * finalKb;
            createParticles(e.x, e.y, '#a855f7', 6);
          }
        });
      }

      const laserBeams = [];
      if (newState.weapon.hasLaser) {
          for (let i = 0; i < newState.weapon.laserBeams; i++) {
              const bAngle = aimAngle + (i - (newState.weapon.laserBeams - 1) / 2) * 0.25;
              laserBeams.push({ cosA: Math.cos(bAngle), sinA: Math.sin(bAngle) });
          }
      }

      newState.enemies = newState.enemies.map(enemy => {
        let { x, y, kx, ky, speed, type } = enemy;
        const eAny = enemy as any;

        // BOSS LOGIC
        if (enemy.isBoss && eAny.bossType) {
          eAny.specialTimer++;
          if (eAny.bossType === 'annihilator' && eAny.specialTimer > 240) {
            eAny.specialTimer = 0;
            newState.shockwaves.push({ x, y, radius: 20, maxRadius: 300, color: '#ef4444', life: 1.0 });
            if (getDistance(enemy, {x: CENTER_X, y: CENTER_Y}) < 300) setShake(20);
          }
          if (eAny.bossType === 'phantom') {
            enemy.blinkTimer!--;
            if (enemy.blinkTimer! <= 0) {
              const ang = getAngle(enemy, { x: CENTER_X, y: CENTER_Y });
              x += Math.cos(ang) * 100; y += Math.sin(ang) * 100;
              enemy.blinkTimer = 180; createParticles(x, y, '#ef4444', 15);
            }
          }
          if (eAny.bossType === 'overlord' && eAny.specialTimer > 360) {
            eAny.specialTimer = 0;
            const spawnAngle = Math.random() * Math.PI * 2;
            const minion = {
              id: generateId(), x: x + Math.cos(spawnAngle) * 80, y: y + Math.sin(spawnAngle) * 80,
              type: 'shielded', isBoss: false, radius: 20, hp: 400 * (1 + newState.wave * 0.5), 
              maxHp: 400 * (1 + newState.wave * 0.5), speed: 1.2, reward: 80, color: '#2563eb', 
              flash: 10, kx: 0, ky: 0, shield: 200, slowTimer: 0, slowIntensity: 0
            };
            newState.enemies.push(minion as any);
            createParticles(x, y, '#ef4444', 10);
          }
        }
        
        // SPECIAL MOVEMENTS
        if ((type === 'teleporter' || activeGlitch === 'GHOST_SWARM') && enemy.blinkTimer !== undefined && !enemy.isBoss) {
            enemy.blinkTimer--;
            if (enemy.blinkTimer <= 0) {
                const ang = getAngle(enemy, { x: CENTER_X, y: CENTER_Y });
                x += Math.cos(ang) * 60; y += Math.sin(ang) * 60;
                enemy.blinkTimer = activeGlitch === 'GHOST_SWARM' ? 140 : 180; 
                createParticles(x, y, '#fff', 10);
            }
        }

        let currentSpeed = speed;
        if (enemy.slowTimer && enemy.slowTimer > 0) { 
          enemy.slowTimer--; 
          currentSpeed *= (1 - (enemy.slowIntensity || 0)); 
        }

        const distToCenter = getDistance({ x, y }, { x: CENTER_X, y: CENTER_Y });
        if (enemy.isBoss && distToCenter < 45) { newState.health -= 0.6; currentSpeed = 0; setShake(2); }

        // LASER DAMAGE
        if (laserBeams.length > 0) {
            const dx = x - CENTER_X;
            const dy = y - CENTER_Y;
            for (const beam of laserBeams) {
                if (dx * beam.cosA + dy * beam.sinA > 0) {
                    const distToLine = Math.abs(dx * (-beam.sinA) + dy * beam.cosA);
                    const threshold = (newState.weapon.laserWidth / 2) + (enemy.radius * 0.85);
                    if (distToLine < threshold) {
                        let lDmg = newState.weapon.damage * 0.25 * newState.weapon.laserLevel;
                        if (enemy.shield && enemy.shield > 0) { 
                            const abs = Math.min(enemy.shield, lDmg); 
                            enemy.shield -= abs; 
                            lDmg -= abs; 
                        }
                        enemy.hp -= lDmg;
                        enemy.flash = 4;
                    }
                }
            }
        }

        // PLASMA ORBS DAMAGE & SLOW
        if (newState.weapon.plasmaOrbs > 0) {
            for (let i = 0; i < newState.weapon.plasmaOrbs; i++) {
                const orbA = (now / 1000) + (i * (Math.PI * 2 / newState.weapon.plasmaOrbs));
                const ox = CENTER_X + Math.cos(orbA) * 85; 
                const oy = CENTER_Y + Math.sin(orbA) * 85;
                if (getDistance({ x, y }, { x: ox, y: oy }) < enemy.radius + 15) {
                    let pDmg = newState.weapon.damage * 0.15 * newState.weapon.plasmaDamage;
                    if (enemy.shield && enemy.shield > 0) {
                        const abs = Math.min(enemy.shield, pDmg);
                        enemy.shield -= abs;
                        pDmg -= abs;
                    }
                    enemy.hp -= pDmg;
                    enemy.flash = 4;
                    if (newState.weapon.plasmaSlowIntensity > 0) {
                      enemy.slowTimer = 45;
                      enemy.slowIntensity = Math.max(enemy.slowIntensity || 0, newState.weapon.plasmaSlowIntensity);
                    }
                }
            }
        }

        const move = moveTowards({ x, y }, { x: CENTER_X, y: CENTER_Y }, currentSpeed);
        return { ...enemy, x: move.x + kx, y: move.y + ky, kx: kx * 0.75, ky: ky * 0.75, flash: Math.max(0, enemy.flash - 1) };
      });

      const collectedCoins = new Set<string>();
      newState.coins = newState.coins.map(coin => {
        if (!coin.isFlying && now - coin.createdAt > 1000) return { ...coin, isFlying: true };
        if (coin.isFlying) {
          const move = moveTowards(coin, { x: CENTER_X, y: CENTER_Y }, 15);
          if (getDistance(move, { x: CENTER_X, y: CENTER_Y }) < 15) { collectedCoins.add(coin.id); newState.gold += coin.value; setShake(2); }
          return { ...coin, ...move };
        }
        return coin;
      }).filter(c => !collectedCoins.has(c.id));

      newState.shockwaves = newState.shockwaves.map(s => ({ ...s, radius: s.radius + 5, life: s.life - 0.03 })).filter(s => s.life > 0);
      newState.particles = newState.particles.map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, life: p.life - 0.04 })).filter(p => p.life > 0);
      newState.projectiles = newState.projectiles.map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy }));
      
      const hitProjectiles = new Set<string>();
      newState.projectiles.forEach(p => {
        newState.enemies.forEach(e => {
          if (!p.hitEnemyIds.has(e.id) && getDistance(p, e) < e.radius + 15) {
            p.hitEnemyIds.add(e.id);
            let finalDamage = p.isCrit ? p.damage * newState.weapon.critMultiplier : p.damage;
            if (e.shield && e.shield > 0) { const absorbed = Math.min(e.shield, finalDamage); e.shield -= absorbed; finalDamage -= absorbed; createParticles(e.x, e.y, '#38bdf8', 5); }
            e.hp -= finalDamage; e.flash = 10;
            const kbResistance = e.isBoss ? 1.0 : (e.type === 'juggernaut' ? 0.9 : Math.min(0.9, elapsedMinutes * 0.05));
            const kbForce = newState.weapon.knockback * (p.isCrit ? 2.2 : 1.1) * (1 - kbResistance);
            const angle = getAngle({ x: CENTER_X, y: CENTER_Y }, e);
            e.kx += Math.cos(angle) * kbForce; e.ky += Math.sin(angle) * kbForce;
            createParticles(e.x, e.y, p.color, 3);
            if (p.isCrit) setShake(3);
            if (p.penetration > 0) p.penetration--; else hitProjectiles.add(p.id);
          }
        });
        if (p.x < -100 || p.x > CANVAS_WIDTH + 100 || p.y < -100 || p.y > CANVAS_HEIGHT + 100) hitProjectiles.add(p.id);
      });
      newState.projectiles = newState.projectiles.filter(p => !hitProjectiles.has(p.id));

      const collided = newState.enemies.filter(e => !e.isBoss && getDistance(e, { x: CENTER_X, y: CENTER_Y }) < 35);
      if (collided.length > 0) {
        newState.health -= collided.reduce((sum, e) => sum + (e.type === 'juggernaut' ? 30 : 10), 0);
        newState.enemies = newState.enemies.filter(e => e.isBoss || getDistance(e, { x: CENTER_X, y: CENTER_Y }) >= 35);
        setShake(15);
      }
      if (newState.health <= 0) { newState.health = 0; newState.isGameOver = true; onGameOver(newState.shards); }

      const dead = newState.enemies.filter(e => e.hp <= 0);
      if (dead.length > 0) {
        dead.forEach(e => {
          const baseValue = e.reward || 30;
          newState.coins.push({ id: generateId(), x: e.x, y: e.y, createdAt: now, isFlying: false, value: baseValue * metaUpgrades.goldMultiplier * newState.weapon.goldBonus });
          if (optLevel < 2 && newState.enemies.length < 40) {
            newState.shockwaves.push({ x: e.x, y: e.y, radius: e.radius, maxRadius: e.radius * 2.5, color: e.color, life: 1.0 });
            createParticles(e.x, e.y, e.isBoss ? '#ef4444' : e.color, e.isBoss ? 80 : 15);
          }
          newState.shards += e.isBoss ? 150 : (e.type === 'juggernaut' ? 15 : 1);
          const nextLevelThreshold = 150 * Math.pow(1.35, newState.weapon.level - 1);
          if (newState.gold >= nextLevelThreshold) { newState.isPaused = true; generateChoices(); setShowLevelUp(true); }
        });
        newState.enemies = newState.enemies.filter(e => e.hp > 0);
      }
      
      const currentWave = Math.floor((now - startTimeRef.current - 5000) / 20000);
      if (currentWave > newState.wave) newState.wave = currentWave;
      
      setGameState(newState);
      animationFrameId = requestAnimationFrame(update);
    };
    animationFrameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationFrameId);
  }, [aimAngle, lastFire, lastEMP, lastDroneFire, metaUpgrades, onGameOver, shake, frenzyTimer, nukeEffect, activeGlitch, optLevel]);

  const generateChoices = () => {
    const w = stateRef.current.weapon;
    let pool: UpgradeModule[] = [UpgradeModule.DAMAGE, UpgradeModule.FIRE_RATE, UpgradeModule.MULTI_SHOT, UpgradeModule.CRIT_CHANCE, UpgradeModule.CRIT_DAMAGE, UpgradeModule.KNOCKBACK, UpgradeModule.PLASMA_ORB, UpgradeModule.PROJECTILE_SIZE, UpgradeModule.REGEN, UpgradeModule.GOLD_VALUE, UpgradeModule.PENETRATION];
    if (w.hasLaser) pool.push(UpgradeModule.LASER_DAMAGE, UpgradeModule.LASER_WIDTH, UpgradeModule.LASER_COUNT); else pool.push(UpgradeModule.LASER_UNLOCK);
    if (w.hasEMP) pool.push(UpgradeModule.EMP_RADIUS, UpgradeModule.EMP_POWER, UpgradeModule.EMP_FREQUENCY); else pool.push(UpgradeModule.EMP_UNLOCK);
    if (w.hasDrones) pool.push(UpgradeModule.DRONE_COUNT, UpgradeModule.DRONE_DAMAGE, UpgradeModule.DRONE_RATE); else pool.push(UpgradeModule.DRONE_UNLOCK);
    if (w.plasmaOrbs > 0) pool.push(UpgradeModule.PLASMA_DAMAGE, UpgradeModule.PLASMA_SLOW);

    const newChoices: UpgradeCard[] = [];
    const usedTypes = new Set<UpgradeModule>();
    if (w.priorityCounter > 0 && w.priorityModule) {
        let subPool: UpgradeModule[] = [];
        if (w.priorityModule === 'LASER') subPool = [UpgradeModule.LASER_DAMAGE, UpgradeModule.LASER_WIDTH, UpgradeModule.LASER_COUNT];
        if (w.priorityModule === 'EMP') subPool = [UpgradeModule.EMP_RADIUS, UpgradeModule.EMP_POWER, UpgradeModule.EMP_FREQUENCY];
        if (w.priorityModule === 'DRONE') subPool = [UpgradeModule.DRONE_COUNT, UpgradeModule.DRONE_DAMAGE, UpgradeModule.DRONE_RATE];
        if (w.priorityModule === 'PLASMA') subPool = [UpgradeModule.PLASMA_ORB, UpgradeModule.PLASMA_DAMAGE, UpgradeModule.PLASMA_SLOW];
        if (subPool.length > 0) {
            const chosenType = subPool[Math.floor(Math.random() * subPool.length)];
            const base = BASE_UPGRADES[chosenType];
            const roll = Math.random() * 100;
            let rarity = Rarity.COMMON; let currentTotal = 0;
            for (const [r, data] of Object.entries(RARITY_DATA)) { currentTotal += data.weight; if (roll <= currentTotal) { rarity = r as Rarity; break; } }
            const rData = RARITY_DATA[rarity];
            newChoices.push({ type: chosenType, name: base.name, icon: base.icon, description: getDynamicDescription(chosenType, rData.multiplier, rarity), color: rData.color, rarity, multiplier: rData.multiplier });
            usedTypes.add(chosenType);
        }
    }
    function getDynamicDescription(type: UpgradeModule, multiplier: number, rarity?: Rarity) {
      const base = BASE_UPGRADES[type]; let val = ''; const m = multiplier;
      switch (type) {
        case UpgradeModule.DAMAGE: val = `+${(30 * m).toFixed(0)}%`; break;
        case UpgradeModule.FIRE_RATE: val = `+${(18 * m).toFixed(0)}%`; break;
        case UpgradeModule.MULTI_SHOT: val = `+${Math.ceil(1 * m / 2)}`; break;
        case UpgradeModule.CRIT_CHANCE: val = `+${(10 * m).toFixed(0)}%`; break;
        case UpgradeModule.CRIT_DAMAGE: val = `+${(2 * m).toFixed(1)}x`; break;
        case UpgradeModule.KNOCKBACK: val = `+${(12 * m).toFixed(0)}%`; break;
        case UpgradeModule.PENETRATION: val = `+${Math.max(1, Math.floor(1.2 * m))}`; break;
        case UpgradeModule.PROJECTILE_SIZE: val = `${(2 * m).toFixed(0)}px`; break;
        case UpgradeModule.REGEN: val = `${(0.5 * m).toFixed(1)}`; break;
        case UpgradeModule.GOLD_VALUE: val = `+${(25 * m).toFixed(0)}%`; break;
        case UpgradeModule.LASER_UNLOCK: val = `${(20 * m).toFixed(0)}%`; break;
        case UpgradeModule.LASER_DAMAGE: val = `+${(120 * m).toFixed(0)}%`; break;
        case UpgradeModule.LASER_WIDTH: val = `+${(12 * m).toFixed(0)}px`; break;
        case UpgradeModule.LASER_COUNT: val = `+${Math.ceil(m / 4)}`; break;
        case UpgradeModule.EMP_UNLOCK: val = `${(100 + 40 * m).toFixed(0)}px`; break;
        case UpgradeModule.EMP_RADIUS: val = `+${(40 * m).toFixed(0)}px`; break;
        case UpgradeModule.EMP_POWER: val = `+${(100 * m).toFixed(0)}%`; break;
        case UpgradeModule.EMP_FREQUENCY: val = `+${(25 * m).toFixed(0)}%`; break;
        case UpgradeModule.PLASMA_ORB: val = `${Math.max(1, Math.floor(1 * m))}`; break;
        case UpgradeModule.PLASMA_DAMAGE: val = `+${(50 * m).toFixed(0)}%`; break;
        case UpgradeModule.PLASMA_SLOW: val = `${Math.min(95, 20 * m).toFixed(0)}%`; break;
        case UpgradeModule.DRONE_UNLOCK: val = `${Math.ceil(1 * (m / 2))}`; break;
        case UpgradeModule.DRONE_COUNT: val = `+${Math.ceil(1 * (m / 2))}`; break;
        case UpgradeModule.DRONE_DAMAGE: val = `+${(40 * m).toFixed(0)}%`; break;
        case UpgradeModule.DRONE_RATE: val = `+${(25 * m).toFixed(0)}%`; break;
        default: return base.description;
      }
      return base.description.replace('%v%', val);
    }
    while (newChoices.length < 3) {
      const type = pool[Math.floor(Math.random() * pool.length)]; if (usedTypes.has(type)) continue; usedTypes.add(type);
      const base = BASE_UPGRADES[type]; const roll = Math.random() * 100;
      let rarity = Rarity.COMMON; let currentTotal = 0;
      for (const [r, data] of Object.entries(RARITY_DATA)) { currentTotal += data.weight; if (roll <= currentTotal) { rarity = r as Rarity; break; } }
      const rData = RARITY_DATA[rarity];
      newChoices.push({ type, name: base.name, icon: base.icon, description: getDynamicDescription(type, rData.multiplier, rarity), color: rData.color, rarity, multiplier: rData.multiplier });
    }
    setChoices(newChoices);
  };

  const applyUpgrade = (card: UpgradeCard) => {
    setGameState(prev => {
      const w = { ...prev.weapon, level: prev.weapon.level + 1 };
      const m = card.multiplier;
      const nextLevelThreshold = 150 * Math.pow(1.35, prev.weapon.level - 1);
      if (w.priorityCounter > 0) w.priorityCounter--;
      switch (card.type) {
        case UpgradeModule.DAMAGE: w.damage *= (1 + 0.3 * m); break;
        case UpgradeModule.FIRE_RATE: w.fireRate *= (1 + 0.18 * m); break;
        case UpgradeModule.MULTI_SHOT: w.multiShot += Math.ceil(1 * m / 2); break;
        case UpgradeModule.CRIT_CHANCE: w.critChance = Math.min(0.9, w.critChance + 0.1 * m); break;
        case UpgradeModule.CRIT_DAMAGE: w.critMultiplier += 2 * m; break;
        case UpgradeModule.KNOCKBACK: w.knockback *= (1 + 0.12 * m); break;
        case UpgradeModule.PENETRATION: w.penetration += Math.max(1, Math.floor(1.2 * m)); break;
        case UpgradeModule.PROJECTILE_SIZE: w.projectileSize += 2 * m; w.critChance = Math.min(0.9, w.critChance + 0.04 * m); w.critMultiplier += 0.8 * m; break;
        case UpgradeModule.REGEN: w.regen += 0.5 * m; break;
        case UpgradeModule.GOLD_VALUE: w.goldBonus += 0.25 * m; break;
        case UpgradeModule.LASER_UNLOCK: w.hasLaser = true; w.laserLevel = 1 * m; w.priorityModule = 'LASER'; w.priorityCounter = 5; break;
        case UpgradeModule.LASER_DAMAGE: w.laserLevel += 1.2 * m; break;
        case UpgradeModule.LASER_WIDTH: w.laserWidth += 12 * m; break;
        case UpgradeModule.LASER_COUNT: w.laserBeams += Math.ceil(m / 4); break;
        case UpgradeModule.EMP_UNLOCK: w.hasEMP = true; w.empRadius = 100 + 40 * m; w.priorityModule = 'EMP'; w.priorityCounter = 5; break;
        case UpgradeModule.EMP_RADIUS: w.empRadius += 40 * m; break;
        case UpgradeModule.EMP_POWER: w.empLevel += 1 * m; break;
        case UpgradeModule.EMP_FREQUENCY: w.empFrequency *= (1 + 0.25 * m); break;
        case UpgradeModule.PLASMA_ORB: w.plasmaOrbs += Math.max(1, Math.floor(1 * m)); if (w.plasmaOrbs > 0) { w.priorityModule = 'PLASMA'; w.priorityCounter = 5; } break;
        case UpgradeModule.PLASMA_DAMAGE: w.plasmaDamage *= (1 + 0.5 * m); break;
        case UpgradeModule.PLASMA_SLOW: w.plasmaSlowIntensity = Math.max(w.plasmaSlowIntensity, Math.min(0.95, 0.2 * m)); break;
        case UpgradeModule.DRONE_UNLOCK: w.hasDrones = true; w.droneCount = Math.ceil(1 * (m / 2)); w.priorityModule = 'DRONE'; w.priorityCounter = 5; break;
        case UpgradeModule.DRONE_COUNT: w.droneCount += Math.ceil(1 * (m / 2)); break;
        case UpgradeModule.DRONE_DAMAGE: w.droneDamage *= (1 + 0.4 * m); break;
        case UpgradeModule.DRONE_RATE: w.droneFireRate *= (1 + 0.25 * m); break;
      }
      return { ...prev, gold: prev.gold - nextLevelThreshold, weapon: w, isPaused: false };
    });
    setShowLevelUp(false); setShake(15);
  };

  const drawEnemy = (ctx: CanvasRenderingContext2D, e: Enemy) => {
    ctx.save(); ctx.translate(e.x, e.y);
    const time = Date.now() / 1000;
    const pulse = optLevel < 3 ? Math.sin(time * 5) * 0.1 + 1 : 1;
    const enemyColor = e.flash > 0 ? getLightVersion(e.color) : e.color;
    
    if (activeGlitch === 'GHOST_SWARM') ctx.globalAlpha = 0.5 + Math.sin(time * 10) * 0.3;

    if (optLevel < 1) {
        ctx.shadowBlur = e.isBoss ? 30 : 15; ctx.shadowColor = e.isBoss ? '#ef4444' : e.color;
    }
    ctx.strokeStyle = (optLevel < 1 || e.isBoss) ? (e.isBoss ? '#ef4444' : '#ffffff') : e.color;
    ctx.lineWidth = e.isBoss ? 4 : 2;

    let sides = 3;
    if (e.type === 'tank') sides = 6;
    else if (e.type === 'juggernaut' || e.type === 'teleporter') sides = 4;
    else if (e.type === 'shielded') sides = 6;
    else if (e.isBoss) sides = 8;
    
    ctx.rotate(time * (e.isBoss || e.type === 'juggernaut' ? 0.3 : 2));
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
        const a = (i * Math.PI * 2) / sides;
        ctx.lineTo(Math.cos(a) * e.radius * pulse, Math.sin(a) * e.radius * pulse);
    }
    ctx.closePath();
    ctx.fillStyle = enemyColor; ctx.fill(); ctx.stroke();
    
    if (optLevel < 2) {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
          const a = (i * Math.PI * 2) / sides;
          ctx.lineTo(Math.cos(a) * e.radius * 0.4, Math.sin(a) * e.radius * 0.4);
      }
      ctx.closePath();
      ctx.fillStyle = e.isBoss ? 'rgba(239, 68, 68, 0.3)' : 'rgba(255, 255, 255, 0.4)';
      ctx.fill();
    }
    
    if (e.shield && e.shield > 0) {
        if (optLevel < 2) { ctx.shadowBlur = 10; ctx.shadowColor = '#38bdf8'; }
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.arc(0, 0, e.radius + 12, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();

    const hpR = Math.max(0, e.hp / e.maxHp); 
    ctx.fillStyle = 'rgba(15, 23, 42, 0.6)'; ctx.fillRect(e.x - e.radius, e.y - e.radius - 16, e.radius * 2, 6);
    ctx.fillStyle = e.isBoss ? '#ef4444' : e.color;
    ctx.fillRect(e.x - e.radius, e.y - e.radius - 16, e.radius * 2 * hpR, 6);
  };

  const drawTurret = (ctx: CanvasRenderingContext2D) => {
    const turretColor = frenzyTimer > 0 ? '#ff00ff' : '#0ea5e9';
    const numBarrels = gameState.weapon.multiShot;
    const baseProjectileSize = gameState.weapon.projectileSize;

    ctx.save(); ctx.translate(CENTER_X, CENTER_Y); ctx.rotate(aimAngle);

    const barrelWidth = Math.max(14, baseProjectileSize * 2.8);
    const baseLength = 50 + baseProjectileSize * 1.5;

    for (let i = 0; i < numBarrels; i++) {
        const currentLength = baseLength - (i * 10);
        if (currentLength < 12) break;
        ctx.save();
        if (optLevel < 1) { ctx.shadowBlur = Math.max(0, 15 - i * 3); ctx.shadowColor = turretColor; }
        ctx.fillStyle = i === 0 ? '#0f172a' : (i % 2 === 0 ? '#1e293b' : '#334155');
        ctx.strokeStyle = turretColor;
        ctx.lineWidth = 2.5;
        const yOffset = -barrelWidth / 2;
        ctx.fillRect(0, yOffset, currentLength, barrelWidth); ctx.strokeRect(0, yOffset, currentLength, barrelWidth);
        ctx.fillStyle = turretColor; ctx.fillRect(currentLength - 8, yOffset, 8, barrelWidth);
        ctx.restore();
    }

    ctx.rotate(-aimAngle);
    if (optLevel < 1) { ctx.shadowBlur = 20; ctx.shadowColor = turretColor; }
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = turretColor; ctx.lineWidth = 4;
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI * 2) / 6; ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = turretColor; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const now = Date.now();
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const sx = (Math.random() - 0.5) * shake; const sy = (Math.random() - 0.5) * shake; ctx.translate(sx, sy);
    
    if (activeGlitch && now % 100 < 30) {
        ctx.fillStyle = 'rgba(163, 230, 53, 0.05)';
        ctx.fillRect(Math.random() * CANVAS_WIDTH, 0, Math.random() * 50, CANVAS_HEIGHT);
    }

    if (optLevel < 2) {
      ctx.strokeStyle = 'rgba(0, 242, 255, 0.04)';
      for (let i = 0; i < 15; i++) { ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, i * 45 + (now % 1000) / 20, 0, Math.PI * 2); ctx.stroke(); }
    }

    if (gameState.weapon.hasLaser) {
      for (let i = 0; i < gameState.weapon.laserBeams; i++) {
        ctx.save(); ctx.translate(CENTER_X, CENTER_Y); 
        const bAngle = aimAngle + (i - (gameState.weapon.laserBeams - 1) / 2) * 0.25; ctx.rotate(bAngle);
        const lWidth = gameState.weapon.laserWidth; 
        const grad = ctx.createLinearGradient(0, 0, 600, 0); 
        grad.addColorStop(0, '#ff0055'); grad.addColorStop(1, 'rgba(255,0,85,0)');
        ctx.fillStyle = grad; ctx.fillRect(0, -lWidth/2, 600, lWidth);
        if (optLevel < 2) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'; ctx.fillRect(0, -lWidth/4, 600, lWidth/2);
          ctx.fillStyle = '#fff'; const coreH = Math.max(1, lWidth * 0.1); ctx.fillRect(0, -coreH/2, 600, coreH);
        }
        ctx.restore();
      }
    }
    if (Date.now() - lastEMP < 500) {
      const p = (Date.now() - lastEMP) / 500; ctx.strokeStyle = `rgba(168, 85, 247, ${0.8 - p})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, p * gameState.weapon.empRadius, 0, Math.PI * 2); ctx.stroke();
    }
    if (optLevel < 2) gameState.shockwaves.forEach(s => { ctx.save(); ctx.strokeStyle = s.color; ctx.globalAlpha = s.life; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); });
    gameState.enemies.forEach(e => drawEnemy(ctx, e));
    gameState.projectiles.forEach(p => { ctx.save(); ctx.fillStyle = p.color; if (optLevel < 1) { ctx.shadowBlur = 12; ctx.shadowColor = p.color; } ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
    if (optLevel < 3) gameState.particles.forEach(p => { ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size); ctx.globalAlpha = 1; });
    
    gameState.coins.forEach(coin => { 
      ctx.save(); ctx.translate(coin.x, coin.y); 
      const pulse = optLevel < 2 ? Math.sin(now / 200) * 0.2 + 1 : 1;
      const vScale = Math.min(1.8, 1 + coin.value / 2000);
      if (optLevel < 1) { ctx.shadowBlur = 10; ctx.shadowColor = '#fbbf24'; }
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(0, 0, 6 * pulse * vScale, 0, Math.PI * 2); ctx.fill(); 
      if (optLevel < 2) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 3 * pulse * vScale, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore(); 
    });

    drawTurret(ctx);
    
    if (gameState.weapon.plasmaOrbs > 0) {
        ctx.save(); if (optLevel < 2) ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < gameState.weapon.plasmaOrbs; i++) {
            const orbA = (now / 1000) + (i * (Math.PI * 2 / gameState.weapon.plasmaOrbs));
            const ox = CENTER_X + Math.cos(orbA) * 85; const oy = CENTER_Y + Math.sin(orbA) * 85;
            ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(ox, oy, 8, 0, Math.PI * 2); ctx.fill();
            if (optLevel < 1) { ctx.fillStyle = 'rgba(251, 191, 36, 0.3)'; ctx.beginPath(); ctx.arc(ox, oy, 15, 0, Math.PI * 2); ctx.fill(); }
        } ctx.restore();
    }

    if (gameState.weapon.hasDrones && gameState.weapon.droneCount > 0) {
      for (let i = 0; i < gameState.weapon.droneCount; i++) {
        const orbitAngle = (now / 1500) + (i * (Math.PI * 2 / gameState.weapon.droneCount));
        const dx = CENTER_X + Math.cos(orbitAngle) * 130; const dy = CENTER_Y + Math.sin(orbitAngle) * 130;
        
        let nearestEnemy: Enemy | null = null; let minDist = 1000;
        gameState.enemies.forEach(e => { const d = getDistance({ x: dx, y: dy }, e); if (d < minDist) { minDist = d; nearestEnemy = e; } });
        let targetAngle = orbitAngle + Math.PI / 2; if (nearestEnemy) targetAngle = getAngle({ x: dx, y: dy }, nearestEnemy);
        let currentRot = droneRotationsRef.current[i] || targetAngle;
        let dRot = targetAngle - currentRot; while (dRot < -Math.PI) dRot += Math.PI * 2; while (dRot > Math.PI) dRot -= Math.PI * 2;
        currentRot += dRot * 0.15; droneRotationsRef.current[i] = currentRot;

        ctx.save(); ctx.translate(dx, dy); ctx.rotate(currentRot + Math.PI / 2);
        ctx.fillStyle = '#bc13fe'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(7, 7); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (optLevel < 2) { ctx.fillStyle = 'rgba(188, 19, 254, 0.4)'; ctx.beginPath(); ctx.arc(0, 8, 4 + Math.sin(now/100)*3, 0, Math.PI*2); ctx.fill(); }
        ctx.restore();
      }
    }
    if (nukeEffect > 0) { ctx.fillStyle = `rgba(255,255,255,${nukeEffect})`; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); }
    ctx.translate(-sx, -sy);
  }, [gameState, aimAngle, shake, lastEMP, nukeEffect, activeGlitch, optLevel]);

  return (
    <div className={`relative w-full h-full flex flex-col items-center overflow-hidden select-none transition-colors duration-500 ${activeGlitch ? 'bg-slate-950' : 'bg-black'}`}>
      <div className="w-full h-1.5 bg-slate-900 relative z-50 overflow-visible shadow-[0_0_10px_rgba(0,0,0,0.5)]">
        <div className="h-full bg-cyan-400 shadow-[0_0_20px_#22d3ee,0_0_5px_#fff] transition-all duration-300 ease-out relative" style={{ width: `${progressPercent}%` }}>
          <div className="absolute right-0 top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_#fff]"></div>
        </div>
        <div className="absolute left-1/2 -translate-x-1/2 top-2 text-[8px] font-black text-white/40 uppercase tracking-[0.3em] whitespace-nowrap pointer-events-none">Next Evolution: <span className="text-cyan-400">{Math.floor(nextLevelCost)}G</span></div>
      </div>
      <div className="w-full flex justify-between items-center px-4 py-3 bg-slate-900/50 backdrop-blur-lg border-b border-white/5 z-20">
        <div className="flex flex-col">
          <div className="flex items-center gap-2"><i className="fas fa-heart text-red-500 shadow-sm"></i><span className="font-black text-white text-xl leading-none">{Math.floor(gameState.health)}</span></div>
          <div className="text-[9px] text-cyan-400 font-bold uppercase tracking-wider mt-0.5 opacity-80">Core Integrity {gameState.weapon.regen !== 0 && `(${gameState.weapon.regen > 0 ? '+' : ''}${gameState.weapon.regen.toFixed(1)}/s)`}</div>
        </div>
        <div className="flex flex-col items-center relative">
          <button onClick={triggerSpin} disabled={isSpinning || gameState.gold < 100} className={`px-4 py-1.5 rounded-lg font-black text-[10px] transition-all active:scale-90 flex items-center gap-2 shadow-xl ${gameState.gold >= 100 ? 'bg-gradient-to-br from-purple-500 via-indigo-600 to-blue-500 text-white animate-pulse border border-white/20' : 'bg-slate-800 text-slate-500 border border-transparent'}`}>
            <i className={`fas fa-dice-four ${isSpinning ? 'animate-spin' : ''}`}></i>LUCKY SPIN
          </button>
          {luckMessage && <div className={`text-[8px] font-black mt-1 uppercase tracking-widest animate-bounce ${luckMessage.color}`}>{luckMessage.text}</div>}
          
          {/* OPTIMIZATION INDICATOR */}
          {optLevel > 0 && (
            <div className="absolute -bottom-8 right-0 text-[7px] font-black text-slate-600 uppercase tracking-[0.4em] pointer-events-none animate-pulse whitespace-nowrap italic">
              game optimized
            </div>
          )}
        </div>
        <div className="flex flex-col items-end">
          <div className="flex items-center gap-2"><span className="font-black text-yellow-400 text-xl leading-none">{Math.floor(gameState.gold)}</span><i className="fas fa-coins text-yellow-500 shadow-sm"></i></div>
          <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5 opacity-80">Resources</div>
        </div>
      </div>
      <div className="flex-1 w-full flex items-center justify-center relative touch-none">
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="max-w-full max-h-full object-contain cursor-crosshair" onMouseMove={handlePointerMove} onTouchMove={handlePointerMove} onMouseDown={handlePointerDown} onTouchStart={handlePointerDown} onMouseUp={handlePointerUp} onMouseLeave={handlePointerUp} onTouchEnd={handlePointerUp}/>
        {warning && (<div className="absolute top-[25%] left-0 w-full flex flex-col items-center justify-center z-30 pointer-events-none animate-pulse"><div className={`text-4xl font-black italic tracking-tighter ${warning.color} glow-text mb-2 text-center px-4`}>{warning.text}</div><div className="text-[9px] font-black text-white uppercase tracking-[0.5em] bg-black/60 px-5 py-1.5 rounded-full backdrop-blur-md border border-white/10">{warning.sub}</div></div>)}
        {activeGlitch && (
            <div className="absolute bottom-40 left-0 w-full text-center pointer-events-none z-10 animate-pulse">
                <span className="bg-lime-950/80 border border-lime-400/50 text-lime-400 px-6 py-2 rounded-full font-black text-[10px] uppercase tracking-[0.3em] italic shadow-[0_0_20px_rgba(163,230,53,0.3)]">
                    CRITICAL ERROR: {activeGlitch.replace('_', ' ')}
                </span>
            </div>
        )}
        {isPreparing && (<div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10 pointer-events-none"><h2 className="text-2xl font-black italic tracking-tighter text-cyan-400 animate-pulse glow-text mb-2 text-center uppercase">Calibrating Core</h2><div className="w-40 h-1 bg-slate-900 rounded-full overflow-hidden border border-white/5"><div className="h-full bg-cyan-500 animate-[loading_5s_linear_forwards]"></div></div></div>)}
        {showLevelUp && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-2xl z-40 flex flex-col items-center justify-center p-8 text-center">
            <div className="text-4xl font-black italic text-white mb-2 tracking-tighter glow-text">EVOLUTION READY</div>
            <p className="text-slate-500 text-[10px] uppercase tracking-[0.5em] mb-10">Select Enhancement Core</p>
            <div className="w-full space-y-4 max-w-sm">
              {choices.map((card, idx) => (
                <button key={idx} onClick={() => applyUpgrade(card)} className="w-full bg-slate-900/40 border border-white/10 p-4 rounded-3xl flex items-center gap-4 active:scale-95 transition-all group overflow-hidden relative hover:bg-slate-900/80" style={{ borderColor: `${card.color}40` }}>
                  <div className="absolute inset-0 opacity-10 group-hover:opacity-20 transition-opacity" style={{ background: card.color }}></div>
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-2xl z-10 bg-slate-950/50" style={{ color: card.color }}><i className={`fas fa-${card.icon}`}></i></div>
                  <div className="text-left flex-1 z-10">
                    <div className="flex justify-between items-center mb-1"><p className="font-black text-white text-base italic uppercase leading-none">{card.name}</p><span className="text-[8px] font-black px-2 py-0.5 rounded-md" style={{ backgroundColor: card.color, color: '#000' }}>{card.rarity}</span></div>
                    <p className="text-cyan-300 text-[11px] font-black uppercase leading-tight">{card.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="w-full px-6 py-3 flex justify-between bg-black/80 border-t border-white/5 text-[10px] font-black text-slate-500 tracking-wider">
        <div className="flex gap-4"><span>WAVE: <span className="text-white">{gameState.wave}</span></span><span>LVL: <span className="text-white">{gameState.weapon.level}</span></span></div>
        <div className={`font-black animate-pulse uppercase ${activeGlitch ? 'text-lime-400' : 'text-cyan-500'}`}>
            {activeGlitch ? 'SYSTEM BREACH DETECTED' : (Date.now() - startTimeRef.current) > 300000 ? '⚠️ ELITE SWARM ⚠️' : (optLevel > 0 ? `OPTIMIZING: L${optLevel}` : 'SYSTEMS STABLE')}
        </div>
        <div className="text-slate-600">v2.0.0 UI OPTIMIZED</div>
      </div>
      {gameState.isGameOver && (<div className="absolute inset-0 bg-slate-950 z-50 flex flex-col items-center justify-center p-12 text-center"><div className="text-7xl font-black italic text-red-600 mb-2 glow-text tracking-tighter uppercase">Defeated</div><p className="text-slate-500 text-[10px] tracking-[0.6em] mb-12 uppercase">Core Destruction Confirmed</p><div className="w-full max-w-sm grid grid-cols-2 gap-4 mb-12"><div className="bg-slate-900/60 p-6 rounded-[2.5rem] flex flex-col items-center border border-white/5"><span className="text-[9px] text-slate-500 font-black uppercase mb-2 tracking-widest">Efficiency</span><span className="text-4xl font-black text-white italic">LV {gameState.weapon.level}</span></div><div className="bg-slate-900/60 p-6 rounded-[2.5rem] flex flex-col items-center border border-white/5"><span className="text-[9px] text-slate-500 font-black uppercase mb-2 tracking-widest">Profit</span><span className="text-4xl font-black text-cyan-400 italic">+{gameState.shards}</span></div></div><button onClick={() => onGameOver(gameState.shards)} className="w-full max-w-sm py-6 bg-white text-black rounded-[2rem] font-black text-2xl active:scale-95 shadow-[0_0_40px_rgba(255,255,255,0.25)] transition-all hover:bg-cyan-50">EVOLVE CORE</button></div>)}
      <button onClick={onQuit} className="absolute top-20 left-4 w-10 h-10 flex items-center justify-center bg-slate-900/60 rounded-full border border-white/5 text-white/50 z-20 hover:text-white transition-colors"><i className="fas fa-times"></i></button>
    </div>
  );
};

export default Game;
