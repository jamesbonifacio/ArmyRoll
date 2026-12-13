export type PlayerId = 0 | 1 | 2 | 3;

export type GamePhase = 'LOBBY' | 'ROLLING' | 'PLANNING' | 'BATTLE' | 'GAME_OVER';

export type TowerType = 'arrow' | 'cannon' | 'frost' | 'arcane';

export type UnitTierId =
  | 'slime'
  | 'goblin'
  | 'orc'
  | 'golem'
  | 'wyvern'
  | 'titan'
  | 'dragon';

export interface Vec2 {
  x: number;
  y: number;
}

export interface UnitSpec {
  roll: number; // 1 to 100
  tier: UnitTierId;
  name: string;
  roleLabel: string;
  maxHp: number;
  damage: number;
  damageReduction: number; // 0..0.65 unit defense reduction
  speed: number; // pixels per second
  range: number;
  attackCooldown: number;
  bounty: number; // gold awarded to killer
  size: number;
}

export interface ArmyUnit {
  id: number;
  owner: PlayerId;
  targetPlayer: PlayerId | null; // null when defending home base
  spec: UnitSpec;
  hp: number;
  x: number;
  y: number;
  waypoints: Vec2[];
  waypointIndex: number;
  attackTimer: number;
  mineTimer: number;
  slowTimer: number;
  hitFlash: number;
  animTime: number;
  isDefending: boolean;
  homeAngle: number; // patrol angle around own base
}

export interface LandMine {
  id: number;
  owner: PlayerId;
  x: number;
  y: number;
  damage: number;
  radius: number;
  life: number;
}

export interface LaneGold {
  id: number;
  spotIndex: number;
  x: number;
  y: number;
  amount: number;
  animTime: number;
}

export interface TowerSlot {
  index: number;
  x: number;
  y: number;
  tower: Tower | null;
}

export interface Tower {
  type: TowerType;
  level: number;
  cooldown: number;
  angle: number;
  recoil: number;
}

export interface Projectile {
  owner: PlayerId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  damage: number;
  splashRadius: number;
  slowDuration: number;
  color: string;
  size: number;
  targetId: number;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type UpgradeOption =
  | { kind: 'tower'; slotIndex: number }
  | { kind: 'base_armor' }
  | { kind: 'repair_base' }
  | { kind: 'ready' };

export interface PlayerState {
  id: PlayerId;
  name: string;
  joined: boolean;
  isBot: boolean;
  gamepadIndex: number | null;
  alive: boolean;
  hp: number;
  maxHp: number;
  armor: number; // flat damage reduction % (up to 40%)
  gold: number;
  kills: number;
  damageDealt: number;

  // Roll & Army
  currentRoll: number; // 1..100
  displayRoll: number; // animated roll
  unitLevel: number; // 1..5 permanent unit upgrade level
  buyUnitRoll: number; // 1..100 unit power to buy with gold (cost = buyUnitRoll gold)
  garrison: UnitSpec[]; // units currently owned in reserve
  sendCount: number; // how many units from garrison to send this round (0..garrison.length)

  // Corner defense
  basePos: Vec2;
  towerSlots: TowerSlot[];

  // Planning UI cursor state (controller-driven)
  menuRow: number; // 0 = Send Units, 1 = Buy Unit, 2 = Upgrade Units, 3..6 = Tower Slots, 7 = Base Armor, 8 = Ready
  selectedTowerType: TowerType; // cycling tower type on empty slot
  ready: boolean;
  botTimer: number;
}

export interface PadInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  confirm: boolean; // A / Cross
  cancel: boolean; // B / Circle
  alt: boolean; // X / Square (cycle tower type or quick max)
  special: boolean; // Y / Triangle (toggle bot in lobby / quick 50%)
  lb: boolean;
  rb: boolean;
  start: boolean;
}
