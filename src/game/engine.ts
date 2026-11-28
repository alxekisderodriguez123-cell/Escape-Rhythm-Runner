import { GameAudio } from './audio';
import { evaluateBeatSync } from './beatmap';
import { Camera } from './camera';
import { TouchGestureController } from './controls';
import {
  attemptDropThrough,
  attemptGravitySwitch,
  attemptJump,
  checkHazardCollision,
  createInitialPlayer,
  stepFallingRocks,
  stepPlayerPhysics,
} from './physics';
import { renderPlayer } from './player';
import { renderWorldBackdrop, renderWorldForeground } from './scenarios';
import { creatureSprites } from './sprites';
import { worldAssets } from './worldAssets';
import {
  GAME_CONFIG,
  type BeatRingEffect,
  type DebugSnapshot,
  type DustParticle,
  type GamePhase,
  type GestureEvent,
  type GestureType,
  type PlayerState,
  type TouchVisualTrace,
  type WorldDefinition,
} from './types';
import { createWorld1Instance } from './world1';

export class GameEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly camera: Camera;
  private readonly audio: GameAudio;
  private readonly controls: TouchGestureController;
  private readonly onDebugUpdate: (snapshot: DebugSnapshot) => void;

  private world: WorldDefinition;
  private player: PlayerState;
  private particles: DustParticle[] = [];
  private beatRings: BeatRingEffect[] = [];
  private touchTraces: TouchVisualTrace[] = [];

  private phase: GamePhase = 'INTRO_HOME';
  private phaseTimer = 0;
  private waitingForAudioStart = false;
  private externalIntroActive = true;
  private suppressTapUntil = 0;
  private introTremorCooldown = 0;

  private shakeTimer = 0;
  private shakeDuration = 0;
  private shakeIntensity = 0;
  private fireIntensityBoost = 0;
  private lightPulseAlpha = 0;
  private darknessAlpha = 0;
  private impactFlashAlpha = 0;
  private currentBeatPhase = 0;

  private onBeatCount = 0;
  private lastActionOnBeat = false;

  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private dpr = 1;
  private lastFrameTime = 0;
  private accumulator = 0;
  private elapsedTime = 0;
  private debugEmitTimer = 0;

  private fpsCounter = 60;
  private fpsFrames = 0;
  private fpsTimer = 0;

  private lastGesture: GestureType | null = null;
  private lastOutcome = 'Escena 1 · Calma en el hogar';

  constructor(canvas: HTMLCanvasElement, onDebugUpdate: (snapshot: DebugSnapshot) => void) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('No se pudo inicializar el contexto Canvas 2D.');
    }

    this.canvas = canvas;
    this.ctx = context;
    this.onDebugUpdate = onDebugUpdate;

    creatureSprites.preload();
    worldAssets.preload();

    this.world = createWorld1Instance();
    this.camera = new Camera();
    this.audio = new GameAudio();
    this.player = createInitialPlayer(this.world.introSpawnX, this.world.introSpawnY);
    this.player.animState = 'sleep';
    this.player.vx = 0;

    this.controls = new TouchGestureController(
      this.canvas,
      (gesture) => this.handleGesture(gesture),
      () => {
        this.audio.unlock();
        if (this.waitingForAudioStart && this.audio.isMusicLoaded()) {
          this.suppressTapUntil = performance.now() + 360;
          this.beginGameplay();
        }
      }
    );

    this.handleResize();
    this.camera.snapToPlayer(this.player.x, this.world.length);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas);
    } else {
      window.addEventListener('resize', this.handleResize);
    }

    void this.audio.loadMusic(this.world.musicUrl).then((loaded) => {
      if (loaded && this.waitingForAudioStart && this.audio.isUnlocked()) {
        this.beginGameplay();
      }
      this.emitDebugSnapshot();
    });

    this.emitDebugSnapshot();
  }

  private handleResize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.max(1, Math.round(rect.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * this.dpr));
    this.camera.resize(rect.width, rect.height);
  };

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    } else {
      window.removeEventListener('resize', this.handleResize);
    }
    this.controls.dispose();
    this.audio.dispose();
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.audio.pauseMusic();
      this.lastOutcome = 'Juego y música en pausa';
      this.emitDebugSnapshot();
    } else if (this.phase === 'PAUSED') {
      this.audio.unlock();
      this.phase = 'PLAYING';
      this.audio.resumeMusic();
      this.lastOutcome = 'Reanudado desde reloj musical';
      this.emitDebugSnapshot();
    }
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitDebugSnapshot();
  }

  public setExternalIntroActive(active: boolean): void {
    this.externalIntroActive = active;
  }

  public unlockAudio(): void {
    this.audio.unlock();
    if (this.waitingForAudioStart && this.audio.isMusicLoaded()) {
      this.beginGameplay();
    } else {
      this.emitDebugSnapshot();
    }
  }

  public fallbackToCanvasIntro(): void {
    this.externalIntroActive = false;
    this.phase = 'INTRO_HOME';
    this.phaseTimer = 0;
    this.emitDebugSnapshot();
  }

  public completeExternalCinematic(fromSkip = false): void {
    this.externalIntroActive = false;
    this.audio.unlock();

    if (fromSkip) {
      this.skipIntroAndPlay();
      return;
    }

    // Smooth brief darkness crossfade from the MP4 storyboard into the gameplay impact
    this.phase = 'INTRO_DARKNESS';
    this.phaseTimer = Math.max(0, GAME_CONFIG.INTRO_DARKNESS_DURATION - 0.45);
    this.darknessAlpha = 0.72;
    this.lastOutcome = 'Transición al colapso...';
    if (!this.audio.isUnlocked() || !this.audio.isMusicLoaded()) {
      this.waitingForAudioStart = true;
    }
    this.emitDebugSnapshot();
  }

  public skipIntroAndPlay(): void {
    this.externalIntroActive = false;
    this.audio.unlock();
    if (this.audio.isMusicLoaded()) {
      this.beginGameplay();
    } else {
      this.waitingForAudioStart = true;
      this.phase = 'INTRO_DARKNESS';
      this.phaseTimer = GAME_CONFIG.INTRO_DARKNESS_DURATION;
      this.darknessAlpha = 0.94;
      this.lastOutcome = 'Cargando pista musical...';
      this.emitDebugSnapshot();
    }
  }

  public resetToGameplay(): void {
    this.externalIntroActive = false;
    this.audio.unlock();
    this.audio.stopMusic();
    this.resetWorldObjects();
    this.beginGameplay();
  }

  public replayFromIntro(useExternalVideo = true): void {
    this.audio.stopMusic();
    this.resetWorldObjects();
    this.player = createInitialPlayer(this.world.introSpawnX, this.world.introSpawnY);
    this.player.animState = 'sleep';
    this.player.vx = 0;
    this.phase = 'INTRO_HOME';
    this.phaseTimer = 0;
    this.introTremorCooldown = 0;
    this.waitingForAudioStart = false;
    this.externalIntroActive = useExternalVideo;
    this.shakeTimer = 0;
    this.fireIntensityBoost = 0;
    this.lightPulseAlpha = 0;
    this.darknessAlpha = 0;
    this.impactFlashAlpha = 0;
    this.currentBeatPhase = 0;
    this.onBeatCount = 0;
    this.lastActionOnBeat = false;
    this.lastGesture = null;
    this.lastOutcome = 'Escena 1 · Calma en el hogar';
    this.camera.snapToPlayer(this.player.x, this.world.length);
    this.emitDebugSnapshot();
  }

  private resetWorldObjects(): void {
    this.world = createWorld1Instance();
    this.particles = [];
    this.beatRings = [];
    this.touchTraces = [];
    this.accumulator = 0;
  }

  private beginGameplay(): void {
    this.waitingForAudioStart = false;
    this.phase = 'PLAYING';
    this.phaseTimer = 0;
    this.darknessAlpha = 0;
    this.impactFlashAlpha = 0.92;
    this.onBeatCount = 0;
    this.lastActionOnBeat = false;
    this.currentBeatPhase = 0;

    this.player = createInitialPlayer(this.world.gameplayStartX, this.world.gameplayStartY);
    this.player.isGrounded = true;
    this.player.groundedSurface = 'solid';
    this.player.animState = 'run';
    this.camera.snapToPlayer(this.player.x, this.world.length);
    this.camera.triggerImpulse(0, 10, 1.035);

    // Start MP3 soundtrack at exact t = 0.00s synchronized with Scene 5 impact
    this.audio.startMusic(0);
    this.triggerCameraShake(0.85, 0.55);
    this.spawnCollapseDebris(this.player.x - 40, 120, 14);

    this.lastGesture = null;
    this.lastOutcome = '¡Comienza la huida!';
    this.emitDebugSnapshot();
  }

  private handleGesture(gesture: GestureEvent): void {
    this.recordTouchTrace(gesture);
    this.lastGesture = gesture.type;

    if (this.phase === 'DEAD' || this.phase === 'VICTORY') {
      if (gesture.type === 'TAP') {
        this.resetToGameplay();
      }
      return;
    }

    if (
      this.phase === 'INTRO_HOME' ||
      this.phase === 'INTRO_UNEASE' ||
      this.phase === 'INTRO_CATASTROPHE' ||
      this.phase === 'INTRO_DARKNESS'
    ) {
      if (this.waitingForAudioStart && this.audio.isMusicLoaded()) {
        this.beginGameplay();
      }
      return;
    }

    if (this.phase !== 'PLAYING') return;
    if (gesture.type === 'TAP' && performance.now() < this.suppressTapUntil) return;

    const musicTime = this.audio.getMusicTime();

    if (gesture.type === 'SWIPE_UP') {
      const prevGravity = this.player.gravityDir;
      const result = attemptJump(this.player);
      this.lastOutcome = result.reason;
      if (result.ok) {
        this.audio.playJump(prevGravity);
        this.spawnDust(
          this.player.x + this.player.width * 0.4,
          prevGravity === 1 ? this.player.y + this.player.height : this.player.y,
          prevGravity,
          5
        );
        this.evaluateRhythmicAction(musicTime, '#F5C25C', -4);
      }
    } else if (gesture.type === 'SWIPE_DOWN') {
      const result = attemptDropThrough(this.player);
      this.lastOutcome = result.reason;
      if (result.ok) {
        this.audio.playDropThrough();
        this.spawnDust(
          this.player.x + this.player.width * 0.5,
          this.player.y + this.player.height,
          1,
          4
        );
      } else {
        this.audio.playBlocked();
      }
    } else if (gesture.type === 'TAP') {
      const result = attemptGravitySwitch(this.player, this.world.platforms);
      this.lastOutcome = result.reason;
      if (result.ok) {
        this.audio.playGravitySwitch(this.player.gravityDir === -1);
        this.spawnDust(
          this.player.x + this.player.width * 0.5,
          this.player.gravityDir === -1 ? this.player.y : this.player.y + this.player.height,
          this.player.gravityDir,
          6
        );
        this.evaluateRhythmicAction(musicTime, '#5ED6E0', -5);
      } else {
        this.audio.playBlocked();
      }
    }

    this.emitDebugSnapshot();
  }

  private evaluateRhythmicAction(musicTime: number, ringColor: string, impulseY: number): void {
    const beatEval = evaluateBeatSync(musicTime);
    this.lastActionOnBeat = beatEval.onBeat;
    if (beatEval.onBeat) {
      this.onBeatCount += 1;
      this.beatRings.push({
        x: this.player.x + this.player.width * 0.5,
        y: this.player.y + this.player.height * 0.5,
        age: 0,
        duration: 0.34,
        color: ringColor,
      });
      this.camera.triggerImpulse(0, impulseY, 1.015);
    }
  }

  private recordTouchTrace(gesture: GestureEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const endX = (gesture.clientX - rect.left) / this.camera.scale;
    const endY = (gesture.clientY - rect.top) / this.camera.scale;
    const startX = endX - gesture.dx / this.camera.scale;
    const startY = endY - gesture.dy / this.camera.scale;

    this.touchTraces.push({
      startX,
      startY,
      endX,
      endY,
      type: gesture.type,
      age: 0,
      duration: 0.28,
    });
  }

  private loop = (now: number): void => {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const frameDt = Math.min(Math.max(0, rawDt), GAME_CONFIG.MAX_FRAME_DT);

    this.fpsFrames += 1;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.5) {
      this.fpsCounter = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }

    if (this.phase !== 'PAUSED') {
      this.update(frameDt);
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(frameDt: number): void {
    this.elapsedTime += frameDt;
    this.updateEffects(frameDt);

    if (this.phase === 'INTRO_HOME') {
      if (this.externalIntroActive) {
        this.player.animState = 'sleep';
        this.player.tailPhase += frameDt * 2.0;
        this.darknessAlpha = 0;
      } else {
        this.phaseTimer += frameDt;
        this.player.animState = 'sleep';
        this.player.tailPhase += frameDt * 2.2;
        this.darknessAlpha = 0;

        // Scene 1: Slow peaceful drift across the underground root sanctuary
        const panProgress = Math.min(1, this.phaseTimer / GAME_CONFIG.INTRO_HOME_DURATION);
        this.camera.x = panProgress * 55;

        if (this.phaseTimer >= GAME_CONFIG.INTRO_HOME_DURATION) {
          this.phase = 'INTRO_UNEASE';
          this.phaseTimer = 0;
          this.introTremorCooldown = 0.7;
          this.player.animState = 'wake';
          this.lastOutcome = 'Escena 2 · Primeros indicios';
          this.triggerCameraShake(0.3, 0.35);
          this.audio.playTremor(0.35);
        }
      }
    } else if (this.phase === 'INTRO_UNEASE') {
      this.phaseTimer += frameDt;
      this.player.animState = 'wake';
      this.introTremorCooldown -= frameDt;

      const panProgress = Math.min(1, this.phaseTimer / GAME_CONFIG.INTRO_UNEASE_DURATION);
      this.camera.x = 55 + panProgress * 35;

      if (this.introTremorCooldown <= 0) {
        this.introTremorCooldown = 1.15 - panProgress * 0.4;
        this.triggerCameraShake(0.24 + panProgress * 0.28, 0.32);
        this.audio.playTremor(0.32 + panProgress * 0.25);
        this.spawnCollapseDebris(this.camera.x + 220 + Math.random() * 240, 62, 4);
      }

      if (this.phaseTimer >= GAME_CONFIG.INTRO_UNEASE_DURATION) {
        this.phase = 'INTRO_CATASTROPHE';
        this.phaseTimer = 0;
        this.introTremorCooldown = 0.45;
        this.player.animState = 'alert';
        this.lastOutcome = 'Escena 3 · ¡Colapso en el hogar!';
        this.triggerCameraShake(0.85, 0.8);
        this.camera.triggerImpulse(-6, 5, 1.025);
        this.audio.playCollapseImpact();
        this.spawnCollapseDebris(this.player.x + 110, 60, 14);
      }
    } else if (this.phase === 'INTRO_CATASTROPHE') {
      this.phaseTimer += frameDt;
      this.player.animState = 'alert';
      this.introTremorCooldown -= frameDt;

      const progress = Math.min(1, this.phaseTimer / GAME_CONFIG.INTRO_CATASTROPHE_DURATION);
      if (this.introTremorCooldown <= 0) {
        this.introTremorCooldown = 0.85 - progress * 0.35;
        this.triggerCameraShake(0.45 + progress * 0.4, 0.4);
        this.audio.playTremor(0.55 + progress * 0.35);
        this.spawnCollapseDebris(this.camera.x + 180 + Math.random() * 320, 60, 8);
      }

      if (this.phaseTimer >= GAME_CONFIG.INTRO_CATASTROPHE_DURATION) {
        this.phase = 'INTRO_DARKNESS';
        this.phaseTimer = 0;
        this.lastOutcome = 'Escena 4 · Oscuridad antes del escape';
        this.audio.playTremor(0.85);
        this.triggerCameraShake(0.65, 0.5);
      }
    } else if (this.phase === 'INTRO_DARKNESS') {
      this.phaseTimer += frameDt;
      this.player.animState = 'alert';
      const darkProgress = Math.min(1, this.phaseTimer / GAME_CONFIG.INTRO_DARKNESS_DURATION);
      this.darknessAlpha = darkProgress * 0.94;

      if (this.phaseTimer >= GAME_CONFIG.INTRO_DARKNESS_DURATION) {
        if (this.audio.isUnlocked() && this.audio.isMusicLoaded()) {
          this.beginGameplay();
        } else {
          this.waitingForAudioStart = true;
          this.darknessAlpha = 0.94;
        }
      }
    } else if (this.phase === 'PLAYING') {
      this.updateGameplay(frameDt);
    } else if (this.phase === 'DEAD') {
      this.player.deathTimer += frameDt;
      if (this.player.deathTimer >= 0.85) {
        this.resetToGameplay();
      }
    }

    // Update particles, beat rings & touch traces
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += frameDt;
      p.x += p.vx * frameDt;
      p.y += p.vy * frameDt;
      if (p.gravityFactor) {
        p.vy += 900 * p.gravityFactor * frameDt;
      }
      if (p.age >= p.duration) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.beatRings.length - 1; i >= 0; i--) {
      const ring = this.beatRings[i];
      ring.age += frameDt;
      if (ring.age >= ring.duration) {
        this.beatRings.splice(i, 1);
      }
    }

    for (let i = this.touchTraces.length - 1; i >= 0; i--) {
      const t = this.touchTraces[i];
      t.age += frameDt;
      if (t.age >= t.duration) {
        this.touchTraces.splice(i, 1);
      }
    }

    this.debugEmitTimer += frameDt;
    if (this.debugEmitTimer >= 0.05) {
      this.debugEmitTimer = 0;
      this.emitDebugSnapshot();
    }
  }

  private updateGameplay(frameDt: number): void {
    const musicTime = this.audio.getMusicTime();
    const beatEval = evaluateBeatSync(musicTime);
    this.currentBeatPhase = beatEval.beatPhase;
    this.processMusicTimeline(musicTime);

    this.accumulator += frameDt;
    while (this.accumulator >= GAME_CONFIG.FIXED_DT) {
      const step = stepPlayerPhysics(this.player, this.world.platforms, GAME_CONFIG.FIXED_DT);

      if (step.landed) {
        this.audio.playLand();
        this.spawnDust(
          this.player.x + this.player.width * 0.5,
          this.player.gravityDir === 1 ? this.player.y + this.player.height : this.player.y,
          this.player.gravityDir,
          4
        );
      }

      const rockImpacts = stepFallingRocks(
        this.world.fallingRocks,
        this.player.x,
        musicTime,
        GAME_CONFIG.FIXED_DT
      );
      for (let i = 0; i < rockImpacts.length; i++) {
        const impact = rockImpacts[i];
        this.triggerCameraShake(0.38 * impact.scale, 0.25);
        this.camera.triggerImpulse(0, 5 * impact.scale, 1.012);
        this.audio.playCollapseImpact();
        this.spawnCollapseDebris(impact.x, impact.y - 12, Math.round(8 * impact.scale));
      }

      const hitReason = checkHazardCollision(
        this.player,
        this.world.hazards,
        this.world.fallingRocks
      );
      if (hitReason || step.fellOut) {
        this.triggerDeath(hitReason ?? 'Caída al abismo');
        this.accumulator = 0;
        break;
      }

      if (this.player.x >= this.world.exitX) {
        this.phase = 'VICTORY';
        this.player.vx = 0;
        this.lastOutcome = '¡Escape al exterior completado!';
        this.accumulator = 0;
        this.emitDebugSnapshot();
        break;
      }

      this.accumulator -= GAME_CONFIG.FIXED_DT;
    }

    this.camera.update(this.player.x, this.player.y, this.world.length, frameDt);
  }

  private processMusicTimeline(musicTime: number): void {
    for (let i = 0; i < this.world.musicTimeline.length; i++) {
      const ev = this.world.musicTimeline[i];
      if (ev.triggered || musicTime < ev.time) continue;
      ev.triggered = true;

      switch (ev.type) {
        case 'CAMERA_SHAKE':
          this.triggerCameraShake(ev.intensity, ev.duration ?? 0.4);
          break;
        case 'HEAVY_IMPACT':
          this.triggerCameraShake(ev.intensity, ev.duration ?? 0.6);
          this.camera.triggerImpulse(-6, 10, 1.038);
          this.lightPulseAlpha = Math.max(this.lightPulseAlpha, ev.intensity * 0.7);
          this.audio.playCollapseImpact();
          this.spawnCollapseDebris(this.camera.x + this.camera.viewWidth * 0.58, 70, 14);
          break;
        case 'SECTION_ZOOM':
          this.camera.triggerImpulse(0, 0, 1.032);
          this.lightPulseAlpha = Math.max(this.lightPulseAlpha, ev.intensity * 0.55);
          break;
        case 'COLLAPSE_BURST':
          this.triggerCameraShake(ev.intensity * 0.85, ev.duration ?? 0.5);
          this.camera.triggerImpulse(-3, 5, 1.015);
          this.spawnCollapseDebris(this.camera.x + this.camera.viewWidth * 0.65, 72, 12);
          break;
        case 'FIRE_SURGE':
          this.fireIntensityBoost = Math.max(this.fireIntensityBoost, ev.intensity);
          this.spawnEmbers(this.camera.x + this.camera.viewWidth * 0.5, 14);
          break;
        case 'CRACK_EXPAND':
          this.triggerCameraShake(ev.intensity * 0.65, ev.duration ?? 0.45);
          this.spawnCollapseDebris(this.camera.x + this.camera.viewWidth * 0.5, 220, 8);
          break;
        case 'LIGHT_PULSE':
          this.lightPulseAlpha = Math.max(this.lightPulseAlpha, ev.intensity);
          break;
        default:
          break;
      }
    }
  }

  private triggerDeath(reason: string): void {
    this.phase = 'DEAD';
    this.player.animState = 'dead';
    this.player.deathTimer = 0;
    this.player.vx = 0;
    this.audio.stopMusic();
    this.audio.playDeath();
    this.triggerCameraShake(0.65, 0.35);
    this.spawnDust(this.player.x + this.player.width * 0.5, this.player.y + 18, 1, 10);
    this.lastOutcome = `Impacto: ${reason}`;
    this.emitDebugSnapshot();
  }

  private triggerCameraShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private updateEffects(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) {
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
      }
    }
    if (this.fireIntensityBoost > 0) {
      this.fireIntensityBoost = Math.max(0, this.fireIntensityBoost - dt * 1.4);
    }
    if (this.lightPulseAlpha > 0) {
      this.lightPulseAlpha = Math.max(0, this.lightPulseAlpha - dt * 1.8);
    }
    if (this.impactFlashAlpha > 0) {
      this.impactFlashAlpha = Math.max(0, this.impactFlashAlpha - dt * 2.6);
    }
  }

  private spawnDust(x: number, y: number, gravityDir: 1 | -1, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y,
        vx: -40 - Math.random() * 80,
        vy: -gravityDir * (20 + Math.random() * 75),
        radius: 2.5 + Math.random() * 2.5,
        age: 0,
        duration: 0.28 + Math.random() * 0.14,
        color: '#E8A849',
      });
    }
  }

  private spawnCollapseDebris(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 140,
        y: y + Math.random() * 30,
        vx: (Math.random() - 0.5) * 140,
        vy: -40 + Math.random() * 140,
        radius: 3 + Math.random() * 4.5,
        age: 0,
        duration: 0.55 + Math.random() * 0.35,
        color: Math.random() > 0.4 ? '#785A46' : '#A8A29E',
        gravityFactor: 0.7,
      });
    }
  }

  private spawnEmbers(x: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 280,
        y: 600 - Math.random() * 80,
        vx: -60 + (Math.random() - 0.5) * 90,
        vy: -110 - Math.random() * 140,
        radius: 2 + Math.random() * 2.4,
        age: 0,
        duration: 0.65 + Math.random() * 0.4,
        color: Math.random() > 0.3 ? '#FB923C' : '#FDE047',
      });
    }
  }

  private getCurrentSectionName(): string {
    let name = this.world.biomes[0].name;
    for (let i = 0; i < this.world.biomes.length; i++) {
      if (this.player.x >= this.world.biomes[i].startX) {
        name = this.world.biomes[i].name;
      }
    }
    return name;
  }

  private render(): void {
    const cssWidth = this.canvas.width / this.dpr;
    const cssHeight = this.canvas.height / this.dpr;
    if (cssWidth <= 0 || cssHeight <= 0) return;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, cssWidth, cssHeight);

    const shakeStrength =
      this.shakeTimer > 0 && this.shakeDuration > 0
        ? this.shakeIntensity * (this.shakeTimer / this.shakeDuration)
        : 0;
    const shakeOffsetX = (Math.random() - 0.5) * 14 * shakeStrength;
    const shakeOffsetY = (Math.random() - 0.5) * 12 * shakeStrength;

    const tremorStrength =
      this.phase === 'INTRO_UNEASE'
        ? 0.25 + 0.35 * (this.phaseTimer / GAME_CONFIG.INTRO_UNEASE_DURATION)
        : this.phase === 'INTRO_CATASTROPHE'
          ? 0.6 + 0.4 * (this.phaseTimer / GAME_CONFIG.INTRO_CATASTROPHE_DURATION)
          : shakeStrength;

    const fx = {
      elapsedTime: this.elapsedTime,
      shakeOffsetX,
      shakeOffsetY,
      tremorStrength,
      fireIntensityBoost: this.fireIntensityBoost,
      lightPulseAlpha: this.lightPulseAlpha,
      darknessAlpha: this.darknessAlpha,
      impactFlashAlpha: this.impactFlashAlpha,
      beatPhase: this.currentBeatPhase,
      phase: this.phase,
    };

    const camOffset = this.camera.getEffectiveOffset();

    this.ctx.save();
    this.ctx.scale(this.camera.scale, this.camera.scale);

    if (Math.abs(this.camera.zoomPulse - 1) > 0.0005) {
      const cx = this.camera.viewWidth * 0.5;
      const cy = this.camera.viewHeight * 0.5;
      this.ctx.translate(cx, cy);
      this.ctx.scale(this.camera.zoomPulse, this.camera.zoomPulse);
      this.ctx.translate(-cx, -cy);
    }

    // 1. Far & Mid parallax planes + world props + sculpted platforms + cues + hazards
    renderWorldBackdrop(this.ctx, this.world, this.camera, fx);

    // 2. Player sprite-sheet animation, dust particles, beat rings & switch beams
    this.ctx.save();
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.translate(
      -this.camera.x + camOffset.dx + shakeOffsetX,
      -camOffset.dy + shakeOffsetY
    );
    renderPlayer(this.ctx, this.player, this.particles, this.beatRings, this.elapsedTime);
    this.ctx.restore();

    // 3. Near props + Foreground framing plane + volumetric dust/embers + darkness/flash + touch traces
    renderWorldForeground(this.ctx, this.world, this.camera, fx, this.touchTraces);

    this.ctx.restore();
  }

  private emitDebugSnapshot(): void {
    const progressPct = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          ((this.player.x - this.world.gameplayStartX) /
            (this.world.exitX - this.world.gameplayStartX)) *
            100
        )
      )
    );

    this.onDebugUpdate({
      x: Math.round(this.player.x),
      y: Math.round(this.player.y),
      vx: Math.round(this.player.vx),
      vy: Math.round(this.player.vy),
      gravityDir: this.player.gravityDir,
      isGrounded: this.player.isGrounded,
      groundedSurface: this.player.groundedSurface,
      blockedByWall: this.player.blockedByWall,
      lastGesture: this.lastGesture,
      lastOutcome: this.lastOutcome,
      fps: this.fpsCounter,
      phase: this.phase,
      sectionName: this.getCurrentSectionName(),
      musicTime: this.audio.getMusicTime(),
      musicDuration: this.audio.getMusicDuration(),
      musicLoaded: this.audio.isMusicLoaded(),
      audioUnlocked: this.audio.isUnlocked(),
      progressPct,
      onBeatCount: this.onBeatCount,
      lastActionOnBeat: this.lastActionOnBeat,
      paused: this.phase === 'PAUSED',
      muted: this.audio.isMuted(),
    });
  }

  public isWaitingForAudioStart(): boolean {
    return this.waitingForAudioStart;
  }
}
