import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import { ArmyRollGame } from './game';
import { GameRenderer } from './renderer';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;

const game = new ArmyRollGame();
const renderer = new GameRenderer();

let lastTime = performance.now();

function loop(now: number) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  game.update(dt);
  renderer.render(ctx, game);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
