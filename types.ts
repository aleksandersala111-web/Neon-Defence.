
export type Point = { x: number; y: number };

export enum Rarity {
  COMMON = 'COMMON',
  RARE = 'RARE',
  EPIC = 'EPIC',
  LEGENDARY = 'LEGENDARY'
}

export enum UpgradeModule {
  DAMAGE = 'DAMAGE',
  FIRE_RATE = 'FIRE_RATE',
  MULTI_SHOT = 'MULTI_SHOT',
  CRIT_CHANCE = 'CRIT_CHANCE',
  CRIT_DAMAGE = 'CRIT_DAMAGE',
  KNOCKBACK = 'KNOCKBACK',
  PROJECTILE_SIZE = 'PROJECTILE_SIZE',
  REGEN = 'REGEN',
  GOLD_VALUE = 'GOLD_VALUE',
  PENETRATION = 'PENETRATION',
  // Special Unlocks
  LASER_UNLOCK = 'LASER_UNLOCK',
  EMP_UNLOCK = 'EMP_UNLOCK',
  PLASMA_ORB = 'PLASMA_ORB',
  PLASMA_DAMAGE = 'PLASMA_DAMAGE',
  PLASMA_SLOW = 'PLASMA_SLOW',
  // Laser Sub-upgrades
  LASER_DAMAGE = 'LASER_DAMAGE',
  LASER_WIDTH = 'LASER_WIDTH',
  LASER_COUNT = 'LASER_COUNT',
  // EMP Sub-upgrades
  EMP_RADIUS = 'EMP_RADIUS',
  EMP_POWER = 'EMP_POWER',
  EMP_FREQUENCY = 'EMP_FREQUENCY',
  // Drones
  DRONE_UNLOCK = 'DRONE_UNLOCK',
  DRONE_COUNT = 'DRONE_COUNT',
  DRONE_DAMAGE = 'DRONE_DAMAGE',
  DRONE_RATE = 'DRONE_RATE'
}

export interface UpgradeCard {
  type: UpgradeModule;
  name: string;
  description: string;
  icon: string;
  color: string;
  rarity: Rarity;
  multiplier: number;
}

export interface Enemy {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  reward: number;
  isBoss: boolean;
  type: 'small' | 'tank' | 'boss' | 'juggernaut' | 'speeder' | 'shielded' | 'teleporter';
  color: string;
  radius: number;
  flash: number;
  kx: number;
  ky: number;
  shield?: number;
  blinkTimer?: number;
  slowTimer?: number;
  slowIntensity?: number; // Siła aktualnego spowolnienia (0.0 - 1.0)
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  isCrit: boolean;
  color: string;
  radius: number;
  penetration: number;
  hitEnemyIds: Set<string>;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface Coin {
  id: string;
  x: number;
  y: number;
  createdAt: number;
  isFlying: boolean;
  value: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
}

export interface MetaUpgrades {
  baseHealth: number;
  startingGold: number;
  goldMultiplier: number;
  damageMultiplier: number;
  globalRange: number;
}

export interface WeaponStats {
  damage: number;
  fireRate: number;
  multiShot: number;
  critChance: number;
  critMultiplier: number;
  projectileSize: number;
  knockback: number;
  regen: number;
  level: number;
  goldBonus: number;
  penetration: number;
  // Module Status
  hasLaser: boolean;
  laserLevel: number;
  laserWidth: number;
  laserBeams: number;
  hasEMP: boolean;
  empLevel: number;
  empRadius: number;
  empFrequency: number;
  plasmaOrbs: number;
  plasmaDamage: number;
  plasmaSlowIntensity: number; // Zmienione z boolean na siłę spowolnienia
  // Drone Status
  hasDrones: boolean;
  droneCount: number;
  droneDamage: number;
  droneFireRate: number;
  // Focused Growth Tracking
  priorityModule: 'DRONE' | 'LASER' | 'EMP' | 'PLASMA' | null;
  priorityCounter: number;
}

export interface GameState {
  gold: number;
  shards: number;
  health: number;
  maxHealth: number;
  wave: number;
  isGameOver: boolean;
  isPaused: boolean;
  enemies: Enemy[];
  projectiles: Projectile[];
  particles: Particle[];
  coins: Coin[];
  shockwaves: Shockwave[];
  weapon: WeaponStats;
}
