import { sfx } from './audio';
import {
  BATTLE_DURATION,
  BUY_UNIT_COST_MULTIPLIER,
  createUnitFromRoll,
  LANE_LOOT_BASE,
  LANE_LOOT_INCREMENT,
  MAX_UNIT_LEVEL,
  PASSIVE_GOLD_PER_ROUND,
  PLANNING_DURATION,
  PLAYER_CONFIG,
  ROLL_DURATION,
  STARTING_GOLD,
  STARTING_HP,
  TOWER_DEFS,
  TOWER_ORDER,
  UNIT_UPGRADE_BASE_COST,
} from './constants';
import { InputManager } from './input';
import {
  BASE_POSITIONS,
  createTowerSlotsForPlayer,
  getWaypointsBetween,
} from './map';
import {
  ArmyUnit,
  FloatingText,
  GamePhase,
  LandMine,
  LaneGold,
  PadInput,
  Particle,
  PlayerId,
  PlayerState,
  Projectile,
  TowerType,
} from './types';

export class ArmyRollGame {
  public phase: GamePhase = 'LOBBY';
  public round = 0;
  public phaseTimer = 0;
  public battleElapsed = 0;
  public players: PlayerState[] = [];
  public units: ArmyUnit[] = [];
  public mines: LandMine[] = [];
  public laneGolds: LaneGold[] = [];
  public projectiles: Projectile[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public winnerId: PlayerId | null = null;
  public screenShake = 0;

  private nextUnitId = 1;
  private nextMineId = 1;
  private nextGoldId = 1;
  private laneLootValues: number[] = [
    LANE_LOOT_BASE,
    LANE_LOOT_BASE,
    LANE_LOOT_BASE,
    LANE_LOOT_BASE,
    LANE_LOOT_BASE,
  ];
  private rollSoundTimer = 0;
  public input = new InputManager();

  constructor() {
    this.initPlayers();
  }

  public initPlayers() {
    this.players = ([0, 1, 2, 3] as PlayerId[]).map((id) => ({
      id,
      name: PLAYER_CONFIG[id].name,
      joined: false,
      isBot: false,
      gamepadIndex: null,
      alive: true,
      hp: STARTING_HP,
      maxHp: STARTING_HP,
      armor: 0,
      gold: STARTING_GOLD,
      kills: 0,
      damageDealt: 0,
      currentRoll: 1,
      displayRoll: 1,
      unitLevel: 1,
      buyUnitRoll: 25,
      garrison: [],
      sendCount: 0,
      basePos: { ...BASE_POSITIONS[id] },
      towerSlots: createTowerSlotsForPlayer(id),
      menuRow: 0,
      selectedTowerType: 'arrow',
      ready: false,
      botTimer: 0,
    }));
    this.units = [];
    this.mines = [];
    this.laneGolds = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.round = 0;
    this.winnerId = null;
  }

  public resetMatchKeepingLobby() {
    const lobbySnapshot = this.players.map((p) => ({
      joined: p.joined,
      isBot: p.isBot,
      gamepadIndex: p.gamepadIndex,
    }));
    this.initPlayers();
    this.players.forEach((p, idx) => {
      p.joined = lobbySnapshot[idx].joined;
      p.isBot = lobbySnapshot[idx].isBot;
      p.gamepadIndex = lobbySnapshot[idx].gamepadIndex;
    });
    this.startMatch();
  }

  public startMatch() {
    const joinedCount = this.players.filter((p) => p.joined).length;
    if (joinedCount < 2) {
      sfx.playError();
      return;
    }

    for (const p of this.players) {
      if (!p.joined) {
        p.alive = false;
        p.hp = 0;
        continue;
      }
      p.alive = true;
      p.hp = STARTING_HP;
      p.armor = 0;
      p.gold = STARTING_GOLD;
      p.kills = 0;
      p.damageDealt = 0;
      p.unitLevel = 1;
      p.buyUnitRoll = 25;
      p.garrison = [];
      p.sendCount = 0;
      p.towerSlots = createTowerSlotsForPlayer(p.id);
      p.ready = false;
    }
    this.round = 0;
    this.winnerId = null;
    this.laneLootValues = [
      LANE_LOOT_BASE,
      LANE_LOOT_BASE,
      LANE_LOOT_BASE,
      LANE_LOOT_BASE,
      LANE_LOOT_BASE,
    ];
    this.beginNextRound();
  }

  private beginNextRound() {
    this.round += 1;
    this.phase = 'ROLLING';
    this.phaseTimer = ROLL_DURATION;
    this.rollSoundTimer = 0;

    for (const p of this.players) {
      if (!p.alive) continue;
      p.currentRoll = Math.floor(Math.random() * 100) + 1;
      p.displayRoll = Math.floor(Math.random() * 100) + 1;
      p.ready = false;
      p.menuRow = 0;

      // Passive gold every round
      p.gold += PASSIVE_GOLD_PER_ROUND;
      this.addFloatingText(
        p.basePos.x,
        p.basePos.y - 68,
        `+${PASSIVE_GOLD_PER_ROUND} GOLD`,
        '#ffe066'
      );
    }
  }

  private finishRolling() {
    for (const p of this.players) {
      if (!p.alive) continue;
      p.displayRoll = p.currentRoll;
      const spec = createUnitFromRoll(p.currentRoll, p.unitLevel);
      p.garrison.push(spec);
      p.sendCount = Math.ceil(p.garrison.length / 2);
      p.botTimer = 0.6 + Math.random() * 0.9;

      this.addFloatingText(
        p.basePos.x,
        p.basePos.y - 68,
        `ROLL ${p.currentRoll}: ${spec.name}`,
        PLAYER_CONFIG[p.id].light
      );
    }
    sfx.playRollLand(
      Math.max(...this.players.filter((p) => p.alive).map((p) => p.currentRoll))
    );
    this.phase = 'PLANNING';
    this.phaseTimer = PLANNING_DURATION;
    this.syncGarrisonDefendersPreview();
  }

  /**
   * Keeps your rolled units visibly stationed around your base during Planning.
   */
  private syncGarrisonDefendersPreview() {
    this.units = [];
    for (const p of this.players) {
      if (!p.alive) continue;
      p.garrison.forEach((spec, idx) => {
        const angle = (idx / Math.max(1, p.garrison.length)) * Math.PI * 2;
        const radius = 58 + (idx % 2) * 20;
        this.units.push({
          id: this.nextUnitId++,
          owner: p.id,
          targetPlayer: null,
          spec,
          hp: spec.maxHp,
          x: p.basePos.x + Math.cos(angle) * radius,
          y: p.basePos.y + Math.sin(angle) * radius,
          waypoints: [],
          waypointIndex: 0,
          attackTimer: 0,
          mineTimer: 1.5,
          slowTimer: 0,
          hitFlash: 0,
          animTime: idx * 0.3,
          isDefending: true,
          homeAngle: angle,
        });
      });
    }
  }

  private startBattle() {
    this.phase = 'BATTLE';
    this.battleElapsed = 0;
    this.units = [];
    this.mines = [];
    this.laneGolds = [
      { id: this.nextGoldId++, spotIndex: 0, x: 640, y: 108, amount: this.laneLootValues[0], animTime: 0 },
      { id: this.nextGoldId++, spotIndex: 1, x: 640, y: 612, amount: this.laneLootValues[1], animTime: 0.7 },
      { id: this.nextGoldId++, spotIndex: 2, x: 356, y: 360, amount: this.laneLootValues[2], animTime: 1.4 },
      { id: this.nextGoldId++, spotIndex: 3, x: 924, y: 360, amount: this.laneLootValues[3], animTime: 2.1 },
      { id: this.nextGoldId++, spotIndex: 4, x: 640, y: 360, amount: this.laneLootValues[4], animTime: 0.3 },
    ];
    this.projectiles = [];

    const livingIds = this.players.filter((p) => p.alive).map((p) => p.id);

    for (const p of this.players) {
      if (!p.alive) continue;

      const opponents = livingIds.filter((id) => id !== p.id);
      const sendCount = Math.max(0, Math.min(p.sendCount, p.garrison.length));

      const sorted = [...p.garrison].sort((a, b) => b.roll - a.roll);
      const toSend = sorted.slice(0, sendCount);
      const toDefend = sorted.slice(sendCount);

      p.garrison = [];

      // Spawn attacking units aimed randomly across all living opponents
      toSend.forEach((spec, idx) => {
        if (opponents.length === 0) return;
        const target = opponents[Math.floor(Math.random() * opponents.length)];
        const waypoints = getWaypointsBetween(p.id, target);
        const startPos = waypoints[0];
        const nextPos = waypoints[1] ?? startPos;
        const dirX = nextPos.x - startPos.x;
        const dirY = nextPos.y - startPos.y;
        const dirLen = Math.max(1, Math.hypot(dirX, dirY));
        const forwardOffset = 34;
        const spreadAngle = (idx / Math.max(1, toSend.length)) * Math.PI * 2;
        const spreadDist = 10 + (idx % 3) * 10;

        this.units.push({
          id: this.nextUnitId++,
          owner: p.id,
          targetPlayer: target,
          spec,
          hp: spec.maxHp,
          x:
            startPos.x +
            (dirX / dirLen) * forwardOffset +
            Math.cos(spreadAngle) * spreadDist,
          y:
            startPos.y +
            (dirY / dirLen) * forwardOffset +
            Math.sin(spreadAngle) * spreadDist,
          waypoints,
          waypointIndex: 1,
          attackTimer: Math.random() * 0.3,
          mineTimer: 1.5 + Math.random() * 1.5,
          slowTimer: 0,
          hitFlash: 0,
          animTime: idx * 0.25,
          isDefending: false,
          homeAngle: 0,
        });
      });

      // Spawn unsent rolled units as base defenders
      toDefend.forEach((spec, idx) => {
        const angle = (idx / Math.max(1, toDefend.length)) * Math.PI * 2;
        const radius = 58 + (idx % 2) * 20;
        this.units.push({
          id: this.nextUnitId++,
          owner: p.id,
          targetPlayer: null,
          spec,
          hp: spec.maxHp,
          x: p.basePos.x + Math.cos(angle) * radius,
          y: p.basePos.y + Math.sin(angle) * radius,
          waypoints: [],
          waypointIndex: 0,
          attackTimer: 0,
          mineTimer: 1.2 + Math.random() * 1.5,
          slowTimer: 0,
          hitFlash: 0,
          animTime: idx * 0.3,
          isDefending: true,
          homeAngle: angle,
        });
      });
    }
  }

  public update(dt: number) {
    const clampedDt = Math.min(dt, 0.05);
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - clampedDt * 24);
    }

    this.updateParticles(clampedDt);
    this.updateFloatingTexts(clampedDt);

    if (this.phase === 'LOBBY') {
      this.updateLobby(clampedDt);
    } else if (this.phase === 'ROLLING') {
      this.updateRolling(clampedDt);
    } else if (this.phase === 'PLANNING') {
      this.updatePlanning(clampedDt);
    } else if (this.phase === 'BATTLE') {
      this.updateBattle(clampedDt);
    } else if (this.phase === 'GAME_OVER') {
      this.updateGameOver(clampedDt);
    }

    this.input.endFrame();
  }

  private updateLobby(dt: number) {
    const assigned = new Set<number>();
    for (const p of this.players) {
      if (p.gamepadIndex !== null) assigned.add(p.gamepadIndex);
    }

    const joiners = this.input.pollJoinRequests(assigned);
    for (const padIdx of joiners) {
      const openSlot = this.players.find((p) => !p.joined || p.isBot);
      if (openSlot) {
        openSlot.joined = true;
        openSlot.isBot = false;
        openSlot.gamepadIndex = padIdx;
        assigned.add(padIdx);
        sfx.playConfirm();
      }
    }

    for (const p of this.players) {
      if (p.isBot) continue;
      const pad = this.input.pollPlayerInput(p.id, p.gamepadIndex, dt);

      if (!p.joined && p.id === 0 && (pad.confirm || pad.start)) {
        p.joined = true;
        p.isBot = false;
        sfx.playConfirm();
        continue;
      }

      if (!p.joined) continue;

      if (pad.special && p.id === 0) {
        const empty = this.players.find((o) => !o.joined);
        if (empty) {
          empty.joined = true;
          empty.isBot = true;
          sfx.playMove();
        } else {
          const bots = this.players.filter((o) => o.isBot);
          if (bots.length > 0) {
            const last = bots[bots.length - 1];
            last.joined = false;
            last.isBot = false;
            sfx.playMove();
          }
        }
      }

      if (pad.cancel && p.gamepadIndex !== null) {
        p.joined = false;
        p.gamepadIndex = null;
        sfx.playError();
      }

      if (pad.start) {
        sfx.playConfirm();
        this.startMatch();
        break;
      }
    }

    this.input.syncUnassignedPads(assigned);
  }

  private updateRolling(dt: number) {
    this.phaseTimer -= dt;
    this.rollSoundTimer -= dt;

    if (this.rollSoundTimer <= 0) {
      this.rollSoundTimer = 0.09;
      sfx.playRollTick();
      for (const p of this.players) {
        if (p.alive) {
          p.displayRoll = Math.floor(Math.random() * 100) + 1;
        }
      }
    }

    if (this.phaseTimer <= 0) {
      this.finishRolling();
    }
  }

  private updatePlanning(dt: number) {
    this.phaseTimer -= dt;

    // Gentle idle animation for stationed defenders during planning
    for (const u of this.units) {
      u.animTime += dt * 0.6;
    }

    for (const p of this.players) {
      if (!p.alive) continue;

      if (p.isBot) {
        this.updateBotPlanning(p, dt);
        continue;
      }

      if (p.ready) {
        const pad = this.input.pollPlayerInput(p.id, p.gamepadIndex, dt);
        if (pad.cancel) {
          p.ready = false;
          sfx.playMove();
        }
        continue;
      }

      const pad = this.input.pollPlayerInput(p.id, p.gamepadIndex, dt);
      this.handlePlayerPlanningInput(p, pad);
    }

    const allLivingReady = this.players
      .filter((p) => p.alive)
      .every((p) => p.ready);

    if (allLivingReady || this.phaseTimer <= 0) {
      this.startBattle();
    }
  }

  private handlePlayerPlanningInput(p: PlayerState, pad: PadInput) {
    // 0: Send Units, 1: Buy Unit, 2: Upgrade Units, 3..6: Tower Slots 1..4, 7: Base Armor, 8: Ready
    const totalRows = 9;

    if (pad.up) {
      p.menuRow = (p.menuRow + totalRows - 1) % totalRows;
      sfx.playMove();
    }
    if (pad.down) {
      p.menuRow = (p.menuRow + 1) % totalRows;
      sfx.playMove();
    }

    if (pad.start) {
      p.ready = true;
      sfx.playConfirm();
      return;
    }

    if (p.menuRow === 0) {
      if (pad.left || pad.lb) {
        p.sendCount = Math.max(0, p.sendCount - 1);
        sfx.playMove();
      }
      if (pad.right || pad.rb) {
        p.sendCount = Math.min(p.garrison.length, p.sendCount + 1);
        sfx.playMove();
      }
      if (pad.alt) {
        p.sendCount = p.garrison.length;
        sfx.playMove();
      }
      if (pad.special) {
        p.sendCount = Math.ceil(p.garrison.length / 2);
        sfx.playMove();
      }
      if (pad.confirm) {
        p.menuRow = 1;
        sfx.playMove();
      }
    } else if (p.menuRow === 1) {
      // Buy Unit (cost = buyUnitRoll gold, 1..100)
      if (pad.left) {
        p.buyUnitRoll = Math.max(1, p.buyUnitRoll - 5);
        sfx.playMove();
      }
      if (pad.right) {
        p.buyUnitRoll = Math.min(100, p.buyUnitRoll + 5);
        sfx.playMove();
      }
      if (pad.lb) {
        p.buyUnitRoll = Math.max(1, p.buyUnitRoll - 1);
        sfx.playMove();
      }
      if (pad.rb) {
        p.buyUnitRoll = Math.min(100, p.buyUnitRoll + 1);
        sfx.playMove();
      }
      if (pad.alt) {
        p.buyUnitRoll = 100;
        sfx.playMove();
      }
      if (pad.special) {
        p.buyUnitRoll = 50;
        sfx.playMove();
      }
      if (pad.confirm) {
        this.tryBuyUnit(p);
      }
    } else if (p.menuRow === 2) {
      if (pad.confirm) {
        this.tryUpgradeUnits(p);
      }
    } else if (p.menuRow >= 3 && p.menuRow <= 6) {
      const slot = p.towerSlots[p.menuRow - 3];
      if (!slot.tower) {
        if (pad.left || pad.lb) {
          const idx = TOWER_ORDER.indexOf(p.selectedTowerType);
          p.selectedTowerType =
            TOWER_ORDER[(idx + TOWER_ORDER.length - 1) % TOWER_ORDER.length];
          sfx.playMove();
        }
        if (pad.right || pad.rb || pad.alt) {
          const idx = TOWER_ORDER.indexOf(p.selectedTowerType);
          p.selectedTowerType = TOWER_ORDER[(idx + 1) % TOWER_ORDER.length];
          sfx.playMove();
        }
        if (pad.confirm) {
          this.tryBuildTower(p, slot.index, p.selectedTowerType);
        }
      } else {
        if (pad.confirm) {
          this.tryUpgradeTower(p, slot.index);
        } else if (pad.cancel) {
          this.sellTower(p, slot.index);
        }
      }
    } else if (p.menuRow === 7) {
      if (pad.confirm) {
        this.tryUpgradeArmor(p);
      }
    } else if (p.menuRow === 8) {
      if (pad.confirm) {
        p.ready = true;
        sfx.playConfirm();
      }
    }
  }

  private tryBuyUnit(p: PlayerState): boolean {
    const cost = p.buyUnitRoll * BUY_UNIT_COST_MULTIPLIER;
    if (p.gold < cost) {
      sfx.playError();
      return false;
    }
    p.gold -= cost;
    const spec = createUnitFromRoll(p.buyUnitRoll, p.unitLevel);
    p.garrison.push(spec);
    this.syncGarrisonDefendersPreview();

    sfx.playConfirm();
    this.addFloatingText(
      p.basePos.x,
      p.basePos.y - 54,
      `BOUGHT ${spec.name} (${spec.roll})`,
      '#74ebb0'
    );
    return true;
  }

  private tryUpgradeUnits(p: PlayerState): boolean {
    if (p.unitLevel >= MAX_UNIT_LEVEL) {
      sfx.playError();
      return false;
    }
    const cost = UNIT_UPGRADE_BASE_COST * p.unitLevel;
    if (p.gold < cost) {
      sfx.playError();
      return false;
    }
    p.gold -= cost;
    p.unitLevel += 1;
    // Upgrade existing garrison units immediately
    p.garrison = p.garrison.map((u) => createUnitFromRoll(u.roll, p.unitLevel));
    this.syncGarrisonDefendersPreview();

    sfx.playConfirm();
    this.addFloatingText(
      p.basePos.x,
      p.basePos.y - 54,
      `UNITS LEVEL ${p.unitLevel}: +HP +DMG +DEF!`,
      '#ffbe0b'
    );
    return true;
  }

  private tryBuildTower(
    p: PlayerState,
    slotIndex: number,
    type: TowerType
  ): boolean {
    const slot = p.towerSlots[slotIndex];
    if (!slot || slot.tower) return false;
    const cost = TOWER_DEFS[type].cost;
    if (p.gold < cost) {
      sfx.playError();
      return false;
    }
    p.gold -= cost;
    slot.tower = {
      type,
      level: 1,
      cooldown: 0,
      angle: 0,
      recoil: 0,
    };
    sfx.playConfirm();
    this.addFloatingText(slot.x, slot.y - 24, `-${cost} GOLD`, '#ffe066');
    return true;
  }

  private tryUpgradeTower(p: PlayerState, slotIndex: number): boolean {
    const slot = p.towerSlots[slotIndex];
    if (!slot || !slot.tower) return false;
    if (slot.tower.level >= 3) {
      sfx.playError();
      return false;
    }
    const def = TOWER_DEFS[slot.tower.type];
    const cost = def.upgradeBaseCost * slot.tower.level;
    if (p.gold < cost) {
      sfx.playError();
      return false;
    }
    p.gold -= cost;
    slot.tower.level += 1;
    sfx.playConfirm();
    this.addFloatingText(
      slot.x,
      slot.y - 24,
      `LEVEL ${slot.tower.level}!`,
      '#74ebb0'
    );
    return true;
  }

  private sellTower(p: PlayerState, slotIndex: number) {
    const slot = p.towerSlots[slotIndex];
    if (!slot || !slot.tower) return;
    const def = TOWER_DEFS[slot.tower.type];
    let invested = def.cost;
    if (slot.tower.level >= 2) invested += def.upgradeBaseCost;
    if (slot.tower.level >= 3) invested += def.upgradeBaseCost * 2;
    const refund = Math.round(invested * 0.7);
    p.gold += refund;
    slot.tower = null;
    sfx.playMove();
    this.addFloatingText(slot.x, slot.y - 24, `+${refund} GOLD`, '#ffe066');
  }

  private tryUpgradeArmor(p: PlayerState): boolean {
    if (p.armor >= 25) {
      sfx.playError();
      return false;
    }
    const cost = 35;
    if (p.gold < cost) {
      sfx.playError();
      return false;
    }
    p.gold -= cost;
    p.armor += 5;
    sfx.playConfirm();
    this.addFloatingText(
      p.basePos.x,
      p.basePos.y - 48,
      `ARMOR ${p.armor}%`,
      '#7eb2ff'
    );
    return true;
  }

  private updateBotPlanning(p: PlayerState, dt: number) {
    if (p.ready) return;
    p.botTimer -= dt;
    if (p.botTimer > 0) return;

    const unitUpgradeCost = UNIT_UPGRADE_BASE_COST * p.unitLevel;
    const emptySlot = p.towerSlots.find((s) => !s.tower);
    if (emptySlot) {
      const choices: TowerType[] = ['arrow', 'cannon', 'frost', 'arcane'];
      const pick = choices[Math.floor(Math.random() * choices.length)];
      if (p.gold >= TOWER_DEFS[pick].cost) {
        this.tryBuildTower(p, emptySlot.index, pick);
      }
    } else if (p.unitLevel < MAX_UNIT_LEVEL && p.gold >= unitUpgradeCost) {
      this.tryUpgradeUnits(p);
    } else {
      const upgradable = p.towerSlots.find((s) => s.tower && s.tower.level < 3);
      if (upgradable && upgradable.tower) {
        this.tryUpgradeTower(p, upgradable.index);
      } else if (p.armor < 30 && p.gold >= 35) {
        this.tryUpgradeArmor(p);
      }
    }

    if (p.garrison.length > 0) {
      const ratio = 0.4 + Math.random() * 0.6;
      p.sendCount = Math.max(1, Math.round(p.garrison.length * ratio));
    } else {
      p.sendCount = 0;
    }

    p.ready = true;
  }

  private updateBattle(dt: number) {
    this.battleElapsed += dt;

    // 1. Update Towers
    for (const p of this.players) {
      if (!p.alive) continue;
      for (const slot of p.towerSlots) {
        const tower = slot.tower;
        if (!tower) continue;

        tower.recoil = Math.max(0, tower.recoil - dt * 5);
        tower.cooldown -= dt;

        const def = TOWER_DEFS[tower.type];
        const range = def.range + (tower.level - 1) * 14;
        const dmg = Math.round(def.damage * (1 + (tower.level - 1) * 0.28));
        const rate = def.fireRate * (1 + (tower.level - 1) * 0.1);

        let bestTarget: ArmyUnit | null = null;
        let bestDist = range;
        for (const u of this.units) {
          if (u.hp <= 0 || u.owner === p.id) continue;
          const d = Math.hypot(u.x - slot.x, u.y - slot.y);
          if (d <= bestDist) {
            bestDist = d;
            bestTarget = u;
          }
        }

        if (bestTarget) {
          tower.angle = Math.atan2(
            bestTarget.y - slot.y,
            bestTarget.x - slot.x
          );
          if (tower.cooldown <= 0) {
            tower.cooldown = 1 / rate;
            tower.recoil = 1;
            const speed = tower.type === 'cannon' ? 350 : 480;
            const dx = bestTarget.x - slot.x;
            const dy = bestTarget.y - slot.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            this.projectiles.push({
              owner: p.id,
              x: slot.x,
              y: slot.y,
              vx: (dx / len) * speed,
              vy: (dy / len) * speed,
              speed,
              damage: dmg,
              splashRadius: def.splash,
              slowDuration: def.slow,
              color: def.projColor,
              size: tower.type === 'cannon' ? 8 : 6,
              targetId: bestTarget.id,
              life: 1.5,
            });
            sfx.playShoot(tower.type);
          }
        }
      }
    }

    // 2. Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;

      const target = this.units.find((u) => u.id === proj.targetId && u.hp > 0);
      if (target) {
        const dx = target.x - proj.x;
        const dy = target.y - proj.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1) {
          proj.vx = (dx / dist) * proj.speed;
          proj.vy = (dy / dist) * proj.speed;
        }
      }

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      let hitUnit: ArmyUnit | null = null;
      for (const u of this.units) {
        if (u.hp <= 0 || u.owner === proj.owner) continue;
        if (
          Math.hypot(u.x - proj.x, u.y - proj.y) <=
          u.spec.size * 0.55 + proj.size
        ) {
          hitUnit = u;
          break;
        }
      }

      if (hitUnit || proj.life <= 0) {
        if (hitUnit) {
          if (proj.splashRadius > 0) {
            for (const u of this.units) {
              if (u.hp <= 0 || u.owner === proj.owner) continue;
              if (
                Math.hypot(u.x - proj.x, u.y - proj.y) <= proj.splashRadius
              ) {
                this.damageUnit(u, proj.damage, proj.owner, proj.slowDuration);
              }
            }
            this.spawnParticles(proj.x, proj.y, proj.color, 10);
          } else {
            this.damageUnit(hitUnit, proj.damage, proj.owner, proj.slowDuration);
            this.spawnParticles(proj.x, proj.y, proj.color, 5);
          }
        }
        this.projectiles.splice(i, 1);
      }
    }

    // 3. Update Units & Special Abilities (Mines, Ranged, Berserker, Separation)
    for (const u of this.units) {
      if (u.hp <= 0) continue;
      u.animTime += dt;
      u.hitFlash = Math.max(0, u.hitFlash - dt);
      u.slowTimer = Math.max(0, u.slowTimer - dt);
      u.attackTimer = Math.max(0, u.attackTimer - dt);

      // Goblin Sapper lays explosive mines periodically
      if (u.spec.tier === 'goblin') {
        u.mineTimer -= dt;
        if (u.mineTimer <= 0 && this.mines.length < 24) {
          u.mineTimer = 3.4;
          this.mines.push({
            id: this.nextMineId++,
            owner: u.owner,
            x: u.x,
            y: u.y,
            damage: Math.round(18 + u.spec.roll * 0.45),
            radius: 42,
            life: 16,
          });
        }
      }

      const moveSpeed = u.slowTimer > 0 ? u.spec.speed * 0.52 : u.spec.speed;

      const engageRange = u.isDefending
        ? Math.max(118, u.spec.range + 20)
        : u.spec.range + 24;
      let enemy: ArmyUnit | null = null;
      let enemyDist = engageRange;

      for (const other of this.units) {
        if (other.hp <= 0 || other.owner === u.owner) continue;
        const d = Math.hypot(other.x - u.x, other.y - u.y);
        if (d <= enemyDist) {
          enemyDist = d;
          enemy = other;
        }
      }

      if (enemy) {
        if (enemyDist <= u.spec.range + enemy.spec.size * 0.45) {
          if (u.attackTimer <= 0) {
            u.attackTimer = u.spec.attackCooldown;
            const unitDmg =
              u.spec.tier === 'orc'
                ? Math.round(u.spec.damage * 1.35)
                : u.spec.damage;

            if (u.spec.tier === 'wyvern' || u.spec.tier === 'dragon') {
              // Ranged fireball projectile
              const dx = enemy.x - u.x;
              const dy = enemy.y - u.y;
              const len = Math.max(1, Math.hypot(dx, dy));
              this.projectiles.push({
                owner: u.owner,
                x: u.x,
                y: u.y,
                vx: (dx / len) * 340,
                vy: (dy / len) * 340,
                speed: 340,
                damage: unitDmg,
                splashRadius: u.spec.tier === 'dragon' ? 32 : 0,
                slowDuration: 0,
                color: u.spec.tier === 'dragon' ? '#ffbe0b' : '#ff7b3d',
                size: u.spec.tier === 'dragon' ? 7 : 5,
                targetId: enemy.id,
                life: 0.9,
              });
            } else {
              this.damageUnit(enemy, unitDmg, u.owner, 0);
              this.spawnParticles(enemy.x, enemy.y, '#ffffff', 4);
            }
          }
        } else {
          const dx = enemy.x - u.x;
          const dy = enemy.y - u.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          u.x += (dx / len) * moveSpeed * dt;
          u.y += (dy / len) * moveSpeed * dt;
        }
      } else if (u.isDefending) {
        u.homeAngle += dt * 0.65;
        const ownerBase = this.players[u.owner].basePos;
        const tx = ownerBase.x + Math.cos(u.homeAngle) * 62;
        const ty = ownerBase.y + Math.sin(u.homeAngle) * 62;
        const dx = tx - u.x;
        const dy = ty - u.y;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          u.x += (dx / d) * moveSpeed * dt;
          u.y += (dy / d) * moveSpeed * dt;
        }
      } else if (u.targetPlayer !== null) {
        if (!this.players[u.targetPlayer].alive) {
          const livingOpps = this.players.filter(
            (p) => p.alive && p.id !== u.owner
          );
          if (livingOpps.length === 0) {
            u.hp = 0;
            continue;
          }
          const newTarget =
            livingOpps[Math.floor(Math.random() * livingOpps.length)].id;
          u.targetPlayer = newTarget;
          u.waypoints = [
            { x: u.x, y: u.y },
            this.players[newTarget].basePos,
          ];
          u.waypointIndex = 1;
        }

        const wp = u.waypoints[u.waypointIndex];
        if (wp) {
          const dx = wp.x - u.x;
          const dy = wp.y - u.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= 12) {
            u.waypointIndex += 1;
          } else {
            u.x += (dx / dist) * moveSpeed * dt;
            u.y += (dy / dist) * moveSpeed * dt;
          }
        }

        const targetBase = this.players[u.targetPlayer];
        if (
          Math.hypot(targetBase.basePos.x - u.x, targetBase.basePos.y - u.y) <=
          36
        ) {
          const siegeMult = u.spec.tier === 'titan' ? 1.5 : 1.0;
          const rawDmg = Math.max(2, Math.round(u.spec.damage * siegeMult));
          const mitigated = Math.max(
            1,
            Math.round(rawDmg * (1 - targetBase.armor / 100))
          );
          targetBase.hp = Math.max(0, targetBase.hp - mitigated);
          this.players[u.owner].damageDealt += mitigated;

          this.screenShake = 6;
          sfx.playBaseHit();
          this.spawnParticles(
            targetBase.basePos.x,
            targetBase.basePos.y,
            PLAYER_CONFIG[u.owner].color,
            14
          );
          this.addFloatingText(
            targetBase.basePos.x,
            targetBase.basePos.y - 40,
            `-${mitigated} HEALTH`,
            '#ff5964'
          );

          u.hp = 0;

          if (targetBase.hp <= 0 && targetBase.alive) {
            this.eliminatePlayer(targetBase);
          }
        }
      }
    }

    // 3b. Gentle same-team separation (attackers with attackers, defenders with defenders)
    for (let i = 0; i < this.units.length; i++) {
      const a = this.units[i];
      if (a.hp <= 0) continue;
      for (let j = i + 1; j < this.units.length; j++) {
        const b = this.units[j];
        if (b.hp <= 0 || a.owner !== b.owner || a.isDefending !== b.isDefending)
          continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minSep = (a.spec.size + b.spec.size) * 0.55 + 4;
        if (dist < minSep) {
          const nx = dist > 0.01 ? dx / dist : Math.cos(i * 1.7);
          const ny = dist > 0.01 ? dy / dist : Math.sin(i * 1.7);
          const push = (minSep - dist) * 0.3;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }

    // 3d. Lane Gold Pickups (incentivizes sending units out onto lanes)
    for (let i = this.laneGolds.length - 1; i >= 0; i--) {
      const coin = this.laneGolds[i];
      coin.animTime += dt;
      const collector = this.units.find(
        (u) =>
          u.hp > 0 &&
          !u.isDefending &&
          Math.hypot(u.x - coin.x, u.y - coin.y) <= 26
      );
      if (collector) {
        const owner = this.players[collector.owner];
        if (owner && owner.alive) {
          owner.gold += coin.amount;
          this.addFloatingText(
            coin.x,
            coin.y - 16,
            `+${coin.amount} GOLD`,
            '#ffe066'
          );
          this.spawnParticles(coin.x, coin.y, '#ffe066', 10);
          sfx.playKill();
        }
        this.laneLootValues[coin.spotIndex] = LANE_LOOT_BASE;
        this.laneGolds.splice(i, 1);
      }
    }

    // 3c. Update & detonate Land Mines
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.mines.splice(i, 1);
        continue;
      }
      const triggered = this.units.some(
        (u) =>
          u.hp > 0 &&
          u.owner !== m.owner &&
          Math.hypot(u.x - m.x, u.y - m.y) <= 20
      );
      if (triggered) {
        for (const u of this.units) {
          if (u.hp > 0 && u.owner !== m.owner) {
            if (Math.hypot(u.x - m.x, u.y - m.y) <= m.radius) {
              this.damageUnit(u, m.damage, m.owner, 0);
            }
          }
        }
        this.spawnParticles(m.x, m.y, '#ff7b3d', 12);
        this.addFloatingText(m.x, m.y - 12, 'BOOM!', '#ff7b3d');
        sfx.playBaseHit();
        this.mines.splice(i, 1);
      }
    }

    this.units = this.units.filter((u) => u.hp > 0);

    const alivePlayers = this.players.filter((p) => p.alive);
    if (alivePlayers.length <= 1) {
      this.winnerId = alivePlayers.length === 1 ? alivePlayers[0].id : null;
      this.phase = 'GAME_OVER';
      sfx.playVictory();
      return;
    }

    const attackersRemaining = this.units.some((u) => !u.isDefending);
    if (
      (!attackersRemaining && this.battleElapsed > 0.8) ||
      this.battleElapsed >= BATTLE_DURATION
    ) {
      for (const u of this.units) {
        if (this.players[u.owner].alive) {
          this.players[u.owner].garrison.push(u.spec);
        }
      }
      // Unclaimed lane loot increases by +50 gold for the next round
      for (const coin of this.laneGolds) {
        this.laneLootValues[coin.spotIndex] += LANE_LOOT_INCREMENT;
      }
      this.units = [];
      this.mines = [];
      this.laneGolds = [];
      this.projectiles = [];
      this.beginNextRound();
    }
  }

  private damageUnit(
    unit: ArmyUnit,
    amount: number,
    attackerId: PlayerId,
    slowDuration: number
  ) {
    if (unit.hp <= 0) return;
    const reduced = Math.max(
      1,
      Math.round(amount * (1 - unit.spec.damageReduction))
    );
    unit.hp -= reduced;
    unit.hitFlash = 0.08;
    if (slowDuration > 0) {
      unit.slowTimer = Math.max(unit.slowTimer, slowDuration);
    }

    if (unit.hp <= 0) {
      const killer = this.players[attackerId];
      if (killer && killer.alive) {
        killer.gold += unit.spec.bounty;
        killer.kills += 1;
        this.addFloatingText(
          unit.x,
          unit.y - 16,
          `+${unit.spec.bounty} GOLD`,
          '#ffe066'
        );
      }
      sfx.playKill();
      this.spawnParticles(
        unit.x,
        unit.y,
        PLAYER_CONFIG[unit.owner].color,
        9
      );
    }
  }

  private eliminatePlayer(player: PlayerState) {
    player.alive = false;
    player.garrison = [];
    this.units = this.units.filter((u) => u.owner !== player.id);
    this.spawnParticles(player.basePos.x, player.basePos.y, '#ffbe0b', 28);
    this.addFloatingText(
      player.basePos.x,
      player.basePos.y - 54,
      `${player.name} ELIMINATED!`,
      '#ff5964'
    );
  }

  private updateGameOver(dt: number) {
    for (const p of this.players) {
      if (p.isBot) continue;
      const pad = this.input.pollPlayerInput(p.id, p.gamepadIndex, dt);
      if (pad.confirm || pad.start) {
        sfx.playConfirm();
        this.resetMatchKeepingLobby();
        return;
      }
    }
  }

  private spawnParticles(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 130;
      const life = 0.25 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: Math.random() > 0.5 ? 4 : 6,
        life,
        maxLife: life,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 26 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }
}
