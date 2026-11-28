import { GameAudio } from './audio';
import { Camera } from './camera';
import { TouchGestureController } from './controls';
import { PROTOTYPE_STAGE } from './levels';
import {
  attemptDropThrough,
  attemptGravitySwitch,
  attemptJump,
  createInitialPlayer,
  stepPlayerPhysics,
} from './physics';
import { renderPlayer } from './player';
import { renderScenario } from './scenarios';
import {
  GAME_CONFIG,
  type DebugSnapshot,
  type DustParticle,
  type GestureEvent,
  type GestureType,
  type LevelDefinition,
  type PlayerState,
  type TouchVisualTrace,
} from './types';

export class GameEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly camera: Camera;
  private readonly audio: GameAudio;
  private readonly controls: TouchGestureController;
  private readonly level: LevelDefinition;
  private readonly onDebugUpdate: (snapshot: DebugSnapshot) => void;

  private player: PlayerState;
  private particles: DustParticle[] = [];
  private touchTraces: TouchVisualTrace[] = [];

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

  private lap = 1;
  private paused = false;
  private lastGesture: GestureType | null = null;
  private lastOutcome = 'Listo · Avance automático';

  constructor(canvas: HTMLCanvasElement, onDebugUpdate: (snapshot: DebugSnapshot) => void) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('No se pudo inicializar el contexto Canvas 2D.');
    }

    this.canvas = canvas;
    this.ctx = context;
    this.onDebugUpdate = onDebugUpdate;

    this.level = PROTOTYPE_STAGE;
    this.camera = new Camera();
    this.audio = new GameAudio();
    this.player = createInitialPlayer(this.level.spawnX, this.level.spawnY);

    this.controls = new TouchGestureController(
      this.canvas,
      (gesture) => this.handleGesture(gesture),
      () => this.audio.unlock()
    );

    this.handleResize();
    this.camera.snapToPlayer(this.player.x, this.level.length);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas);
    } else {
      window.addEventListener('resize', this.handleResize);
    }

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

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.lastOutcome = paused ? 'Simulación en pausa' : 'Simulación reanudada';
    this.emitDebugSnapshot();
  }

  public togglePause(): boolean {
    this.setPaused(!this.paused);
    return this.paused;
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const nextMuted = !this.audio.isMuted();
    this.audio.setMuted(nextMuted);
    this.emitDebugSnapshot();
    return nextMuted;
  }

  public reset(): void {
    this.player = createInitialPlayer(this.level.spawnX, this.level.spawnY);
    this.particles = [];
    this.touchTraces = [];
    this.accumulator = 0;
    this.lap = 1;
    this.paused = false;
    this.lastGesture = null;
    this.lastOutcome = 'Reiniciado en punto inicial';
    this.camera.snapToPlayer(this.player.x, this.level.length);
    this.emitDebugSnapshot();
  }

  private handleGesture(gesture: GestureEvent): void {
    if (this.paused) return;

    this.lastGesture = gesture.type;
    this.recordTouchTrace(gesture);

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
      const result = attemptGravitySwitch(this.player, this.level.platforms);
      this.lastOutcome = result.reason;
      if (result.ok) {
        this.audio.playGravitySwitch(this.player.gravityDir === -1);
        this.spawnDust(
          this.player.x + this.player.width * 0.5,
          this.player.gravityDir === -1 ? this.player.y : this.player.y + this.player.height,
          this.player.gravityDir,
          6
        );
      } else {
        this.audio.playBlocked();
      }
    }

    this.emitDebugSnapshot();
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

  private spawnDust(x: number, y: number, gravityDir: 1 | -1, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y,
        vx: -40 - Math.random() * 80,
        vy: -gravityDir * (20 + Math.random() * 75),
        radius: 2.5 + Math.random() * 2.5,
        age: 0,
        duration: 0.26 + Math.random() * 0.14,
        color: '#E8A849',
      });
    }
  }

  private loop = (now: number): void => {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const frameDt = Math.min(Math.max(0, rawDt), GAME_CONFIG.MAX_FRAME_DT);

    // FPS tracking
    this.fpsFrames += 1;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.5) {
      this.fpsCounter = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }

    if (!this.paused) {
      this.update(frameDt);
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(frameDt: number): void {
    this.elapsedTime += frameDt;
    this.accumulator += frameDt;

    while (this.accumulator >= GAME_CONFIG.FIXED_DT) {
      const step = stepPlayerPhysics(this.player, this.level.platforms, GAME_CONFIG.FIXED_DT);

      if (step.landed) {
        this.audio.playLand();
        this.spawnDust(
          this.player.x + this.player.width * 0.5,
          this.player.gravityDir === 1 ? this.player.y + this.player.height : this.player.y,
          this.player.gravityDir,
          4
        );
      }

      if (step.fellOut) {
        this.respawnPlayer();
        this.accumulator = 0;
        break;
      }

      if (this.player.x >= this.level.length - 80) {
        this.lap += 1;
        this.player.x = this.level.spawnX;
        this.player.y = this.level.spawnY;
        this.player.vy = 0;
        this.player.gravityDir = 1;
        this.player.isGrounded = false;
        this.player.switchBeam = null;
        this.camera.snapToPlayer(this.player.x, this.level.length);
        this.lastOutcome = `Vuelta ${this.lap} iniciada`;
        this.accumulator = 0;
        break;
      }

      this.accumulator -= GAME_CONFIG.FIXED_DT;
    }

    // Update particles & touch traces
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += frameDt;
      p.x += p.vx * frameDt;
      p.y += p.vy * frameDt;
      if (p.age >= p.duration) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.touchTraces.length - 1; i >= 0; i--) {
      const t = this.touchTraces[i];
      t.age += frameDt;
      if (t.age >= t.duration) {
        this.touchTraces.splice(i, 1);
      }
    }

    this.camera.update(this.player.x, this.level.length, frameDt);

    this.debugEmitTimer += frameDt;
    if (this.debugEmitTimer >= 0.05) {
      this.debugEmitTimer = 0;
      this.emitDebugSnapshot();
    }
  }

  private respawnPlayer(): void {
    const inZone4Pit = this.player.x >= 3300 && this.player.x <= 4200;
    this.player = createInitialPlayer(
      inZone4Pit ? 3440 : this.level.spawnX,
      inZone4Pit ? 582 : this.level.spawnY
    );
    this.camera.snapToPlayer(this.player.x, this.level.length);
    this.lastOutcome = 'Reaparición tras caída';
  }

  private render(): void {
    const cssWidth = this.canvas.width / this.dpr;
    const cssHeight = this.canvas.height / this.dpr;
    if (cssWidth <= 0 || cssHeight <= 0) return;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, cssWidth, cssHeight);

    this.ctx.save();
    this.ctx.scale(this.camera.scale, this.camera.scale);

    renderScenario(
      this.ctx,
      this.level,
      this.camera,
      this.elapsedTime,
      this.touchTraces
    );

    this.ctx.save();
    this.ctx.translate(-this.camera.x, 0);
    renderPlayer(this.ctx, this.player, this.particles);
    this.ctx.restore();

    this.ctx.restore();
  }

  private emitDebugSnapshot(): void {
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
      lap: this.lap,
      paused: this.paused,
      muted: this.audio.isMuted(),
    });
  }
}
