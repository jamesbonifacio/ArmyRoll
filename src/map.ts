import { GAME_HEIGHT, GAME_WIDTH, PLAYER_CONFIG } from './constants';
import { PlayerId, TowerSlot, Vec2 } from './types';

export const BASE_POSITIONS: Record<PlayerId, Vec2> = {
  0: { x: 356, y: 108 },
  1: { x: 924, y: 108 },
  2: { x: 356, y: 612 },
  3: { x: 924, y: 612 },
};

export const CENTER_PLAZA: Vec2 = { x: 640, y: 360 };

export function createTowerSlotsForPlayer(id: PlayerId): TowerSlot[] {
  const base = BASE_POSITIONS[id];
  const sx = id === 0 || id === 2 ? 1 : -1;
  const sy = id === 0 || id === 1 ? 1 : -1;

  const offsets: Vec2[] = [
    { x: 84 * sx, y: -28 * sy },
    { x: 84 * sx, y: 40 * sy },
    { x: -28 * sx, y: 84 * sy },
    { x: 36 * sx, y: 84 * sy },
  ];

  return offsets.map((off, index) => ({
    index,
    x: base.x + off.x,
    y: base.y + off.y,
    tower: null,
  }));
}

export function getWaypointsBetween(from: PlayerId, to: PlayerId): Vec2[] {
  const start = BASE_POSITIONS[from];
  const end = BASE_POSITIONS[to];

  const isDiagonal =
    (from === 0 && to === 3) ||
    (from === 3 && to === 0) ||
    (from === 1 && to === 2) ||
    (from === 2 && to === 1);

  if (isDiagonal) {
    const jitterX = (Math.random() - 0.5) * 26;
    const jitterY = (Math.random() - 0.5) * 26;
    return [
      { x: start.x, y: start.y },
      { x: CENTER_PLAZA.x + jitterX, y: CENTER_PLAZA.y + jitterY },
      { x: end.x, y: end.y },
    ];
  }

  const midX = (start.x + end.x) / 2 + (Math.random() - 0.5) * 16;
  const midY = (start.y + end.y) / 2 + (Math.random() - 0.5) * 16;
  return [
    { x: start.x, y: start.y },
    { x: midX, y: midY },
    { x: end.x, y: end.y },
  ];
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function isOnRoad(x: number, y: number): boolean {
  const b0 = BASE_POSITIONS[0];
  const b1 = BASE_POSITIONS[1];
  const b2 = BASE_POSITIONS[2];
  const b3 = BASE_POSITIONS[3];

  const roadWidth = 22;
  if (distToSegment(x, y, b0.x, b0.y, b1.x, b1.y) < roadWidth) return true;
  if (distToSegment(x, y, b2.x, b2.y, b3.x, b3.y) < roadWidth) return true;
  if (distToSegment(x, y, b0.x, b0.y, b2.x, b2.y) < roadWidth) return true;
  if (distToSegment(x, y, b1.x, b1.y, b3.x, b3.y) < roadWidth) return true;
  if (distToSegment(x, y, b0.x, b0.y, b3.x, b3.y) < roadWidth) return true;
  if (distToSegment(x, y, b1.x, b1.y, b2.x, b2.y) < roadWidth) return true;
  if (Math.hypot(x - CENTER_PLAZA.x, y - CENTER_PLAZA.y) < 48) return true;
  return false;
}

export function buildMapCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const cell = 6;
  const cols = Math.ceil(GAME_WIDTH / cell);
  const rows = Math.ceil(GAME_HEIGHT / cell);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * cell;
      const py = r * cell;
      const hash = ((c * 73856093) ^ (r * 19349663)) & 0xff;

      if (isOnRoad(px + 3, py + 3)) {
        const stone = hash % 5;
        if (stone === 0) ctx.fillStyle = '#4e4a59';
        else if (stone === 1) ctx.fillStyle = '#5c5769';
        else if (stone === 2) ctx.fillStyle = '#433f4d';
        else ctx.fillStyle = '#544f60';
        ctx.fillRect(px, py, cell, cell);
        if (hash % 11 === 0) {
          ctx.fillStyle = '#6b667a';
          ctx.fillRect(px + 1, py + 1, 3, 3);
        }
      } else {
        if (hash < 30) ctx.fillStyle = '#1f422b';
        else if (hash < 90) ctx.fillStyle = '#244d32';
        else if (hash < 210) ctx.fillStyle = '#295738';
        else ctx.fillStyle = '#2e613f';
        ctx.fillRect(px, py, cell, cell);

        if (hash === 17) {
          ctx.fillStyle = '#3b7a4f';
          ctx.fillRect(px + 1, py + 1, 3, 3);
        } else if (hash === 203) {
          ctx.fillStyle = '#d9c85b';
          ctx.fillRect(px + 2, py + 2, 2, 2);
        }
      }
    }
  }

  // Center Crossroads Medallion with stone rim & corner torches
  ctx.fillStyle = '#282530';
  ctx.fillRect(CENTER_PLAZA.x - 42, CENTER_PLAZA.y - 42, 84, 84);
  ctx.fillStyle = '#383442';
  ctx.fillRect(CENTER_PLAZA.x - 36, CENTER_PLAZA.y - 36, 72, 72);
  ctx.fillStyle = '#544f60';
  ctx.fillRect(CENTER_PLAZA.x - 30, CENTER_PLAZA.y - 30, 60, 60);
  ctx.fillStyle = '#6c667d';
  ctx.fillRect(CENTER_PLAZA.x - 16, CENTER_PLAZA.y - 16, 32, 32);
  ctx.fillStyle = '#8b849e';
  ctx.fillRect(CENTER_PLAZA.x - 8, CENTER_PLAZA.y - 8, 16, 16);
  ctx.fillStyle = '#d4b86a';
  ctx.fillRect(CENTER_PLAZA.x - 3, CENTER_PLAZA.y - 3, 6, 6);

  // Corner braziers on crossroads
  const braziers: Vec2[] = [
    { x: CENTER_PLAZA.x - 34, y: CENTER_PLAZA.y - 34 },
    { x: CENTER_PLAZA.x + 30, y: CENTER_PLAZA.y - 34 },
    { x: CENTER_PLAZA.x - 34, y: CENTER_PLAZA.y + 30 },
    { x: CENTER_PLAZA.x + 30, y: CENTER_PLAZA.y + 30 },
  ];
  for (const b of braziers) {
    ctx.fillStyle = '#221f29';
    ctx.fillRect(b.x - 2, b.y - 2, 8, 8);
    ctx.fillStyle = '#ff7b3d';
    ctx.fillRect(b.x, b.y, 4, 4);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(b.x + 1, b.y + 1, 2, 2);
  }

  // Decorative Pixel Ponds in outer grass quadrants
  const ponds: Vec2[] = [
    { x: 525, y: 190 },
    { x: 755, y: 190 },
    { x: 525, y: 530 },
    { x: 755, y: 530 },
  ];
  for (const p of ponds) {
    ctx.fillStyle = '#1b3624';
    ctx.fillRect(p.x - 22, p.y - 14, 44, 28);
    ctx.fillStyle = '#245d82';
    ctx.fillRect(p.x - 18, p.y - 10, 36, 20);
    ctx.fillStyle = '#3884b5';
    ctx.fillRect(p.x - 14, p.y - 6, 28, 12);
    ctx.fillStyle = '#7ec4f2';
    ctx.fillRect(p.x - 10, p.y - 4, 10, 3);
    // Lilypad
    ctx.fillStyle = '#3b8c4e';
    ctx.fillRect(p.x + 4, p.y + 1, 6, 4);
  }

  // Corner Base Courtyards with stone trim & team mosaic
  ([0, 1, 2, 3] as PlayerId[]).forEach((id) => {
    const base = BASE_POSITIONS[id];
    const cfg = PLAYER_CONFIG[id];
    ctx.fillStyle = '#25222e';
    ctx.fillRect(base.x - 46, base.y - 46, 92, 92);
    ctx.fillStyle = '#3a3545';
    ctx.fillRect(base.x - 42, base.y - 42, 84, 84);
    ctx.fillStyle = cfg.dark;
    ctx.fillRect(base.x - 36, base.y - 36, 72, 72);
    ctx.fillStyle = '#484254';
    ctx.fillRect(base.x - 30, base.y - 30, 60, 60);
    ctx.fillStyle = '#585166';
    ctx.fillRect(base.x - 24, base.y - 24, 48, 48);
  });

  // Decorative Trees
  const treeSpots: Vec2[] = [
    { x: 510, y: 38 },
    { x: 640, y: 34 },
    { x: 770, y: 38 },
    { x: 510, y: 682 },
    { x: 640, y: 686 },
    { x: 770, y: 682 },
    { x: 448, y: 318 },
    { x: 832, y: 318 },
    { x: 448, y: 402 },
    { x: 832, y: 402 },
    { x: 640, y: 204 },
    { x: 640, y: 516 },
  ];

  for (const t of treeSpots) {
    drawPixelTree(ctx, t.x, t.y);
  }

  // Battlefield Border
  ctx.strokeStyle = '#18241d';
  ctx.lineWidth = 4;
  ctx.strokeRect(290, 10, 700, 700);

  return canvas;
}

function drawPixelTree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x - 12, y + 6, 24, 10);
  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(x - 4, y, 8, 12);
  ctx.fillStyle = '#193b25';
  ctx.fillRect(x - 14, y - 14, 28, 18);
  ctx.fillStyle = '#245435';
  ctx.fillRect(x - 12, y - 18, 24, 16);
  ctx.fillStyle = '#33754a';
  ctx.fillRect(x - 8, y - 20, 16, 10);
}
