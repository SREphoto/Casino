import { useF1BankStore } from '../../store/f1BankStore';

type WorldSoundKind = 'click' | 'door' | 'vault' | 'portal' | 'openGame';

class WorldAudioEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (useF1BankStore.getState().muted) return null;
    if (typeof window === 'undefined') return null;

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

  public play(kind: WorldSoundKind) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (kind) {
      case 'click':
        this.tone(ctx, 560, 340, 0.05, 'triangle', 0.08, now);
        break;
      case 'door':
        this.tone(ctx, 640, 880, 0.12, 'sine', 0.05, now);
        this.tone(ctx, 880, 1180, 0.16, 'sine', 0.04, now + 0.08);
        break;
      case 'vault':
        this.tone(ctx, 880, 1320, 0.1, 'sine', 0.07, now);
        this.tone(ctx, 1320, 1760, 0.18, 'triangle', 0.07, now + 0.08);
        break;
      case 'portal':
        this.tone(ctx, 260, 520, 0.16, 'sine', 0.07, now);
        this.tone(ctx, 520, 780, 0.22, 'triangle', 0.06, now + 0.1);
        break;
      case 'openGame':
        [523.25, 659.25, 783.99].forEach((f, idx) => {
          this.tone(ctx, f, f * 1.02, 0.14, 'triangle', 0.07, now + idx * 0.055);
        });
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number
  ) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // Ignore scheduling edge cases
    }
  }
}

export const worldAudio = new WorldAudioEngine();
