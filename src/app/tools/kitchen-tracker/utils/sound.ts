export const SOUND_STORAGE_KEY = 'taze_tazye_sound_enabled_v1';

export const isSoundEnabled = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY);
    if (saved !== null) {
      return saved === 'true';
    }
  } catch {}
  return true;
};

export const setSoundEnabled = (enabled: boolean): void => {
  sound.setEnabled(enabled);
};

/**
 * Lightweight Web Audio Synthesizer for UI feedback (barcode scan beep, success sound)
 */
class SoundEffects {
  private ctx: AudioContext | null = null;
  private enabled: boolean = isSoundEnabled();
  private activeNodes: Array<{ osc: OscillatorNode; gain: GainNode }> = [];

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
      } catch {}
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private stopCurrent() {
    this.activeNodes.forEach(({ osc, gain }) => {
      try {
        osc.stop();
        osc.disconnect();
        gain.disconnect();
      } catch {}
    });
    this.activeNodes = [];
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Classic supermarket barcode beep (1800Hz, 80ms)
   */
  playBarcodeBeep(force: boolean = false) {
    if (!this.enabled && !force) return;
    try {
      this.stopCurrent();
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1800, now);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);

      this.activeNodes.push({ osc, gain });
    } catch {
      // Ignore audio restriction errors
    }
  }

  /**
   * Positive success chime for adding item or completing shopping item (C5 - E5 - G5)
   */
  playSuccessChime(force: boolean = false) {
    if (!this.enabled && !force) return;
    try {
      this.stopCurrent();
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = now + index * 0.06;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.linearRampToValueAtTime(0.001, startTime + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.2);

        this.activeNodes.push({ osc, gain });
      });
    } catch {
      // Ignore
    }
  }

  /**
   * Subtle click / tap sound
   */
  playClick(force: boolean = false) {
    if (!this.enabled && !force) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.03);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.035);
    } catch {}
  }

  /**
   * Attention chime for expiry warnings & test notifications
   */
  playAlertChime(force: boolean = false) {
    if (!this.enabled && !force) return;
    try {
      this.stopCurrent();
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [440, 659.25, 880]; // A4, E5, A5 triangle chord

      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = now + index * 0.08;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.linearRampToValueAtTime(0.001, startTime + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.24);

        this.activeNodes.push({ osc, gain });
      });
    } catch {
      // Ignore
    }
  }
}

export const sound = new SoundEffects();

