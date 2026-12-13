import { PadInput, PlayerId } from './types';

interface RepeatState {
  held: boolean;
  timer: number;
}

const EMPTY_INPUT: PadInput = {
  up: false,
  down: false,
  left: false,
  right: false,
  confirm: false,
  cancel: false,
  alt: false,
  special: false,
  lb: false,
  rb: false,
  start: false,
};

export class InputManager {
  private prevPadButtons: Map<number, boolean[]> = new Map();
  private prevPadDirs: Map<number, Record<'up' | 'down' | 'left' | 'right', RepeatState>> =
    new Map();
  private keysDown: Set<string> = new Set();
  private keysJustPressed: Set<string> = new Set();

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (!this.keysDown.has(e.code)) {
        this.keysJustPressed.add(e.code);
      }
      this.keysDown.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });
  }

  public endFrame() {
    this.keysJustPressed.clear();
  }

  public getConnectedPads(): Gamepad[] {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const result: Gamepad[] = [];
    for (const p of pads) {
      if (p && p.connected) {
        result.push(p);
      }
    }
    return result;
  }

  /**
   * Returns any gamepad index that just pressed Confirm (A) or Start.
   * Used in Lobby so players can press A on any controller to join.
   */
  public pollJoinRequests(assignedIndices: Set<number>): number[] {
    const pads = this.getConnectedPads();
    const joiners: number[] = [];

    for (const pad of pads) {
      if (assignedIndices.has(pad.index)) continue;
      const prev = this.prevPadButtons.get(pad.index) ?? [];
      const aPressed = Boolean(pad.buttons[0]?.pressed) && !prev[0];
      const startPressed = Boolean(pad.buttons[9]?.pressed) && !prev[9];
      if (aPressed || startPressed) {
        joiners.push(pad.index);
      }
    }
    return joiners;
  }

  public pollPlayerInput(
    playerId: PlayerId,
    gamepadIndex: number | null,
    dt: number
  ): PadInput {
    const out: PadInput = { ...EMPTY_INPUT };

    // 1. Poll assigned physical gamepad
    if (gamepadIndex !== null) {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[gamepadIndex];
      if (pad && pad.connected) {
        const prev = this.prevPadButtons.get(pad.index) ?? [];
        const curr = pad.buttons.map((b) => Boolean(b?.pressed));

        const just = (idx: number) => curr[idx] && !prev[idx];

        out.confirm = just(0);
        out.cancel = just(1);
        out.alt = just(2);
        out.special = just(3);
        out.lb = just(4);
        out.rb = just(5);
        out.start = just(9);

        const axX = pad.axes[0] ?? 0;
        const axY = pad.axes[1] ?? 0;
        const rawUp = Boolean(curr[12]) || axY < -0.5;
        const rawDown = Boolean(curr[13]) || axY > 0.5;
        const rawLeft = Boolean(curr[14]) || axX < -0.5;
        const rawRight = Boolean(curr[15]) || axX > 0.5;

        let dirs = this.prevPadDirs.get(pad.index);
        if (!dirs) {
          dirs = {
            up: { held: false, timer: 0 },
            down: { held: false, timer: 0 },
            left: { held: false, timer: 0 },
            right: { held: false, timer: 0 },
          };
          this.prevPadDirs.set(pad.index, dirs);
        }

        out.up = this.stepRepeat(dirs.up, rawUp, dt);
        out.down = this.stepRepeat(dirs.down, rawDown, dt);
        out.left = this.stepRepeat(dirs.left, rawLeft, dt);
        out.right = this.stepRepeat(dirs.right, rawRight, dt);

        this.prevPadButtons.set(pad.index, curr);
      }
    }

    // 2. Keyboard fallback for P1 (for quick local testing when fewer gamepads are attached)
    if (playerId === 0) {
      if (this.keysJustPressed.has('KeyW') || this.keysJustPressed.has('ArrowUp'))
        out.up = true;
      if (this.keysJustPressed.has('KeyS') || this.keysJustPressed.has('ArrowDown'))
        out.down = true;
      if (this.keysJustPressed.has('KeyA') || this.keysJustPressed.has('ArrowLeft'))
        out.left = true;
      if (this.keysJustPressed.has('KeyD') || this.keysJustPressed.has('ArrowRight'))
        out.right = true;
      if (this.keysJustPressed.has('Space') || this.keysJustPressed.has('KeyJ'))
        out.confirm = true;
      if (this.keysJustPressed.has('KeyK') || this.keysJustPressed.has('Backspace'))
        out.cancel = true;
      if (this.keysJustPressed.has('KeyE') || this.keysJustPressed.has('KeyU'))
        out.alt = true;
      if (this.keysJustPressed.has('KeyQ') || this.keysJustPressed.has('KeyI'))
        out.special = true;
      if (this.keysJustPressed.has('Enter')) out.start = true;
    }

    return out;
  }

  /**
   * Snapshot button states for all unassigned pads so edge detection stays accurate.
   */
  public syncUnassignedPads(assignedIndices: Set<number>) {
    const pads = this.getConnectedPads();
    for (const pad of pads) {
      if (assignedIndices.has(pad.index)) continue;
      this.prevPadButtons.set(
        pad.index,
        pad.buttons.map((b) => Boolean(b?.pressed))
      );
    }
  }

  private stepRepeat(state: RepeatState, rawHeld: boolean, dt: number): boolean {
    if (!rawHeld) {
      state.held = false;
      state.timer = 0;
      return false;
    }
    if (!state.held) {
      state.held = true;
      state.timer = 0.28; // initial repeat delay
      return true;
    }
    state.timer -= dt;
    if (state.timer <= 0) {
      state.timer = 0.11; // repeat interval
      return true;
    }
    return false;
  }
}
