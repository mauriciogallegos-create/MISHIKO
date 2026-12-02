// Generador de música ambiental japonesa Lo-Fi / Zen (100% Web Audio API, sin archivos externos)
class AmbientMusicPlayer {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private playing = false;
  private step = 0;

  // Escala pentatónica japonesa Hirajoshi / Yo relajante (Do, Re, Fa, Sol, La)
  private readonly notes = [261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46];
  private readonly pattern = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 6, 5, 4, 2, 1, 0];

  public isPlaying(): boolean {
    return this.playing;
  }

  public start(): void {
    if (this.playing || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.playing = true;
      this.playNextNote();
      this.timerId = window.setInterval(() => this.playNextNote(), 650);
    } catch {
      this.playing = false;
    }
  }

  public stop(): void {
    this.playing = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
    } else {
      this.start();
    }
    return this.playing;
  }

  private playNextNote(): void {
    if (!this.playing || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const idx = this.pattern[this.step % this.pattern.length];
      const freq = this.notes[idx];
      this.step += 1;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.95);
    } catch {
      // ignore audio glitch
    }
  }

  public playPurchaseMelody(): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, i) => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime + i * 0.09;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.48);
      });
    } catch {
      // ignore audio error
    }
  }
}

export const ambientMusic = new AmbientMusicPlayer();
