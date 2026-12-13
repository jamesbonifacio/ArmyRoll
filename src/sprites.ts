import { PLAYER_CONFIG, TOWER_DEFS } from './constants';
import { ArmyUnit, LandMine, LaneGold, PlayerId, Tower, TowerSlot } from './types';

export function drawLaneGold(ctx: CanvasRenderingContext2D, coin: LaneGold) {
  const bob = Math.sin(coin.animTime * 4) * 2;
  const px = Math.round(coin.x);
  const py = Math.round(coin.y + bob);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(px - 7, Math.round(coin.y) + 7, 14, 4);

  // Gold coin / chest pixel sprite
  ctx.fillStyle = '#5c3c00';
  ctx.fillRect(px - 8, py - 8, 16, 16);
  ctx.fillStyle = '#ffbe0b';
  ctx.fillRect(px - 6, py - 6, 12, 12);
  ctx.fillStyle = '#fff3b0';
  ctx.fillRect(px - 4, py - 4, 4, 4);
  ctx.fillStyle = '#d48800';
  ctx.fillRect(px + 2, py + 1, 3, 4);

  ctx.font = '7px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090a10';
  ctx.fillText(`+${coin.amount}`, px + 1, py - 10);
  ctx.fillStyle = '#ffe066';
  ctx.fillText(`+${coin.amount}`, px, py - 11);
}

export function drawLandMine(ctx: CanvasRenderingContext2D, mine: LandMine) {
  const cfg = PLAYER_CONFIG[mine.owner];
  const blink = Math.floor(mine.life * 6) % 2 === 0;
  const px = Math.round(mine.x);
  const py = Math.round(mine.y);

  ctx.fillStyle = '#1d1c24';
  ctx.fillRect(px - 6, py - 4, 12, 8);
  ctx.fillStyle = '#474554';
  ctx.fillRect(px - 5, py - 3, 10, 6);
  ctx.fillStyle = blink ? '#ff3b30' : cfg.color;
  ctx.fillRect(px - 2, py - 2, 4, 4);
}

export function drawBaseSprite(
  ctx: CanvasRenderingContext2D,
  id: PlayerId,
  x: number,
  y: number,
  hp: number,
  maxHp: number,
  armor: number
) {
  const cfg = PLAYER_CONFIG[id];
  const alive = hp > 0;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(x - 28, y + 16, 56, 14);

  if (!alive) {
    ctx.fillStyle = '#3d3945';
    ctx.fillRect(x - 26, y - 8, 52, 26);
    ctx.fillStyle = '#25222b';
    ctx.fillRect(x - 20, y - 16, 14, 20);
    ctx.fillRect(x + 6, y - 12, 16, 22);
    ctx.fillStyle = '#18151c';
    ctx.fillRect(x - 8, y + 2, 16, 14);
    return;
  }

  // Main keep walls with dark pixel outline
  ctx.fillStyle = '#24212b';
  ctx.fillRect(x - 28, y - 22, 56, 44);
  ctx.fillStyle = '#5c5869';
  ctx.fillRect(x - 26, y - 20, 52, 40);
  ctx.fillStyle = '#827e94';
  ctx.fillRect(x - 22, y - 16, 44, 32);

  // Stone brick highlights & mortar
  ctx.fillStyle = '#a09cb5';
  ctx.fillRect(x - 18, y - 12, 10, 4);
  ctx.fillRect(x + 6, y - 8, 10, 4);
  ctx.fillRect(x - 16, y + 2, 8, 4);
  ctx.fillStyle = '#474354';
  ctx.fillRect(x - 20, y - 4, 40, 2);
  ctx.fillRect(x - 20, y + 8, 10, 2);
  ctx.fillRect(x + 10, y + 8, 10, 2);

  // Corner turrets
  ctx.fillStyle = '#24212b';
  ctx.fillRect(x - 32, y - 28, 18, 50);
  ctx.fillRect(x + 14, y - 28, 18, 50);
  ctx.fillStyle = '#4a4657';
  ctx.fillRect(x - 30, y - 26, 14, 46);
  ctx.fillRect(x + 16, y - 26, 14, 46);
  ctx.fillStyle = '#706c82';
  ctx.fillRect(x - 28, y - 24, 10, 40);
  ctx.fillRect(x + 18, y - 24, 10, 40);

  // Gatehouse torches
  ctx.fillStyle = '#ff7b3d';
  ctx.fillRect(x - 14, y + 4, 4, 5);
  ctx.fillRect(x + 10, y + 4, 4, 5);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(x - 13, y + 4, 2, 3);
  ctx.fillRect(x + 11, y + 4, 2, 3);

  // Battlements
  ctx.fillStyle = '#b0acc4';
  for (let bx = -28; bx <= 20; bx += 12) {
    ctx.fillRect(x + bx, y - 30, 8, 6);
  }

  // Team roof / banner
  ctx.fillStyle = cfg.dark;
  ctx.fillRect(x - 16, y - 24, 32, 12);
  ctx.fillStyle = cfg.color;
  ctx.fillRect(x - 14, y - 22, 28, 8);

  // Arched Gate
  ctx.fillStyle = '#241811';
  ctx.fillRect(x - 9, y + 1, 18, 19);
  ctx.fillStyle = '#4d3324';
  ctx.fillRect(x - 7, y + 3, 14, 17);
  ctx.fillStyle = '#2b1c14';
  ctx.fillRect(x - 1, y + 3, 2, 17);

  // Flagpole
  ctx.fillStyle = '#e2def0';
  ctx.fillRect(x - 2, y - 44, 4, 20);
  ctx.fillStyle = cfg.color;
  ctx.fillRect(x + 2, y - 44, 15, 10);
  ctx.fillStyle = cfg.light;
  ctx.fillRect(x + 2, y - 44, 11, 4);

  // Armor shield badge if upgraded
  if (armor > 0) {
    ctx.fillStyle = '#3a86ff';
    ctx.fillRect(x - 30, y + 14, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 28, y + 16, 8, 4);
  }

  // Base HP bar above keep
  const barW = 56;
  const pct = Math.max(0, hp / maxHp);
  ctx.fillStyle = '#0e0f17';
  ctx.fillRect(x - barW / 2 - 2, y - 54, barW + 4, 8);
  ctx.fillStyle = pct > 0.5 ? '#2ec46d' : pct > 0.25 ? '#ffbe0b' : '#e63946';
  ctx.fillRect(x - barW / 2, y - 52, Math.round(barW * pct), 4);
}

export function drawTowerSlot(
  ctx: CanvasRenderingContext2D,
  slot: TowerSlot,
  ownerId: PlayerId,
  highlighted: boolean
) {
  const { x, y, tower } = slot;
  const cfg = PLAYER_CONFIG[ownerId];

  // Pad base
  ctx.fillStyle = highlighted ? '#ffffff' : '#2a2736';
  ctx.fillRect(x - 15, y - 15, 30, 30);
  ctx.fillStyle = highlighted ? cfg.light : '#3c384d';
  ctx.fillRect(x - 13, y - 13, 26, 26);

  if (!tower) {
    ctx.fillStyle = highlighted ? cfg.color : '#56516b';
    ctx.fillRect(x - 6, y - 2, 12, 4);
    ctx.fillRect(x - 2, y - 6, 4, 12);
    return;
  }

  drawTowerSprite(ctx, x, y, tower, cfg.color);
}

function drawTowerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tower: Tower,
  teamColor: string
) {
  const def = TOWER_DEFS[tower.type];

  // Pedestal
  ctx.fillStyle = '#363242';
  ctx.fillRect(x - 12, y - 10, 24, 22);
  ctx.fillStyle = def.color;
  ctx.fillRect(x - 10, y - 8, 20, 16);

  // Team trim
  ctx.fillStyle = teamColor;
  ctx.fillRect(x - 10, y + 6, 20, 4);

  // Unique tower top per type
  const recoilDist = tower.recoil * 5;
  const bx = Math.cos(tower.angle) * (12 - recoilDist);
  const by = Math.sin(tower.angle) * (12 - recoilDist);

  if (tower.type === 'frost') {
    // Ice crystal spire with glowing core & frost shards
    ctx.fillStyle = '#2d7a9e';
    ctx.fillRect(x - 8, y - 10, 16, 14);
    ctx.fillStyle = '#6fe3ff';
    ctx.fillRect(x - 6, y - 14, 12, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, y - 17, 6, 10);
    ctx.fillStyle = '#b5f3ff';
    ctx.fillRect(x - 11, y - 8, 3, 4);
    ctx.fillRect(x + 8, y - 8, 3, 4);
  } else if (tower.type === 'arcane') {
    // Obsidian obelisk + floating crystal orb + rune trim
    ctx.fillStyle = '#181124';
    ctx.fillRect(x - 8, y - 12, 16, 16);
    ctx.fillStyle = '#3b245c';
    ctx.fillRect(x - 6, y - 10, 12, 12);
    ctx.fillStyle = '#d96bff';
    ctx.fillRect(x - 5, y - 17, 10, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 2, y - 14, 4, 4);
  } else {
    // Rotating barrel for Arrow & Cannon
    ctx.strokeStyle = '#181824';
    ctx.lineWidth = tower.type === 'cannon' ? 8 : 5;
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.lineTo(x + bx, y - 2 + by);
    ctx.stroke();

    ctx.strokeStyle = def.projColor;
    ctx.lineWidth = tower.type === 'cannon' ? 4 : 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.lineTo(x + bx, y - 2 + by);
    ctx.stroke();

    ctx.fillStyle = '#1f1d29';
    ctx.fillRect(x - 6, y - 8, 12, 12);
    ctx.fillStyle = def.projColor;
    ctx.fillRect(x - 4, y - 6, 8, 8);
  }

  // Level stars
  for (let i = 0; i < tower.level; i++) {
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(x - 9 + i * 7, y - 18, 5, 4);
  }
}

export function drawUnitSprite(ctx: CanvasRenderingContext2D, unit: ArmyUnit) {
  const { x, y, spec, owner, animTime, hitFlash, slowTimer } = unit;
  const cfg = PLAYER_CONFIG[owner];
  const s = spec.size; // 12px (roll 1) to 38px (roll 100)
  const bob = Math.sin(animTime * 10) > 0 ? -2 : 0;
  const step = Math.sin(animTime * 12) > 0 ? 1 : -1;

  const px = Math.round(x);
  const py = Math.round(y + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(
    Math.round(x - s * 0.55),
    Math.round(y + s * 0.35),
    Math.round(s * 1.1),
    Math.max(4, Math.round(s * 0.22))
  );

  if (hitFlash > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - s / 2, py - s / 2, s, s);
  } else {
    const u = s / 16; // unit scale factor relative to 16px base

    switch (spec.tier) {
      case 'slime': {
        // Gelatinous bouncy slime with inner core & eyes
        ctx.fillStyle = slowTimer > 0 ? '#69d2ff' : cfg.dark;
        ctx.fillRect(px - 7 * u, py - 3 * u, 14 * u, 9 * u);
        ctx.fillStyle = slowTimer > 0 ? '#a8ebff' : cfg.color;
        ctx.fillRect(px - 6 * u, py - 5 * u, 12 * u, 9 * u);
        ctx.fillStyle = cfg.light;
        ctx.fillRect(px - 4 * u, py - 4 * u, 4 * u, 3 * u);
        // Eyes
        ctx.fillStyle = '#111';
        ctx.fillRect(px - 4 * u, py - 1 * u, 2 * u, 2 * u);
        ctx.fillRect(px + 2 * u, py - 1 * u, 2 * u, 2 * u);
        break;
      }

      case 'goblin': {
        // Pointy-eared spearman with team tunic and animated feet
        ctx.fillStyle = '#3b7d37'; // ears & head
        ctx.fillRect(px - 7 * u, py - 6 * u, 14 * u, 4 * u);
        ctx.fillStyle = '#53a64e';
        ctx.fillRect(px - 5 * u, py - 8 * u, 10 * u, 6 * u);
        // Tunic
        ctx.fillStyle = cfg.color;
        ctx.fillRect(px - 5 * u, py - 2 * u, 10 * u, 6 * u);
        // Spear
        ctx.fillStyle = '#8c6239';
        ctx.fillRect(px + 5 * u, py - 10 * u, 2 * u, 16 * u);
        ctx.fillStyle = '#d9e0eb';
        ctx.fillRect(px + 4 * u, py - 12 * u, 4 * u, 3 * u);
        // Eyes
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(px - 3 * u, py - 6 * u, 2 * u, 2 * u);
        ctx.fillRect(px + 1 * u, py - 6 * u, 2 * u, 2 * u);
        // Feet
        ctx.fillStyle = '#2b241d';
        ctx.fillRect(px - 4 * u, py + (4 + step) * u, 3 * u, 3 * u);
        ctx.fillRect(px + 1 * u, py + (4 - step) * u, 3 * u, 3 * u);
        break;
      }

      case 'orc': {
        // Broad-shouldered orc with horned helm, tusks & battle-axe
        ctx.fillStyle = '#2d6332';
        ctx.fillRect(px - 6 * u, py - 7 * u, 12 * u, 11 * u);
        // Helm & horns
        ctx.fillStyle = '#5c6273';
        ctx.fillRect(px - 6 * u, py - 9 * u, 12 * u, 4 * u);
        ctx.fillStyle = '#e8e4d5';
        ctx.fillRect(px - 8 * u, py - 11 * u, 3 * u, 4 * u);
        ctx.fillRect(px + 5 * u, py - 11 * u, 3 * u, 4 * u);
        // Team armor chest
        ctx.fillStyle = cfg.color;
        ctx.fillRect(px - 7 * u, py - 2 * u, 14 * u, 7 * u);
        // Tusks
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 3 * u, py - 3 * u, 2 * u, 2 * u);
        ctx.fillRect(px + 1 * u, py - 3 * u, 2 * u, 2 * u);
        // Battle-axe
        ctx.fillStyle = '#755032';
        ctx.fillRect(px + 7 * u, py - 8 * u, 2 * u, 14 * u);
        ctx.fillStyle = '#c2cad9';
        ctx.fillRect(px + 6 * u, py - 10 * u, 5 * u, 5 * u);
        // Boots
        ctx.fillStyle = '#26211c';
        ctx.fillRect(px - 5 * u, py + (5 + step) * u, 4 * u, 3 * u);
        ctx.fillRect(px + 1 * u, py + (5 - step) * u, 4 * u, 3 * u);
        break;
      }

      case 'golem': {
        // Craggy stone colossus with glowing rune core
        ctx.fillStyle = '#5a6073';
        ctx.fillRect(px - 8 * u, py - 8 * u, 16 * u, 14 * u);
        ctx.fillStyle = '#848ca3';
        ctx.fillRect(px - 6 * u, py - 10 * u, 12 * u, 8 * u);
        // Heavy fists
        ctx.fillStyle = '#474c5c';
        ctx.fillRect(px - 10 * u, py - 4 * u, 4 * u, 9 * u);
        ctx.fillRect(px + 6 * u, py - 4 * u, 4 * u, 9 * u);
        // Glowing team rune core
        ctx.fillStyle = cfg.color;
        ctx.fillRect(px - 3 * u, py - 2 * u, 6 * u, 5 * u);
        ctx.fillStyle = cfg.light;
        ctx.fillRect(px - 1 * u, py - 1 * u, 2 * u, 3 * u);
        // Glowing eyes
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(px - 3 * u, py - 8 * u, 2 * u, 2 * u);
        ctx.fillRect(px + 1 * u, py - 8 * u, 2 * u, 2 * u);
        break;
      }

      case 'wyvern': {
        // Winged drake with flapping bat wings & spiked tail
        const flap = Math.sin(animTime * 14) * 3 * u;
        ctx.fillStyle = cfg.dark;
        ctx.fillRect(px - 12 * u, py - 5 * u + flap, 6 * u, 6 * u);
        ctx.fillRect(px + 6 * u, py - 5 * u + flap, 6 * u, 6 * u);
        ctx.fillStyle = cfg.color;
        ctx.fillRect(px - 6 * u, py - 7 * u, 12 * u, 12 * u);
        ctx.fillStyle = cfg.light;
        ctx.fillRect(px - 4 * u, py - 9 * u, 8 * u, 4 * u);
        // Horns & eyes
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(px - 5 * u, py - 11 * u, 2 * u, 3 * u);
        ctx.fillRect(px + 3 * u, py - 11 * u, 2 * u, 3 * u);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 3 * u, py - 7 * u, 2 * u, 2 * u);
        ctx.fillRect(px + 1 * u, py - 7 * u, 2 * u, 2 * u);
        break;
      }

      case 'titan': {
        // Armored colossus with crested helm & greatsword
        ctx.fillStyle = '#332e47';
        ctx.fillRect(px - 8 * u, py - 8 * u, 16 * u, 15 * u);
        // Golden shoulder plates
        ctx.fillStyle = '#d4a72c';
        ctx.fillRect(px - 10 * u, py - 6 * u, 4 * u, 6 * u);
        ctx.fillRect(px + 6 * u, py - 6 * u, 4 * u, 6 * u);
        // Team chestplate
        ctx.fillStyle = cfg.color;
        ctx.fillRect(px - 6 * u, py - 5 * u, 12 * u, 8 * u);
        // Helm & visor
        ctx.fillStyle = '#8b92a8';
        ctx.fillRect(px - 5 * u, py - 11 * u, 10 * u, 6 * u);
        ctx.fillStyle = '#74e8ff';
        ctx.fillRect(px - 3 * u, py - 9 * u, 6 * u, 2 * u);
        // Greatsword
        ctx.fillStyle = '#e2e6f0';
        ctx.fillRect(px + 9 * u, py - 13 * u, 3 * u, 17 * u);
        break;
      }

      case 'dragon': {
        // APEX DRAGON (Roll 100): massive golden winged dragon
        const flap = Math.sin(animTime * 12) * 4 * u;
        ctx.fillStyle = '#9e7000';
        ctx.fillRect(px - 14 * u, py - 6 * u + flap, 8 * u, 7 * u);
        ctx.fillRect(px + 6 * u, py - 6 * u + flap, 8 * u, 7 * u);
        ctx.fillStyle = '#ffbe0b';
        ctx.fillRect(px - 7 * u, py - 9 * u, 14 * u, 15 * u);
        ctx.fillStyle = cfg.color;
        ctx.fillRect(px - 5 * u, py - 6 * u, 10 * u, 7 * u);
        // Crown horns
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(px - 6 * u, py - 13 * u, 3 * u, 5 * u);
        ctx.fillRect(px + 3 * u, py - 13 * u, 3 * u, 5 * u);
        // Glowing eyes
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 4 * u, py - 8 * u, 2 * u, 3 * u);
        ctx.fillRect(px + 2 * u, py - 8 * u, 2 * u, 3 * u);
        break;
      }
    }
  }

  // Slow frost outline
  if (slowTimer > 0) {
    ctx.strokeStyle = '#74e8ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(px - s / 2 - 2, py - s / 2 - 2, s + 4, s + 4);
  }

  // Roll badge above unit
  ctx.font = '8px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090a10';
  ctx.fillText(`${spec.roll}`, px + 1, py - s / 2 - 8);
  ctx.fillStyle = spec.roll >= 90 ? '#ffe066' : '#ffffff';
  ctx.fillText(`${spec.roll}`, px, py - s / 2 - 9);

  // HP bar when damaged
  if (unit.hp < spec.maxHp) {
    const bw = Math.max(16, s + 4);
    const pct = Math.max(0, unit.hp / spec.maxHp);
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(px - bw / 2, py - s / 2 - 6, bw, 4);
    ctx.fillStyle = cfg.color;
    ctx.fillRect(px - bw / 2, py - s / 2 - 6, Math.round(bw * pct), 3);
  }
}
