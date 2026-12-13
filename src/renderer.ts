import {
  BATTLE_DURATION,
  BUY_UNIT_COST_MULTIPLIER,
  createUnitFromRoll,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_UNIT_LEVEL,
  PLAYER_CONFIG,
  TOWER_DEFS,
  UNIT_LEVEL_NAMES,
  UNIT_TIERS,
  UNIT_UPGRADE_BASE_COST,
} from './constants';
import { ArmyRollGame } from './game';
import { buildMapCanvas } from './map';
import {
  drawBaseSprite,
  drawLandMine,
  drawLaneGold,
  drawTowerSlot,
  drawUnitSprite,
} from './sprites';
import { PlayerState } from './types';

export class GameRenderer {
  private mapCanvas: HTMLCanvasElement;

  constructor() {
    this.mapCanvas = buildMapCanvas();
  }

  public render(ctx: CanvasRenderingContext2D, game: ArmyRollGame) {
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (game.screenShake > 0) {
      const sx = Math.round((Math.random() - 0.5) * game.screenShake * 2);
      const sy = Math.round((Math.random() - 0.5) * game.screenShake * 2);
      ctx.translate(sx, sy);
    }

    // 1. Static pixel tilemap
    ctx.drawImage(this.mapCanvas, 0, 0);

    // 2. Tower slots & towers
    for (const p of game.players) {
      if (!p.joined) continue;
      for (const slot of p.towerSlots) {
        const highlighted =
          game.phase === 'PLANNING' &&
          p.alive &&
          !p.isBot &&
          !p.ready &&
          p.menuRow === slot.index + 3;
        drawTowerSlot(ctx, slot, p.id, highlighted);

        if (highlighted) {
          const range = slot.tower
            ? TOWER_DEFS[slot.tower.type].range + (slot.tower.level - 1) * 14
            : TOWER_DEFS[p.selectedTowerType].range;
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(slot.x, slot.y, range, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // 3. Corner bases
    for (const p of game.players) {
      drawBaseSprite(
        ctx,
        p.id,
        p.basePos.x,
        p.basePos.y,
        p.hp,
        p.maxHp,
        p.armor
      );
    }

    // 3b. Land Mines & Lane Gold Pickups
    for (const m of game.mines) {
      drawLandMine(ctx, m);
    }
    for (const coin of game.laneGolds) {
      drawLaneGold(ctx, coin);
    }

    // 4. Units (sorted by Y for clean 2D overlap)
    const sortedUnits = [...game.units].sort((a, b) => a.y - b.y);
    for (const u of sortedUnits) {
      drawUnitSprite(ctx, u);
    }

    // 5. Projectiles
    for (const proj of game.projectiles) {
      ctx.fillStyle = '#0c0d14';
      ctx.fillRect(
        Math.round(proj.x - proj.size / 2 - 2),
        Math.round(proj.y - proj.size / 2 - 2),
        proj.size + 4,
        proj.size + 4
      );
      ctx.fillStyle = proj.color;
      ctx.fillRect(
        Math.round(proj.x - proj.size / 2),
        Math.round(proj.y - proj.size / 2),
        proj.size,
        proj.size
      );
    }

    // 6. Particles
    for (const pt of game.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 7. Floating text
    for (const ft of game.floatingTexts) {
      ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      this.drawPixelText(ctx, ft.text, ft.x, ft.y, 11, ft.color, 'center');
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 8. Corner HUD Panels & Top Banner
    if (game.phase !== 'LOBBY') {
      this.drawTopBanner(ctx, game);
      for (const p of game.players) {
        this.drawCornerHud(ctx, game, p);
      }
    }

    // 9. Lobby or Game Over overlays
    if (game.phase === 'LOBBY') {
      this.drawLobby(ctx, game);
    } else if (game.phase === 'GAME_OVER') {
      this.drawGameOver(ctx, game);
    }
  }

  private drawTopBanner(ctx: CanvasRenderingContext2D, game: ArmyRollGame) {
    const bw = 420;
    const bh = 38;
    const bx = (GAME_WIDTH - bw) / 2;
    const by = 12;

    ctx.fillStyle = 'rgba(13, 15, 24, 0.92)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#474f70';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    let label = `ROUND ${game.round}`;
    let color = '#ffffff';
    if (game.phase === 'ROLLING') {
      label = `ROUND ${game.round} - ROLLING 1 TO 100`;
      color = '#ffe066';
    } else if (game.phase === 'PLANNING') {
      label = `ROUND ${game.round} - DECIDE (${Math.ceil(game.phaseTimer)} SECONDS)`;
      color = '#74ebb0';
    } else if (game.phase === 'BATTLE') {
      const rem = Math.max(0, Math.ceil(BATTLE_DURATION - game.battleElapsed));
      label = `ROUND ${game.round} - BATTLE (${rem} SECONDS)`;
      color = '#ff7582';
    } else if (game.phase === 'GAME_OVER') {
      label = `MATCH COMPLETE`;
      color = '#ffbe0b';
    }

    this.drawPixelText(ctx, label, GAME_WIDTH / 2, by + 24, 10, color, 'center');
  }

  private drawCornerHud(
    ctx: CanvasRenderingContext2D,
    game: ArmyRollGame,
    p: PlayerState
  ) {
    const cfg = PLAYER_CONFIG[p.id];
    const x = cfg.hudX;
    const y = cfg.hudY;
    const w = 280;
    const h = 264;

    // Panel background
    ctx.fillStyle = 'rgba(13, 15, 24, 0.94)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = p.alive ? cfg.color : '#3a3845';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    // Header bar
    ctx.fillStyle = p.alive ? cfg.dark : '#25232e';
    ctx.fillRect(x + 3, y + 3, w - 6, 28);

    const tag = p.isBot
      ? 'COMPUTER'
      : p.gamepadIndex !== null
      ? `GAMEPAD ${p.gamepadIndex + 1}`
      : 'KEYBOARD';
    this.drawPixelText(
      ctx,
      `${cfg.name}`,
      x + 8,
      y + 21,
      9,
      p.alive ? '#ffffff' : '#7a758c',
      'left'
    );
    this.drawPixelText(
      ctx,
      tag,
      x + w - 8,
      y + 21,
      8,
      p.alive ? cfg.light : '#666',
      'right'
    );

    if (!p.joined) {
      this.drawPixelText(
        ctx,
        'INACTIVE',
        x + w / 2,
        y + 135,
        12,
        '#555a70',
        'center'
      );
      return;
    }

    if (!p.alive) {
      this.drawPixelText(
        ctx,
        'ELIMINATED',
        x + w / 2,
        y + 130,
        14,
        '#e63946',
        'center'
      );
      this.drawPixelText(
        ctx,
        `TOTAL KILLS: ${p.kills}`,
        x + w / 2,
        y + 162,
        10,
        '#999',
        'center'
      );
      return;
    }

    // Health & Gold row
    this.drawPixelText(
      ctx,
      `HEALTH: ${p.hp}`,
      x + 10,
      y + 50,
      10,
      '#74ebb0',
      'left'
    );
    this.drawPixelText(
      ctx,
      `GOLD: ${p.gold}`,
      x + w - 10,
      y + 50,
      10,
      '#ffe066',
      'right'
    );

    if (game.phase === 'ROLLING') {
      this.drawPixelText(
        ctx,
        'ROLLING 1 TO 100',
        x + w / 2,
        y + 106,
        10,
        '#b8c0d9',
        'center'
      );
      ctx.fillStyle = '#1f2438';
      ctx.fillRect(x + 56, y + 124, w - 112, 58);
      ctx.strokeStyle = cfg.light;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 56, y + 124, w - 112, 58);
      this.drawPixelText(
        ctx,
        `${p.displayRoll}`,
        x + w / 2,
        y + 164,
        24,
        '#ffe066',
        'center'
      );
      return;
    }

    const rankName = UNIT_LEVEL_NAMES[p.unitLevel] ?? `LEVEL ${p.unitLevel}`;
    this.drawPixelText(
      ctx,
      `ROLL: ${p.currentRoll}  |  ARMY: ${p.garrison.length}  |  ${rankName}`,
      x + 10,
      y + 70,
      7.5,
      cfg.light,
      'left'
    );

    if (game.phase === 'PLANNING') {
      this.drawPlanningMenu(ctx, p, x, y + 78, w);
      this.drawHoverInspector(ctx, p);
    } else {
      const myUnits = game.units.filter((u) => u.owner === p.id);
      const atkCount = myUnits.filter((u) => !u.isDefending).length;
      const defCount = myUnits.filter((u) => u.isDefending).length;
      const towers = p.towerSlots.filter((s) => s.tower !== null).length;

      this.drawPixelText(
        ctx,
        `ATTACKING UNITS: ${atkCount}`,
        x + 10,
        y + 106,
        9,
        '#ff7582',
        'left'
      );
      this.drawPixelText(
        ctx,
        `DEFENDING BASE: ${defCount}`,
        x + 10,
        y + 130,
        9,
        '#7eb2ff',
        'left'
      );
      this.drawPixelText(
        ctx,
        `UNIT LEVEL: ${p.unitLevel}`,
        x + 10,
        y + 154,
        9,
        '#ffbe0b',
        'left'
      );
      this.drawPixelText(
        ctx,
        `TOWERS BUILT: ${towers} OF 4`,
        x + 10,
        y + 178,
        9,
        '#c9a26d',
        'left'
      );
      this.drawPixelText(
        ctx,
        `BASE ARMOR: ${p.armor}%`,
        x + 10,
        y + 202,
        9,
        '#7eb2ff',
        'left'
      );
      this.drawPixelText(
        ctx,
        `TOTAL KILLS: ${p.kills}`,
        x + 10,
        y + 226,
        9,
        '#ffe066',
        'left'
      );
    }
  }

  private drawPlanningMenu(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    x: number,
    y: number,
    w: number
  ) {
    if (p.ready) {
      ctx.fillStyle = '#163826';
      ctx.fillRect(x + 16, y + 28, w - 32, 92);
      ctx.strokeStyle = '#2ec46d';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 16, y + 28, w - 32, 92);
      this.drawPixelText(
        ctx,
        'DECISIONS LOCKED',
        x + w / 2,
        y + 68,
        11,
        '#74ebb0',
        'center'
      );
      this.drawPixelText(
        ctx,
        `SENDING ${p.sendCount} OF ${p.garrison.length} UNITS`,
        x + w / 2,
        y + 96,
        8,
        '#ffffff',
        'center'
      );
      return;
    }

    const rowH = 18;
    const rows: { label: string; color: string }[] = [];

    // Row 0: Send Units
    rows.push({
      label: `SEND UNITS: < ${p.sendCount} OF ${p.garrison.length} >`,
      color: '#ff9e64',
    });

    // Row 1: Buy Unit (cost = 5x unit roll)
    const buyCost = p.buyUnitRoll * BUY_UNIT_COST_MULTIPLIER;
    rows.push({
      label: `BUY UNIT < ${p.buyUnitRoll} > (${buyCost} GOLD)`,
      color: p.gold >= buyCost ? '#74ebb0' : '#7b8096',
    });

    // Row 2: Upgrade Units
    if (p.unitLevel >= MAX_UNIT_LEVEL) {
      rows.push({
        label: `RANK: ${UNIT_LEVEL_NAMES[MAX_UNIT_LEVEL]} (MAX)`,
        color: '#74ebb0',
      });
    } else {
      const nextRank = UNIT_LEVEL_NAMES[p.unitLevel + 1] ?? `LVL ${p.unitLevel + 1}`;
      const unitCost = UNIT_UPGRADE_BASE_COST * p.unitLevel;
      rows.push({
        label: `UPGRADE TO ${nextRank} (${unitCost}G)`,
        color: p.gold >= unitCost ? '#ffe066' : '#7b8096',
      });
    }

    // Rows 3..6: Tower Slots 1..4
    for (let i = 0; i < 4; i++) {
      const slot = p.towerSlots[i];
      if (!slot.tower) {
        const def = TOWER_DEFS[p.selectedTowerType];
        rows.push({
          label: `SLOT ${i + 1}: ${def.name} (${def.cost}G)`,
          color: p.gold >= def.cost ? '#d8dce8' : '#6c7085',
        });
      } else {
        const def = TOWER_DEFS[slot.tower.type];
        if (slot.tower.level >= 3) {
          rows.push({
            label: `SLOT ${i + 1}: ${def.name} MAX`,
            color: '#74ebb0',
          });
        } else {
          const upCost = def.upgradeBaseCost * slot.tower.level;
          rows.push({
            label: `SLOT ${i + 1}: ${def.name} LVL ${slot.tower.level + 1} (${upCost}G)`,
            color: p.gold >= upCost ? '#ffe066' : '#857d5e',
          });
        }
      }
    }

    // Row 7: Base Armor
    rows.push({
      label:
        p.armor >= 25
          ? `BASE ARMOR: MAX 25%`
          : `BASE ARMOR +5% (35 GOLD)`,
      color: p.armor >= 25 ? '#74ebb0' : p.gold >= 35 ? '#7eb2ff' : '#586780',
    });

    // Row 8: Ready
    rows.push({
      label: `[ LOCK IN READY ]`,
      color: '#2ec46d',
    });

    rows.forEach((row, idx) => {
      const ry = y + idx * rowH;
      const selected = p.menuRow === idx && !p.isBot;
      if (selected) {
        ctx.fillStyle = '#2a314d';
        ctx.fillRect(x + 6, ry - 2, w - 12, rowH - 2);
      }
      this.drawPixelText(
        ctx,
        (selected ? '>' : ' ') + row.label,
        x + 8,
        ry + 13,
        7.5,
        selected ? '#ffffff' : row.color,
        'left'
      );
    });

    this.drawPixelText(
      ctx,
      'A:BUY/UPGRADE  B:SELL  X:CHANGE/ALL',
      x + w / 2,
      y + 175,
      7,
      '#8890b0',
      'center'
    );
  }

  private drawHoverInspector(ctx: CanvasRenderingContext2D, p: PlayerState) {
    if (!p.alive || p.isBot || p.ready) return;

    const cfg = PLAYER_CONFIG[p.id];
    const bx = p.id === 0 || p.id === 2 ? 8 : 968;
    const by = p.id === 0 || p.id === 1 ? 279 : 363;
    const bw = 304;
    const bh = 78;

    ctx.fillStyle = 'rgba(13, 15, 24, 0.96)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);

    let title = '';
    let stats = '';
    let desc = '';

    if (p.menuRow === 0) {
      title = `SEND UNITS (${p.sendCount} ATK / ${p.garrison.length - p.sendCount} DEF)`;
      stats = `LEFT/RIGHT: ADJUST  |  X: ALL  |  Y: HALF`;
      desc = 'Sent units attack random enemies and grab lane gold. Unsent units defend your base.';
    } else if (p.menuRow === 1) {
      const spec = createUnitFromRoll(p.buyUnitRoll, p.unitLevel);
      const tierDef =
        UNIT_TIERS.find(
          (t) => p.buyUnitRoll >= t.minRoll && p.buyUnitRoll <= t.maxRoll
        ) ?? UNIT_TIERS[0];
      const rank = UNIT_LEVEL_NAMES[p.unitLevel] ?? `LVL ${p.unitLevel}`;
      title = `${spec.name} [${rank}] - ${spec.roll * BUY_UNIT_COST_MULTIPLIER} GOLD`;
      stats = `HP:${spec.maxHp}  DMG:${spec.damage}  DEF:${Math.round(spec.damageReduction * 100)}%  SPD:${spec.speed}`;
      desc = tierDef.description;
    } else if (p.menuRow === 2) {
      const currRank = UNIT_LEVEL_NAMES[p.unitLevel] ?? `LVL ${p.unitLevel}`;
      if (p.unitLevel >= MAX_UNIT_LEVEL) {
        title = `UNIT RANK: ${currRank} (MAXIMUM)`;
        stats = `BONUS: +100% HP  +100% DMG  +40% DEF`;
        desc = 'Your army has reached maximum legendary power.';
      } else {
        const nextRank = UNIT_LEVEL_NAMES[p.unitLevel + 1] ?? `LVL ${p.unitLevel + 1}`;
        title = `PROMOTE: ${currRank} -> ${nextRank}`;
        stats = `GRANTS: +25% HP  +25% DMG  +10% DEFENSE`;
        desc = `Upgrades current and future units for ${UNIT_UPGRADE_BASE_COST * p.unitLevel} GOLD.`;
      }
    } else if (p.menuRow >= 3 && p.menuRow <= 6) {
      const slot = p.towerSlots[p.menuRow - 3];
      if (!slot.tower) {
        const def = TOWER_DEFS[p.selectedTowerType];
        title = `${def.name} (${def.cost} GOLD)`;
        stats = `DMG:${def.damage}  RANGE:${def.range}  RATE:${def.fireRate}/S`;
        desc = `${def.desc}. Press Left or Right to change tower type.`;
      } else {
        const def = TOWER_DEFS[slot.tower.type];
        const dmg = Math.round(def.damage * (1 + (slot.tower.level - 1) * 0.28));
        const rng = def.range + (slot.tower.level - 1) * 14;
        title = `${def.name} (LEVEL ${slot.tower.level})`;
        stats = `DMG:${dmg}  RANGE:${rng}  A:UPGRADE  B:SELL`;
        desc = def.desc;
      }
    } else if (p.menuRow === 7) {
      title = `BASE ARMOR (CURRENT: ${p.armor}%)`;
      stats = p.armor >= 25 ? `MAXIMUM ARMOR REACHED` : `NEXT: +5% REDUCTION (35 GOLD)`;
      desc = 'Reduces incoming unit damage to your 100 HP base.';
    } else {
      title = `LOCK IN READY`;
      stats = `PRESS A OR START TO CONFIRM`;
      desc = 'Starts the battle once all players are ready.';
    }

    this.drawPixelText(ctx, title, bx + 10, by + 18, 7.5, '#ffe066', 'left');
    this.drawPixelText(ctx, stats, bx + 10, by + 35, 7, '#74ebb0', 'left');

    // Word-wrap description across 2 lines cleanly
    const maxChars = 40;
    let line1 = desc;
    let line2 = '';
    if (desc.length > maxChars) {
      const splitIdx = desc.lastIndexOf(' ', maxChars);
      const idx = splitIdx > 0 ? splitIdx : maxChars;
      line1 = desc.slice(0, idx);
      line2 = desc.slice(idx + 1);
    }
    this.drawPixelText(ctx, line1, bx + 10, by + 53, 6.5, '#d0d6eb', 'left');
    if (line2) {
      this.drawPixelText(ctx, line2, bx + 10, by + 68, 6.5, '#d0d6eb', 'left');
    }
  }

  private drawLobby(ctx: CanvasRenderingContext2D, game: ArmyRollGame) {
    ctx.fillStyle = 'rgba(9, 11, 18, 0.84)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.drawPixelText(
      ctx,
      'ARMY ROLL',
      GAME_WIDTH / 2,
      108,
      38,
      '#ffbe0b',
      'center'
    );
    this.drawPixelText(
      ctx,
      '4-PLAYER GAMEPAD PIXEL TOWER DEFENSE',
      GAME_WIDTH / 2,
      146,
      12,
      '#7eb2ff',
      'center'
    );

    const cardW = 264;
    const cardH = 180;
    const positions = [
      { x: 72, y: 196 },
      { x: 364, y: 196 },
      { x: 656, y: 196 },
      { x: 948, y: 196 },
    ];

    game.players.forEach((p, idx) => {
      const cfg = PLAYER_CONFIG[p.id];
      const pos = positions[idx];

      ctx.fillStyle = p.joined ? '#181e30' : '#10131f';
      ctx.fillRect(pos.x, pos.y, cardW, cardH);
      ctx.strokeStyle = p.joined ? cfg.color : '#32384f';
      ctx.lineWidth = 3;
      ctx.strokeRect(pos.x, pos.y, cardW, cardH);

      ctx.fillStyle = cfg.dark;
      ctx.fillRect(pos.x + 3, pos.y + 3, cardW - 6, 36);
      this.drawPixelText(
        ctx,
        cfg.name,
        pos.x + cardW / 2,
        pos.y + 26,
        10,
        '#ffffff',
        'center'
      );

      if (p.joined) {
        const status = p.isBot
          ? 'COMPUTER BOT'
          : p.gamepadIndex !== null
          ? `GAMEPAD ${p.gamepadIndex + 1}`
          : 'KEYBOARD PLAYER 1';
        this.drawPixelText(
          ctx,
          'READY',
          pos.x + cardW / 2,
          pos.y + 92,
          14,
          '#74ebb0',
          'center'
        );
        this.drawPixelText(
          ctx,
          status,
          pos.x + cardW / 2,
          pos.y + 124,
          9,
          cfg.light,
          'center'
        );
        this.drawPixelText(
          ctx,
          cfg.cornerLabel,
          pos.x + cardW / 2,
          pos.y + 150,
          8,
          '#9aa2bf',
          'center'
        );
      } else {
        this.drawPixelText(
          ctx,
          'PRESS A OR START',
          pos.x + cardW / 2,
          pos.y + 92,
          9,
          '#9aa2bf',
          'center'
        );
        this.drawPixelText(
          ctx,
          'ON CONTROLLER',
          pos.x + cardW / 2,
          pos.y + 116,
          9,
          '#69718c',
          'center'
        );
      }
    });

    const bx = 110;
    const by = 410;
    const bw = GAME_WIDTH - 220;
    const bh = 236;
    ctx.fillStyle = '#121624';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#3b4363';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);

    const lines = [
      'HOW TO PLAY',
      'PROTECT YOUR 100 HEALTH CORNER BASE. LAST PLAYER STANDING WINS!',
      'EVERY ROUND, ROLL 1 TO 100 TO GAIN AN ARMY UNIT (1 IS WEAKEST, 100 IS STRONGEST).',
      'CHOOSE HOW MANY UNITS TO SEND RANDOMLY ACROSS ALL OPPONENTS.',
      'UNSENT ROLLED UNITS STAY TO DEFEND YOUR BASE.',
      'EARN PASSIVE GOLD EVERY ROUND PLUS GOLD FROM KILLS TO UPGRADE TOWERS AND UNITS!',
      'PLAYER 1: PRESS Y (OR Q) TO ADD COMPUTER BOTS   |   PRESS START (OR ENTER) TO BEGIN',
    ];

    lines.forEach((line, i) => {
      this.drawPixelText(
        ctx,
        line,
        GAME_WIDTH / 2,
        by + 34 + i * 29,
        i === 0 ? 11 : 8.5,
        i === 0 ? '#ffe066' : i === lines.length - 1 ? '#74ebb0' : '#d0d6eb',
        'center'
      );
    });

    const pads = game.input.getConnectedPads();
    const joinedCount = game.players.filter((p) => p.joined).length;
    const footer =
      joinedCount < 2
        ? `DETECTED GAMEPADS: ${pads.length}   |   NEED AT LEAST 2 PLAYERS TO START`
        : `DETECTED GAMEPADS: ${pads.length}   |   READY TO START (${joinedCount} PLAYERS)`;
    this.drawPixelText(
      ctx,
      footer,
      GAME_WIDTH / 2,
      684,
      10,
      joinedCount >= 2 ? '#74ebb0' : '#ffbe0b',
      'center'
    );
  }

  private drawGameOver(ctx: CanvasRenderingContext2D, game: ArmyRollGame) {
    ctx.fillStyle = 'rgba(9, 11, 18, 0.86)';
    ctx.fillRect(260, 140, 760, 440);
    ctx.strokeStyle = '#ffbe0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(260, 140, 760, 440);

    const winText =
      game.winnerId !== null
        ? `${PLAYER_CONFIG[game.winnerId].name} WINS!`
        : 'DRAW!';
    const winColor =
      game.winnerId !== null ? PLAYER_CONFIG[game.winnerId].light : '#ffffff';

    this.drawPixelText(
      ctx,
      'LAST MAN STANDING',
      640,
      196,
      14,
      '#ffe066',
      'center'
    );
    this.drawPixelText(ctx, winText, 640, 248, 24, winColor, 'center');

    game.players.forEach((p, idx) => {
      const cfg = PLAYER_CONFIG[p.id];
      const ry = 304 + idx * 44;
      this.drawPixelText(
        ctx,
        `${cfg.name}   HEALTH: ${p.hp}   KILLS: ${p.kills}   DAMAGE DEALT: ${p.damageDealt}`,
        640,
        ry,
        10,
        p.alive ? '#74ebb0' : '#8e94ab',
        'center'
      );
    });

    this.drawPixelText(
      ctx,
      'PRESS A OR START ON CONTROLLER TO PLAY AGAIN',
      640,
      536,
      11,
      '#ffffff',
      'center'
    );
  }

  private drawPixelText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align: CanvasTextAlign = 'left'
  ) {
    ctx.font = `${size}px "Press Start 2P", monospace`;
    ctx.textAlign = align;
    ctx.fillStyle = '#090a10';
    ctx.fillText(text, Math.round(x) + 2, Math.round(y) + 2);
    ctx.fillStyle = color;
    ctx.fillText(text, Math.round(x), Math.round(y));
  }
}
