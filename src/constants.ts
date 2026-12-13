import { PlayerId, TowerType, UnitSpec, UnitTierId } from './types';

// HD Pixel-Art Virtual Resolution (16:9)
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const TILE_SIZE = 32;

export const STARTING_HP = 100;
export const STARTING_GOLD = 60;
export const PASSIVE_GOLD_PER_ROUND = 25;
export const UNIT_UPGRADE_BASE_COST = 40;
export const MAX_UNIT_LEVEL = 5;
export const BUY_UNIT_COST_MULTIPLIER = 3;
export const LANE_LOOT_BASE = 50;
export const LANE_LOOT_INCREMENT = 50;
export const ROLL_DURATION = 1.6;
export const PLANNING_DURATION = 25.0;
export const BATTLE_DURATION = 60.0;

export const UNIT_LEVEL_NAMES: Record<number, string> = {
  1: 'MILITIA',
  2: 'VETERAN',
  3: 'ELITE',
  4: 'CHAMPION',
  5: 'LEGENDARY',
};

export const PLAYER_CONFIG: Record<
  PlayerId,
  {
    name: string;
    color: string;
    light: string;
    dark: string;
    cornerLabel: string;
    baseX: number;
    baseY: number;
    hudX: number;
    hudY: number;
  }
> = {
  0: {
    name: 'PLAYER 1 RED',
    color: '#e63946',
    light: '#ff7582',
    dark: '#7a1622',
    cornerLabel: 'TOP LEFT',
    baseX: 356,
    baseY: 108,
    hudX: 12,
    hudY: 10,
  },
  1: {
    name: 'PLAYER 2 BLUE',
    color: '#3a86ff',
    light: '#7eb2ff',
    dark: '#163b7a',
    cornerLabel: 'TOP RIGHT',
    baseX: 924,
    baseY: 108,
    hudX: 988,
    hudY: 10,
  },
  2: {
    name: 'PLAYER 3 GREEN',
    color: '#2ec46d',
    light: '#74ebb0',
    dark: '#115931',
    cornerLabel: 'BOTTOM LEFT',
    baseX: 356,
    baseY: 612,
    hudX: 12,
    hudY: 446,
  },
  3: {
    name: 'PLAYER 4 GOLD',
    color: '#ffbe0b',
    light: '#ffe066',
    dark: '#7d5900',
    cornerLabel: 'BOTTOM RIGHT',
    baseX: 924,
    baseY: 612,
    hudX: 988,
    hudY: 446,
  },
};

export const TOWER_DEFS: Record<
  TowerType,
  {
    name: string;
    cost: number;
    upgradeBaseCost: number;
    range: number;
    damage: number;
    fireRate: number; // shots per sec
    splash: number;
    slow: number;
    color: string;
    projColor: string;
    desc: string;
  }
> = {
  arrow: {
    name: 'ARROW TOWER',
    cost: 30,
    upgradeBaseCost: 25,
    range: 152,
    damage: 9,
    fireRate: 1.4,
    splash: 0,
    slow: 0,
    color: '#c9a26d',
    projColor: '#fff1b8',
    desc: 'Fast single target',
  },
  cannon: {
    name: 'CANNON TOWER',
    cost: 45,
    upgradeBaseCost: 35,
    range: 136,
    damage: 21,
    fireRate: 0.65,
    splash: 42,
    slow: 0,
    color: '#7a8499',
    projColor: '#ff7b3d',
    desc: 'Area splash damage',
  },
  frost: {
    name: 'FROST TOWER',
    cost: 40,
    upgradeBaseCost: 30,
    range: 144,
    damage: 6,
    fireRate: 1.0,
    splash: 28,
    slow: 1.4,
    color: '#5ec8ff',
    projColor: '#b5f3ff',
    desc: 'Slows enemy units',
  },
  arcane: {
    name: 'ARCANE TOWER',
    cost: 65,
    upgradeBaseCost: 50,
    range: 168,
    damage: 30,
    fireRate: 0.9,
    splash: 0,
    slow: 0,
    color: '#b86bff',
    projColor: '#f0b8ff',
    desc: 'Heavy magic bolt',
  },
};

export const TOWER_ORDER: TowerType[] = ['arrow', 'cannon', 'frost', 'arcane'];

export const UNIT_TIERS: {
  minRoll: number;
  maxRoll: number;
  tier: UnitTierId;
  name: string;
  roleLabel: string;
  description: string;
  baseHp: number;
  baseDmg: number;
  speed: number;
  range: number;
  cooldown: number;
}[] = [
  {
    minRoll: 1,
    maxRoll: 15,
    tier: 'slime',
    name: 'SLIME',
    roleLabel: 'FAST SWARMER',
    description: 'Cheap, fast swarmer that rushes enemy lines.',
    baseHp: 24,
    baseDmg: 4,
    speed: 84,
    range: 26,
    cooldown: 0.85,
  },
  {
    minRoll: 16,
    maxRoll: 35,
    tier: 'goblin',
    name: 'GOBLIN SAPPER',
    roleLabel: 'LAYS MINES',
    description: 'Plants explosive landmines along the battlefield.',
    baseHp: 44,
    baseDmg: 7,
    speed: 88,
    range: 28,
    cooldown: 0.8,
  },
  {
    minRoll: 36,
    maxRoll: 55,
    tier: 'orc',
    name: 'ORC BERSERKER',
    roleLabel: 'UNIT SLAYER',
    description: 'Deals +35% bonus melee damage to enemy units.',
    baseHp: 72,
    baseDmg: 12,
    speed: 72,
    range: 30,
    cooldown: 0.9,
  },
  {
    minRoll: 56,
    maxRoll: 75,
    tier: 'golem',
    name: 'STONE GUARDIAN',
    roleLabel: 'DEFENSE TANK',
    description: 'Armored tank with +30% built-in damage reduction.',
    baseHp: 130,
    baseDmg: 14,
    speed: 54,
    range: 32,
    cooldown: 1.15,
  },
  {
    minRoll: 76,
    maxRoll: 90,
    tier: 'wyvern',
    name: 'WYVERN',
    roleLabel: 'RANGED ATTACK',
    description: 'Flying drake that fires ranged fireballs.',
    baseHp: 155,
    baseDmg: 22,
    speed: 92,
    range: 92,
    cooldown: 0.9,
  },
  {
    minRoll: 91,
    maxRoll: 99,
    tier: 'titan',
    name: 'IRON TITAN',
    roleLabel: 'BASE SIEGE',
    description: 'Heavy colossus dealing +50% damage to enemy bases.',
    baseHp: 260,
    baseDmg: 32,
    speed: 54,
    range: 36,
    cooldown: 1.2,
  },
  {
    minRoll: 100,
    maxRoll: 100,
    tier: 'dragon',
    name: 'APEX DRAGON',
    roleLabel: 'RANGED BOSS',
    description: 'Legendary dragon firing splash fireballs.',
    baseHp: 450,
    baseDmg: 55,
    speed: 84,
    range: 105,
    cooldown: 0.8,
  },
];

export function createUnitFromRoll(roll: number, unitLevel = 1): UnitSpec {
  const clamped = Math.max(1, Math.min(100, Math.round(roll)));
  const tierDef =
    UNIT_TIERS.find((t) => clamped >= t.minRoll && clamped <= t.maxRoll) ??
    UNIT_TIERS[0];

  // Smooth intra-tier scaling so 1 is strictly weakest and 100 is strictly strongest
  const t = (clamped - 1) / 99;
  const rollScale = 0.82 + t * 0.65;
  const levelMult = 1 + (unitLevel - 1) * 0.25;
  const baseDef = tierDef.tier === 'golem' ? 0.3 : 0;
  const damageReduction = Math.min(0.65, baseDef + (unitLevel - 1) * 0.1);

  // Higher rolls are visibly larger (12px at roll 1 -> 38px at roll 100)
  const scaledSize = Math.round(12 + t * 26);

  return {
    roll: clamped,
    tier: tierDef.tier,
    name: tierDef.name,
    roleLabel: tierDef.roleLabel,
    maxHp: Math.round(tierDef.baseHp * rollScale * levelMult),
    damage: Math.max(2, Math.round(tierDef.baseDmg * rollScale * levelMult)),
    damageReduction,
    speed: tierDef.speed,
    range: tierDef.range,
    attackCooldown: tierDef.cooldown,
    bounty: Math.max(8, Math.round(8 + clamped * 0.36)),
    size: scaledSize,
  };
}
