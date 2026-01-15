
import { UpgradeModule, MetaUpgrades, Rarity } from './types';

export const CANVAS_WIDTH = 400;
export const CANVAS_HEIGHT = 650;
export const CENTER_X = CANVAS_WIDTH / 2;
export const CENTER_Y = CANVAS_HEIGHT / 2;

export const RARITY_DATA: Record<Rarity, { color: string, weight: number, multiplier: number, label: string }> = {
  [Rarity.COMMON]: { color: '#94a3b8', weight: 64, multiplier: 1.0, label: 'COMMON' },
  [Rarity.RARE]: { color: '#a855f7', weight: 15, multiplier: 2.5, label: 'RARE' },
  [Rarity.EPIC]: { color: '#f97316', weight: 13, multiplier: 6.0, label: 'EPIC' },
  [Rarity.LEGENDARY]: { color: '#fbbf24', weight: 8, multiplier: 15.0, label: 'LEGENDARY' }
};

export const META_UPGRADE_CAPS = {
  baseHealth: 500,
  startingGold: 2000,
  damageMultiplier: 5.0,
  globalRange: 300
};

export const BASE_UPGRADES: Record<UpgradeModule, any> = {
  [UpgradeModule.DAMAGE]: { name: 'Titanium Shells', icon: 'skull', description: 'Increases damage by %v%' },
  [UpgradeModule.FIRE_RATE]: { name: 'Overclocked Coils', icon: 'bolt', description: 'Increases fire rate by %v%' },
  [UpgradeModule.MULTI_SHOT]: { name: 'Split Barrel', icon: 'arrows-split', description: 'Adds %v% extra projectiles' },
  [UpgradeModule.CRIT_CHANCE]: { name: 'Weakpoint Scanner', icon: 'bullseye', description: 'Increases crit chance by %v%' },
  [UpgradeModule.CRIT_DAMAGE]: { name: 'Neural Targeting', icon: 'crosshairs', description: 'Boosts crit multiplier by %v%' },
  [UpgradeModule.KNOCKBACK]: { name: 'Kinetic Impact', icon: 'hand-back-fist', description: 'Increases knockback by %v%' },
  [UpgradeModule.PROJECTILE_SIZE]: { name: 'Large Caliber', icon: 'expand', description: '+%v% size & hybrid crit/dmg' },
  [UpgradeModule.REGEN]: { name: 'Repair Nanites', icon: 'microchip', description: 'Repairs %v% HP per second' },
  [UpgradeModule.GOLD_VALUE]: { name: 'Bounty Protocol', icon: 'sack-dollar', description: '+%v% gold from drops' },
  [UpgradeModule.PENETRATION]: { name: 'Railgun Accelerator', icon: 'angles-right', description: '+%v% penetration count' },
  
  [UpgradeModule.LASER_UNLOCK]: { name: 'Beam Protocol', icon: 'grip-lines', description: 'Unlocks Laser with %v% efficiency' },
  [UpgradeModule.LASER_DAMAGE]: { name: 'Thermal Focus', icon: 'fire', description: '+%v% laser thermal output' },
  [UpgradeModule.LASER_WIDTH]: { name: 'Wide Lens', icon: 'arrows-left-right', description: '+%v% beam width' },
  [UpgradeModule.LASER_COUNT]: { name: 'Prism Splitter', icon: 'clone', description: 'Adds %v% laser beams' },

  [UpgradeModule.EMP_UNLOCK]: { name: 'Shockwave Module', icon: 'broadcast-tower', description: 'Unlocks EMP with %v% range' },
  [UpgradeModule.EMP_RADIUS]: { name: 'Range Extender', icon: 'expand-arrows-alt', description: '+%v% blast radius' },
  [UpgradeModule.EMP_POWER]: { name: 'Voltage Spike', icon: 'bolt', description: '+%v% shock power' },
  [UpgradeModule.EMP_FREQUENCY]: { name: 'Capacitor Array', icon: 'gauge-high', description: 'Increases blast frequency by %v%' },

  [UpgradeModule.PLASMA_ORB]: { name: 'Star-Fire Core', icon: 'sun', description: 'Adds %v% rotating plasma orbs' },
  [UpgradeModule.PLASMA_DAMAGE]: { name: 'Solar Flare', icon: 'fire-flame-curved', description: 'Increases plasma orb damage by %v%' },
  [UpgradeModule.PLASMA_SLOW]: { name: 'Gravity Well', icon: 'vortex', description: 'Plasma orbs slow enemies by %v%' },

  [UpgradeModule.DRONE_UNLOCK]: { name: 'Drone Protocol', icon: 'shuttle-space', description: 'Unlocks %v% interceptor drones' },
  [UpgradeModule.DRONE_COUNT]: { name: 'Drone Swarm', icon: 'users-viewfinder', description: 'Adds %v% tactical drones' },
  [UpgradeModule.DRONE_DAMAGE]: { name: 'Nanoscale Warheads', icon: 'burst', description: '+%v% drone payload damage' },
  [UpgradeModule.DRONE_RATE]: { name: 'Overcharged Batteries', icon: 'battery-full', description: '+%v% drone firing frequency' }
};

export const INITIAL_META_UPGRADES: MetaUpgrades = {
  baseHealth: 100,
  startingGold: 0,
  goldMultiplier: 1,
  damageMultiplier: 1,
  globalRange: 0
};
