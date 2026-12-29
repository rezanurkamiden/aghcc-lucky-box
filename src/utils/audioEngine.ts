import type { SoundConfig, SoundKey } from '../types';

/**
 * Royalty-free Web Audio API Synthesizer + Custom Local Audio Player.
 * Works 100% offline with zero copyrighted external assets, while allowing
 * admins to upload custom MP3/WAV files for any sound slot.
 */
class GatsbyAudioEngine {
  private ctx: AudioContext | null = null;
  private config: SoundConfig = {
    muted: false,
    volume: 0.75,
    bgmEnabled: false,
    sfxEnabled: true,
    customAudio: {},
  };

  private bgmAudioEl: HTMLAudioElement | null = null;
  private bgmInterval: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public updateConfig(nextConfig: SoundConfig): void {
    const bgmChanged =
      this.config.bgmEnabled !== nextConfig.bgmEnabled ||
      this.config.muted !== nextConfig.muted ||
      this.config.customAudio.bgm !== nextConfig.customAudio.bgm;

    this.config = nextConfig;

    if (this.bgmAudioEl) {
      this.bgmAudioEl.volume = nextConfig.muted ? 0 : nextConfig.volume * 0.45;
    }

    if (bgmChanged) {
      if (nextConfig.bgmEnabled && !nextConfig.muted) {
        this.startBGM();
      } else {
        this.stopBGM();
      }
    }
  }

  private getEffectiveVolume(multiplier = 1): number {
    if (this.config.muted) return 0;
    return Math.max(0, Math.min(1, this.config.volume * multiplier));
  }

  private playCustomAudio(key: SoundKey, volumeMultiplier = 1): boolean {
    const src = this.config.customAudio[key];
    if (!src) return false;
    try {
      const audio = new Audio(src);
      audio.volume = this.getEffectiveVolume(volumeMultiplier);
      audio.play().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  public startBGM(): void {
    this.stopBGM();
    if (!this.config.bgmEnabled || this.config.muted) return;

    const customBgm = this.config.customAudio.bgm;
    if (customBgm) {
      const audio = new Audio(customBgm);
      audio.loop = true;
      audio.volume = this.getEffectiveVolume(0.45);
      audio.play().catch(() => {});
      this.bgmAudioEl = audio;
      return;
    }

    // Synthesize a warm, classy 1920s jazz chord progression (Cmaj9 -> Am7 -> Dm9 -> G13)
    const ctx = this.ensureContext();
    if (!ctx) return;

    const chords = [
      [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
      [220.0, 261.63, 329.63, 392.0], // Am7
      [293.66, 349.23, 440.0, 523.25, 659.25], // Dm9
      [196.0, 293.66, 349.23, 440.0, 493.88], // G13
    ];

    const playChord = () => {
      if (!this.config.bgmEnabled || this.config.muted) return;
      const c = this.ensureContext();
      if (!c) return;

      const chord = chords[this.bgmStep % chords.length];
      this.bgmStep++;
      const now = c.currentTime;
      const vol = this.getEffectiveVolume(0.06);

      chord.forEach((freq, i) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq * 0.5, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.35 + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now + i * 0.04);
        osc.stop(now + 2.4);
      });
    };

    playChord();
    this.bgmInterval = window.setInterval(playChord, 2400);
  }

  public stopBGM(): void {
    if (this.bgmAudioEl) {
      this.bgmAudioEl.pause();
      this.bgmAudioEl = null;
    }
    if (this.bgmInterval !== null) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  public playShuffleTick(progress = 0.5): void {
    if (!this.config.sfxEnabled || this.config.muted) return;
    if (this.config.customAudio.shuffle && progress < 0.05) {
      this.playCustomAudio('shuffle', 0.8);
      return;
    }
    if (this.config.customAudio.shuffle) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    // Pitch rises slightly in the middle of shuffle, settles down at the end
    const baseFreq = 320 + Math.sin(progress * Math.PI) * 340;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.05);

    const vol = this.getEffectiveVolume(0.18);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSelected(): void {
    if (!this.config.sfxEnabled || this.config.muted) return;
    if (this.playCustomAudio('selected', 0.9)) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    const vol = this.getEffectiveVolume(0.22);

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(vol, now + idx * 0.07 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.7);
    });
  }

  public playOpening(): void {
    if (!this.config.sfxEnabled || this.config.muted) return;
    if (this.playCustomAudio('opening', 0.9)) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.getEffectiveVolume(0.24);

    // Magical rising shimmer
    for (let i = 0; i < 8; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const freq = 350 * Math.pow(1.16, i);
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + i * 0.08 + 0.35);

      gain.gain.setValueAtTime(0.0001, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(vol * 0.65, now + i * 0.08 + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.5);
    }
  }

  public playWinner(): void {
    if (!this.config.sfxEnabled || this.config.muted) return;
    if (this.playCustomAudio('winner', 1.0)) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.getEffectiveVolume(0.26);

    // Grand Gatsby brass-like fanfare: C5 -> G5 -> E5 -> C6!
    const fanfare = [
      { freq: 523.25, time: 0, dur: 0.16 },
      { freq: 523.25, time: 0.16, dur: 0.16 },
      { freq: 659.25, time: 0.32, dur: 0.16 },
      { freq: 783.99, time: 0.48, dur: 0.22 },
      { freq: 1046.5, time: 0.7, dur: 1.1 },
    ];

    fanfare.forEach(({ freq, time, dur }) => {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + time);
      osc2.frequency.setValueAtTime(freq * 0.5, now + time);

      gain.gain.setValueAtTime(0.0001, now + time);
      gain.gain.exponentialRampToValueAtTime(vol, now + time + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + time);
      osc2.start(now + time);
      osc.stop(now + time + dur + 0.05);
      osc2.stop(now + time + dur + 0.05);
    });
  }

  public playConfetti(): void {
    if (!this.config.sfxEnabled || this.config.muted) return;
    if (this.playCustomAudio('confetti', 0.85)) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    // White noise burst pop
    const bufferSize = ctx.sampleRate * 0.2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.04));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.value = this.getEffectiveVolume(0.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playTryAgain(): void {
    if (!this.config.sfxEnabled || this.config.muted) return;
    if (this.playCustomAudio('tryAgain', 0.95)) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.getEffectiveVolume(0.24);

    // Classic playful descending "wah-wah-wah-waaaah" game-show sound
    const notes = [
      { freq: 392.0, time: 0, dur: 0.22, slideTo: 375 },
      { freq: 369.99, time: 0.24, dur: 0.22, slideTo: 352 },
      { freq: 349.23, time: 0.48, dur: 0.22, slideTo: 332 },
      { freq: 329.63, time: 0.72, dur: 0.85, slideTo: 277.18 },
    ];

    notes.forEach(({ freq, time, dur, slideTo }) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + time);
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + time + dur);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now + time);
      filter.frequency.exponentialRampToValueAtTime(480, now + time + dur);

      gain.gain.setValueAtTime(0.0001, now + time);
      gain.gain.exponentialRampToValueAtTime(vol, now + time + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + time);
      osc.stop(now + time + dur + 0.04);
    });
  }

  public playSlotStop(reelIndex = 0): void {
    if (!this.config.sfxEnabled || this.config.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.getEffectiveVolume(0.24);

    // Crisp mechanical reel lock + rising golden chime per reel
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const pitch = 220 + reelIndex * 55;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.4, now + 0.08);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }
}

export const audioEngine = new GatsbyAudioEngine();
