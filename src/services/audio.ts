import { ChessTheme } from '../types/chess';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.7;
  private profile: ChessTheme['soundProfile'] = 'classic';

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  configure(enabled: boolean, volume: number, profile: ChessTheme['soundProfile']) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.profile = profile;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.25,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel * this.volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration: number, filterFreq: number, gainLevel = 0.16, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.8, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  move() {
    switch (this.profile) {
      case 'cyber':
        this.playTone(460, 240, 0.09, 'sine', 0.18);
        this.playTone(920, 620, 0.05, 'triangle', 0.08);
        break;
      case 'crystal':
        this.playTone(1040, 880, 0.14, 'sine', 0.14);
        this.playNoiseBurst(0.05, 2800, 0.06);
        break;
      case 'stone':
        this.playNoiseBurst(0.09, 680, 0.22);
        this.playTone(150, 75, 0.09, 'triangle', 0.24);
        break;
      case 'heavy':
        this.playNoiseBurst(0.08, 920, 0.18);
        this.playTone(190, 90, 0.11, 'sine', 0.26);
        break;
      default:
        this.playNoiseBurst(0.06, 1300, 0.15);
        this.playTone(260, 120, 0.07, 'triangle', 0.18);
    }
  }

  capture() {
    switch (this.profile) {
      case 'cyber':
        this.playTone(620, 120, 0.16, 'sawtooth', 0.18);
        this.playNoiseBurst(0.1, 1800, 0.15);
        break;
      case 'crystal':
        this.playTone(1420, 580, 0.18, 'triangle', 0.16);
        this.playNoiseBurst(0.09, 3200, 0.12);
        break;
      default:
        this.playNoiseBurst(0.12, 950, 0.28);
        this.playTone(220, 68, 0.14, 'triangle', 0.28);
    }
  }

  castle() {
    this.move();
    setTimeout(() => this.move(), 120);
  }

  check() {
    this.playTone(587.33, 587.33, 0.14, 'triangle', 0.2);
    this.playTone(880, 880, 0.24, 'triangle', 0.22, 0.09);
  }

  promote() {
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.18, 0);
    this.playTone(659.25, 659.25, 0.1, 'triangle', 0.18, 0.08);
    this.playTone(783.99, 783.99, 0.12, 'triangle', 0.2, 0.16);
    this.playTone(1046.5, 1046.5, 0.3, 'sine', 0.22, 0.24);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, i === 3 ? 0.55 : 0.16, 'triangle', 0.2, i * 0.11);
    });
  }

  defeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, n * 0.98, i === 3 ? 0.5 : 0.18, 'sine', 0.2, i * 0.14);
    });
  }

  click() {
    this.playTone(640, 480, 0.04, 'sine', 0.07);
  }

  achievement() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.28, 'sine', 0.16, i * 0.08);
    });
  }
}

export const soundEngine = new SoundEngine();
