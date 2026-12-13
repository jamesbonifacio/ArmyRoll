class RetroAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    slideTo?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, slideTo),
        now + duration
      );
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playMove() {
    this.tone(440, 0.04, 'square', 0.05);
  }

  public playConfirm() {
    this.tone(523, 0.06, 'square', 0.07);
    setTimeout(() => this.tone(784, 0.08, 'square', 0.07), 45);
  }

  public playError() {
    this.tone(180, 0.1, 'sawtooth', 0.07, 110);
  }

  public playRollTick() {
    this.tone(300 + Math.random() * 250, 0.03, 'triangle', 0.05);
  }

  public playRollLand(roll: number) {
    if (roll >= 90) {
      this.tone(523, 0.08, 'square', 0.09);
      setTimeout(() => this.tone(659, 0.08, 'square', 0.09), 70);
      setTimeout(() => this.tone(1046, 0.16, 'square', 0.09), 140);
    } else if (roll >= 50) {
      this.tone(440, 0.07, 'square', 0.07);
      setTimeout(() => this.tone(660, 0.1, 'square', 0.07), 65);
    } else {
      this.tone(330, 0.08, 'triangle', 0.07, 260);
    }
  }

  public playShoot(kind: 'arrow' | 'cannon' | 'frost' | 'arcane') {
    if (kind === 'arrow') this.tone(680, 0.04, 'triangle', 0.03, 380);
    else if (kind === 'cannon') this.tone(140, 0.12, 'sawtooth', 0.06, 45);
    else if (kind === 'frost') this.tone(920, 0.07, 'sine', 0.04, 520);
    else this.tone(780, 0.09, 'square', 0.04, 1180);
  }

  public playKill() {
    this.tone(880, 0.05, 'square', 0.05);
    setTimeout(() => this.tone(1320, 0.07, 'square', 0.05), 40);
  }

  public playBaseHit() {
    this.tone(110, 0.16, 'sawtooth', 0.09, 55);
  }

  public playVictory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, 0.14, 'square', 0.08), idx * 110);
    });
  }
}

export const sfx = new RetroAudio();
