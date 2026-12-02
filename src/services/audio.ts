/**
 * RUBI MINE Audio & Haptics Engine
 *
 * Generates a real, self-contained instrumental crystal cavern soundtrack
 * (polyphonic Rhodes pad + pentatonic marimba/chime arpeggio + sub bass)
 * as a 16-bit PCM WAV Blob played via a singleton HTMLAudioElement, with
 * smooth fade-in/fade-out, autoplay gesture recovery, lifecycle pause/resume,
 * independent volume sliders (0..100), rich game SFX, and haptic pulses.
 */

export function clampVolume(value: number | undefined, fallback = 75): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function buildSoundtrackWavBytes(durationSec = 16, sampleRate = 22050): Uint8Array {
  const numSamples = Math.floor(durationSec * sampleRate);
  const dataSize = numSamples * 2; // 16-bit mono PCM
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // Standard RIFF/WAVE PCM header
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  // 4-bar D-minor / F-major / C-major / G-sus progression (4 seconds per bar, seamless loop)
  const chords = [
    { bass: 73.42, pad: [293.66, 349.23, 440.0], arp: [587.33, 698.46, 880.0, 698.46] }, // Dm
    { bass: 87.31, pad: [261.63, 349.23, 440.0], arp: [523.25, 698.46, 880.0, 1046.5] }, // F
    { bass: 65.41, pad: [261.63, 329.63, 392.0], arp: [523.25, 659.25, 783.99, 659.25] }, // C
    { bass: 98.0, pad: [293.66, 392.0, 440.0], arp: [587.33, 783.99, 880.0, 783.99] }, // Gsus2
  ];

  const barDuration = durationSec / chords.length;
  const noteStep = 0.5; // 8 notes per 4s bar

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.min(chords.length - 1, Math.floor(t / barDuration));
    const chord = chords[barIdx];
    const barT = t - barIdx * barDuration;

    // Cross-fade smoothly near chord boundaries to prevent clicks
    const barEnv =
      Math.min(1, barT / 0.12) * Math.min(1, (barDuration - barT) / 0.12);

    // Warm bass pulse
    const bassFreq = chord.bass;
    const bassEnv = 0.55 + 0.45 * Math.sin(Math.PI * 2 * (barT / 1.0));
    const bassSample =
      0.16 *
      bassEnv *
      (Math.sin(Math.PI * 2 * bassFreq * t) +
        0.25 * Math.sin(Math.PI * 2 * bassFreq * 2 * t));

    // Ethereal crystal pad chord
    let padSample = 0;
    for (let p = 0; p < chord.pad.length; p++) {
      const f = chord.pad[p];
      padSample += Math.sin(Math.PI * 2 * f * t + p * 0.6);
    }
    padSample = (padSample / chord.pad.length) * 0.14 * barEnv;

    // Plucky crystal chime arpeggio
    const stepIdx = Math.floor(barT / noteStep);
    const stepT = barT - stepIdx * noteStep;
    const arpFreq = chord.arp[stepIdx % chord.arp.length];
    const pluckEnv = Math.exp(-stepT * 7.5) * Math.min(1, stepT / 0.008);
    const arpSample =
      0.15 *
      pluckEnv *
      (Math.sin(Math.PI * 2 * arpFreq * t) +
        0.3 * Math.sin(Math.PI * 2 * arpFreq * 2 * t));

    // Loop boundary crossfade (first/last 60ms)
    const loopFade =
      Math.min(1, t / 0.06) * Math.min(1, (durationSec - t) / 0.06);

    const mixed = (bassSample + padSample + arpSample) * loopFade;
    const clamped = Math.max(-0.95, Math.min(0.95, mixed));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return new Uint8Array(buffer);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicEl: HTMLAudioElement | null = null;
  private musicBlobUrl: string | null = null;
  private musicFadeTimer: number | null = null;
  private gestureListenerAttached = false;
  private pendingPlayOnGesture = false;
  private loadError = false;

  private soundEnabled = true;
  private soundVolume = 85;
  private musicEnabled = false;
  private musicVolume = 70;
  private hapticsEnabled = true;

  configure(opts: {
    sound: boolean;
    soundVolume?: number;
    music: boolean;
    musicVolume?: number;
    haptics: boolean;
  }) {
    this.soundEnabled = opts.sound;
    this.soundVolume = clampVolume(opts.soundVolume, this.soundVolume);
    this.musicVolume = clampVolume(opts.musicVolume, this.musicVolume);
    this.hapticsEnabled = opts.haptics;

    const prevMusicEnabled = this.musicEnabled;
    this.musicEnabled = opts.music;

    if (this.musicEl) {
      this.musicEl.volume = this.musicEnabled ? this.getTargetMusicGain() : 0;
    }

    if (this.musicEnabled && this.musicVolume > 0 && (!prevMusicEnabled || (this.musicEl && this.musicEl.paused))) {
      this.startAmbientMusic();
    } else if ((!this.musicEnabled || this.musicVolume <= 0) && this.musicEl && !this.musicEl.paused) {
      this.stopAmbientMusic();
    }
  }

  isMusicPlaying(): boolean {
    return Boolean(this.musicEl && !this.musicEl.paused && this.musicEnabled && this.musicVolume > 0);
  }

  hasMusicLoadError(): boolean {
    return this.loadError;
  }

  private getTargetMusicGain(): number {
    return Math.max(0, Math.min(1, (this.musicVolume / 100) * 0.45));
  }

  private getSfxMultiplier(): number {
    return Math.max(0, Math.min(1, this.soundVolume / 100));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureMusicElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.musicEl) return this.musicEl;

    try {
      if (!this.musicBlobUrl) {
        const bytes = buildSoundtrackWavBytes(16, 22050);
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' });
        this.musicBlobUrl = URL.createObjectURL(blob);
      }

      const audio = new Audio(this.musicBlobUrl);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;

      audio.addEventListener('error', () => {
        this.loadError = true;
      });
      audio.addEventListener('canplaythrough', () => {
        this.loadError = false;
      });

      this.musicEl = audio;
      return audio;
    } catch {
      this.loadError = true;
      return null;
    }
  }

  private attachUnlockGestureListener() {
    if (typeof window === 'undefined' || this.gestureListenerAttached) return;
    this.gestureListenerAttached = true;

    const unlock = () => {
      if (this.pendingPlayOnGesture && this.musicEnabled) {
        this.pendingPlayOnGesture = false;
        this.startAmbientMusic();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private clearFadeTimer() {
    if (this.musicFadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicFadeTimer);
      this.musicFadeTimer = null;
    }
  }

  private fadeVolumeTo(target: number, durationMs: number, onDone?: () => void) {
    const audio = this.musicEl;
    if (!audio || typeof window === 'undefined') {
      onDone?.();
      return;
    }
    this.clearFadeTimer();
    const startVol = audio.volume;
    const steps = Math.max(1, Math.round(durationMs / 30));
    let current = 0;
    this.musicFadeTimer = window.setInterval(() => {
      current++;
      const progress = Math.min(1, current / steps);
      try {
        audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * progress));
      } catch {
        // Ignore volume assignment error
      }
      if (progress >= 1) {
        this.clearFadeTimer();
        onDone?.();
      }
    }, 30);
  }

  startAmbientMusic() {
    if (!this.musicEnabled || this.musicVolume <= 0) return;
    const audio = this.ensureMusicElement();
    if (!audio) return;

    this.attachUnlockGestureListener();

    // Prevent restarting or double-playing if already playing
    if (!audio.paused) {
      this.fadeVolumeTo(this.getTargetMusicGain(), 300);
      return;
    }

    try {
      audio.volume = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.pendingPlayOnGesture = false;
            this.fadeVolumeTo(this.getTargetMusicGain(), 450);
          })
          .catch(() => {
            // Autoplay blocked by browser policy; start cleanly on first user interaction
            this.pendingPlayOnGesture = true;
          });
      } else {
        this.fadeVolumeTo(this.getTargetMusicGain(), 450);
      }
    } catch {
      this.pendingPlayOnGesture = true;
    }
  }

  pauseAmbientMusic(immediate = false) {
    if (!this.musicEl || this.musicEl.paused) return;
    const el = this.musicEl;
    if (immediate) {
      this.clearFadeTimer();
      try {
        el.volume = 0;
        el.pause();
      } catch {
        // Ignore pause error
      }
      return;
    }
    this.fadeVolumeTo(0, 200, () => {
      try {
        el.pause();
      } catch {
        // Ignore pause error
      }
    });
  }

  stopAmbientMusic() {
    this.pendingPlayOnGesture = false;
    if (!this.musicEl) return;
    const el = this.musicEl;
    this.fadeVolumeTo(0, 220, () => {
      try {
        if (!this.musicEnabled) {
          el.pause();
        }
      } catch {
        // Ignore cleanup errors
      }
    });
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    baseVolume = 0.08,
    delay = 0
  ) {
    if (!this.soundEnabled || this.soundVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const vol = Math.max(0.0001, baseVolume * this.getSfxMultiplier());
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore disconnect errors on already-closed context
      }
    };
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  vibrate(pattern: number | number[]) {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  playStep(stepIndex = 0, rootHz = 330) {
    const ratios = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.782, 2.0];
    const clampedRoot = Math.max(220, Math.min(440, rootHz));
    const freq = clampedRoot * ratios[stepIndex % ratios.length];
    this.playTone(freq, 0.08, 'triangle', 0.055);
  }

  playIceBreak() {
    // Crisp high crystalline shatter cascade
    this.playTone(1396.91, 0.09, 'triangle', 0.085, 0);
    this.playTone(1760.0, 0.11, 'sine', 0.09, 0.04);
    this.playTone(2093.0, 0.14, 'sine', 0.08, 0.08);
    this.playTone(1046.5, 0.2, 'triangle', 0.075, 0.11);
    this.vibrate([18, 22, 28]);
  }

  playChainCut() {
    // Metallic blade slice + heavy steel ring
    this.playTone(880, 0.07, 'sawtooth', 0.07, 0);
    this.playTone(1318.51, 0.11, 'triangle', 0.085, 0.045);
    this.playTone(220, 0.18, 'triangle', 0.09, 0.08);
    this.vibrate([26, 20, 22]);
  }

  playLavaCool() {
    // Deep volcanic hiss settling into a harmonic chord
    this.playTone(196, 0.18, 'sine', 0.08, 0);
    this.playTone(293.66, 0.22, 'triangle', 0.075, 0.06);
    this.playTone(440, 0.24, 'sine', 0.07, 0.12);
    this.vibrate(24);
  }

  playChestOpen() {
    // Gleaming golden treasure arpeggio
    const notes = [659.25, 783.99, 987.77, 1318.51, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, 'sine', 0.085, idx * 0.055);
    });
    this.vibrate([16, 20, 24]);
  }

  playChapterUnlock(rootHz = 329.63) {
    const base = Math.max(220, Math.min(440, rootHz));
    const triad = [base, base * 1.25, base * 1.5, base * 2, base * 2.5];
    triad.forEach((freq, idx) => {
      this.playTone(freq, 0.38, idx % 2 === 0 ? 'triangle' : 'sine', 0.095, idx * 0.085);
    });
    this.vibrate([30, 35, 45]);
  }

  playPairConnected() {
    this.playTone(523.25, 0.14, 'sine', 0.1, 0);
    this.playTone(659.25, 0.16, 'sine', 0.1, 0.06);
    this.playTone(783.99, 0.22, 'triangle', 0.09, 0.12);
    this.vibrate(20);
  }

  playInvalid() {
    this.playTone(165, 0.12, 'sawtooth', 0.055, 0);
    this.playTone(130, 0.15, 'sawtooth', 0.055, 0.07);
    this.vibrate([22, 30, 22]);
  }

  playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.3, 'triangle', 0.11, i * 0.09);
    });
    this.vibrate([30, 45, 40]);
  }

  playCoinCollect() {
    this.playTone(987.77, 0.09, 'sine', 0.08, 0);
    this.playTone(1318.51, 0.2, 'sine', 0.09, 0.07);
    this.vibrate(14);
  }

  playRewardCollect() {
    this.playTone(587.33, 0.12, 'triangle', 0.09, 0);
    this.playTone(880.0, 0.15, 'sine', 0.09, 0.08);
    this.playTone(1174.66, 0.24, 'triangle', 0.1, 0.16);
    this.vibrate([18, 25, 22]);
  }

  playAchievementUnlock() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this.playTone(n, 0.24, 'sine', 0.095, i * 0.07);
    });
    this.vibrate([20, 30, 25]);
  }

  playCrystalFusion() {
    // Rising luminous harmonic sweep as tiles converge into the central Ruby Crystal
    const freqs = [392.0, 493.88, 587.33, 783.99];
    freqs.forEach((f, idx) => {
      this.playTone(f, 0.36, 'sine', 0.065, idx * 0.14);
    });
  }

  playRubyBlast() {
    // Deep warm thump + crisp ruby crystal shimmer burst + subtle haptic punch
    this.playTone(110, 0.24, 'triangle', 0.13, 0);
    this.playTone(82.41, 0.3, 'sine', 0.12, 0.02);
    this.playTone(1046.5, 0.22, 'sine', 0.09, 0.03);
    this.playTone(1318.51, 0.26, 'triangle', 0.085, 0.06);
    this.playTone(1567.98, 0.32, 'sine', 0.08, 0.1);
    this.vibrate([32, 24, 48]);
  }

  playStarUnlock(starIndex: 1 | 2 | 3) {
    const baseFreq = starIndex === 1 ? 659.25 : starIndex === 2 ? 783.99 : 1046.5;
    this.playTone(baseFreq, 0.2, 'triangle', 0.095, 0);
    this.playTone(baseFreq * 1.5, 0.28, 'sine', 0.085, 0.05);
    if (starIndex === 3) {
      this.playTone(1567.98, 0.36, 'sine', 0.085, 0.11);
      this.vibrate([20, 22, 30]);
    } else {
      this.vibrate(14);
    }
  }

  playButtonClick() {
    this.playTone(480, 0.045, 'sine', 0.045, 0);
    this.vibrate(8);
  }
}

export const soundEngine = new SoundEngine();
