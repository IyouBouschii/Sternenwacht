class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.08,
    freqEnd?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playClick(): void {
    this.playTone(520, 0.06, 'sine', 0.05, 680);
  }

  playHit(isCrit = false): void {
    if (isCrit) {
      this.playTone(220, 0.18, 'sawtooth', 0.11, 75);
      setTimeout(() => this.playTone(880, 0.12, 'triangle', 0.07, 440), 35);
    } else {
      this.playTone(170, 0.11, 'square', 0.08, 65);
    }
  }

  playHeal(): void {
    this.playTone(440, 0.16, 'sine', 0.07, 660);
    setTimeout(() => this.playTone(660, 0.18, 'sine', 0.06, 880), 80);
  }

  playCraft(): void {
    this.playTone(320, 0.1, 'triangle', 0.08, 480);
    setTimeout(() => this.playTone(640, 0.18, 'sine', 0.08, 960), 90);
  }

  playVictory(): void {
    [440, 554, 659, 880].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.07), idx * 95);
    });
  }

  playDefeat(): void {
    [320, 260, 190].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.24, 'sawtooth', 0.07, f * 0.7), idx * 140);
    });
  }
}

export const soundFx = new SoundEngine();
