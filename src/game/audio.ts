import type { GravityDirection } from './types';

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicBuffer: AudioBuffer | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private musicLoading = false;
  private musicLoadPromise: Promise<boolean> | null = null;

  private musicStartCtxTime = 0;
  private musicOffsetSec = 0;
  private musicPlaying = false;
  private muted = false;

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.85;
        this.musicGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.7;
        this.sfxGain.connect(this.masterGain);
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public isUnlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public async loadMusic(url: string): Promise<boolean> {
    if (this.musicBuffer) return true;
    if (this.musicLoading && this.musicLoadPromise) {
      return this.musicLoadPromise;
    }

    this.musicLoading = true;
    this.musicLoadPromise = (async () => {
      try {
        // Ensure an AudioContext exists for decoding (even while suspended before user gesture)
        if (!this.ctx) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            this.ctx = new AudioCtx();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.muted ? 0 : 1;
            this.masterGain.connect(this.ctx.destination);

            this.musicGain = this.ctx.createGain();
            this.musicGain.gain.value = 0.85;
            this.musicGain.connect(this.masterGain);

            this.sfxGain = this.ctx.createGain();
            this.sfxGain.gain.value = 0.7;
            this.sfxGain.connect(this.masterGain);
          }
        }
        if (!this.ctx) return false;

        const response = await fetch(url);
        if (!response.ok) return false;
        const arrayBuffer = await response.arrayBuffer();
        this.musicBuffer = await this.ctx.decodeAudioData(arrayBuffer);
        return true;
      } catch {
        return false;
      } finally {
        this.musicLoading = false;
      }
    })();

    return this.musicLoadPromise;
  }

  public isMusicLoaded(): boolean {
    return this.musicBuffer !== null;
  }

  public getMusicDuration(): number {
    return this.musicBuffer ? this.musicBuffer.duration : 0;
  }

  public isMusicPlaying(): boolean {
    return this.musicPlaying;
  }

  public startMusic(offsetSec = 0): boolean {
    this.stopMusic();
    if (!this.ctx || !this.musicBuffer || !this.musicGain) {
      return false;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const clampedOffset = Math.max(0, Math.min(offsetSec, Math.max(0, this.musicBuffer.duration - 0.05)));
    const source = this.ctx.createBufferSource();
    source.buffer = this.musicBuffer;
    source.connect(this.musicGain);
    source.onended = () => {
      if (this.musicSource === source) {
        this.musicPlaying = false;
        this.musicSource = null;
      }
    };

    this.musicSource = source;
    this.musicOffsetSec = clampedOffset;
    this.musicStartCtxTime = this.ctx.currentTime;
    this.musicPlaying = true;
    source.start(0, clampedOffset);
    return true;
  }

  public pauseMusic(): void {
    if (!this.musicPlaying || !this.ctx) return;
    this.musicOffsetSec = this.getMusicTime();
    this.detachSource();
    this.musicPlaying = false;
  }

  public resumeMusic(): void {
    if (this.musicPlaying) return;
    if (!this.ctx || !this.musicBuffer) return;
    if (this.musicOffsetSec >= this.musicBuffer.duration) return;
    this.startMusic(this.musicOffsetSec);
  }

  public stopMusic(): void {
    this.detachSource();
    this.musicOffsetSec = 0;
    this.musicPlaying = false;
  }

  private detachSource(): void {
    if (this.musicSource) {
      this.musicSource.onended = null;
      try {
        this.musicSource.stop();
      } catch {
        // Ignore already-stopped source
      }
      try {
        this.musicSource.disconnect();
      } catch {
        // Ignore
      }
      this.musicSource = null;
    }
  }

  public getMusicTime(): number {
    if (!this.musicPlaying || !this.ctx) {
      return this.musicOffsetSec;
    }
    const elapsed = Math.max(0, this.ctx.currentTime - this.musicStartCtxTime);
    const total = this.musicOffsetSec + elapsed;
    return this.musicBuffer ? Math.min(total, this.musicBuffer.duration) : total;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 1, this.ctx.currentTime);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  // --- Gameplay & Narrative SFX (separate from main MP3 soundtrack) ---

  public playJump(gravityDir: GravityDirection): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = gravityDir === 1 ? 240 : 310;
    const endFreq = gravityDir === 1 ? 470 : 540;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.11);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playDropThrough(): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.14);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playGravitySwitch(toInverted: boolean): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const startFreq = toInverted ? 380 : 620;
    const endFreq = toInverted ? 680 : 340;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.08);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playBlocked(): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.linearRampToValueAtTime(90, now + 0.09);

    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playLand(): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.055);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playTremor(intensity = 0.5): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.45);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.7;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(130 + intensity * 90, now);

    const gain = this.ctx.createGain();
    const vol = Math.min(0.32, 0.12 + intensity * 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start(now);
    source.stop(now + 0.45);
  }

  public playCollapseImpact(): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playDeath(): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.25);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
