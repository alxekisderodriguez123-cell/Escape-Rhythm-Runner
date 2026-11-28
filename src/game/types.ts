export type GravityDirection = 1 | -1;

export type GestureType = 'TAP' | 'SWIPE_UP' | 'SWIPE_DOWN';

export type SurfaceType = 'solid' | 'permeable';

export type PlatformKind =
  | 'floor'
  | 'ceiling'
  | 'wall'
  | 'obstacle'
  | 'permeable'
  | 'lower_platform'
  | 'root_bridge'
  | 'crystal_ledge'
  | 'mushroom_cap';

export type GamePhase =
  | 'INTRO_CALM'
  | 'INTRO_TREMORS'
  | 'INTRO_COLLAPSE'
  | 'PLAYING'
  | 'PAUSED'
  | 'DEAD'
  | 'VICTORY';

export type WorldSectionId =
  | 'HOME'
  | 'FIRST_COLLAPSE'
  | 'CRYSTAL_PASSAGES'
  | 'DREAM_CAVE'
  | 'BURNING_ROOTS'
  | 'COLLAPSING_TUNNEL'
  | 'FINAL_ESCAPE';

export type PlayerAnimState =
  | 'sleep'
  | 'alert'
  | 'run'
  | 'jump'
  | 'fall'
  | 'switch'
  | 'dead';

export interface Platform {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  surface: SurfaceType;
  kind: PlatformKind;
}

export type HazardKind = 'spike_up' | 'spike_down' | 'fire_bed' | 'magma_crack';

export interface Hazard {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: HazardKind;
  intensity?: number;
}

export interface FallingRock {
  id: string;
  x: number;
  y: number;
  startY: number;
  targetY: number;
  width: number;
  height: number;
  vy: number;
  rotation: number;
  rotSpeed: number;
  triggerX?: number;
  triggerTime?: number;
  telegraphDuration: number;
  telegraphTimer: number;
  state: 'idle' | 'telegraph' | 'falling' | 'landed';
  lethal: boolean;
  settled: boolean;
}

export type AmbientPropKind =
  | 'giant_root'
  | 'burning_root'
  | 'ruin_pillar'
  | 'crystal_cluster'
  | 'glow_mushroom'
  | 'waterfall'
  | 'hanging_vine'
  | 'wall_crack'
  | 'sunbeam'
  | 'home_hollow';

export interface AmbientProp {
  id: string;
  kind: AmbientPropKind;
  x: number;
  y: number;
  width: number;
  height: number;
  layer: 'far' | 'mid' | 'near';
  colorVariant?: number;
  flipX?: boolean;
  inverted?: boolean;
  seed: number;
}

export type MusicEventType =
  | 'CAMERA_SHAKE'
  | 'COLLAPSE_BURST'
  | 'TRIGGER_ROCK'
  | 'FIRE_SURGE'
  | 'CRACK_EXPAND'
  | 'LIGHT_PULSE';

export interface MusicTimelineEvent {
  id: string;
  time: number;
  type: MusicEventType;
  x?: number;
  y?: number;
  duration?: number;
  intensity: number;
  targetId?: string;
  triggered: boolean;
}

export interface BiomePalette {
  sectionId: WorldSectionId;
  name: string;
  startX: number;
  bgTop: string;
  bgBottom: string;
  farSilhouette: string;
  stoneFill: string;
  stoneEdge: string;
  ambientGlow: string;
  accentColor: string;
}

export interface ZoneMarker {
  x: number;
  title: string;
  subtitle: string;
}

export interface LevelDefinition {
  id: string;
  name: string;
  length: number;
  spawnX: number;
  spawnY: number;
  platforms: Platform[];
  zones: ZoneMarker[];
}

export interface WorldDefinition {
  id: string;
  name: string;
  musicUrl: string;
  length: number;
  introSpawnX: number;
  introSpawnY: number;
  gameplayStartX: number;
  gameplayStartY: number;
  exitX: number;
  biomes: BiomePalette[];
  platforms: Platform[];
  hazards: Hazard[];
  fallingRocks: FallingRock[];
  props: AmbientProp[];
  musicTimeline: MusicTimelineEvent[];
  zones: ZoneMarker[];
}

export interface SwitchBeamEffect {
  x: number;
  fromY: number;
  toY: number;
  age: number;
  duration: number;
  toGravity: GravityDirection;
}

export interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  duration: number;
  color: string;
  gravityFactor?: number;
}

export interface PlayerState {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  gravityDir: GravityDirection;
  isGrounded: boolean;
  groundedSurface: SurfaceType | null;
  groundedPlatformId: string | null;
  blockedByWall: boolean;
  runCycle: number;
  tailPhase: number;
  animState: PlayerAnimState;
  dropThroughPlatformId: string | null;
  dropThroughTimer: number;
  coyoteTimer: number;
  switchBeam: SwitchBeamEffect | null;
  blockedFlashTimer: number;
  deathTimer: number;
}

export interface GestureEvent {
  type: GestureType;
  timestamp: number;
  dx: number;
  dy: number;
  durationMs: number;
  clientX: number;
  clientY: number;
}

export interface TouchVisualTrace {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  type: GestureType;
  age: number;
  duration: number;
}

export interface DebugSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravityDir: GravityDirection;
  isGrounded: boolean;
  groundedSurface: SurfaceType | null;
  blockedByWall: boolean;
  lastGesture: GestureType | null;
  lastOutcome: string;
  fps: number;
  phase: GamePhase;
  sectionName: string;
  musicTime: number;
  musicDuration: number;
  musicLoaded: boolean;
  audioUnlocked: boolean;
  progressPct: number;
  paused: boolean;
  muted: boolean;
}

export const GAME_CONFIG = {
  WORLD_HEIGHT: 720,
  PLAYER_WIDTH: 44,
  PLAYER_HEIGHT: 38,
  RUN_SPEED: 295,
  GRAVITY: 2100,
  JUMP_SPEED: 710,
  MAX_FALL_SPEED: 980,
  COYOTE_TIME: 0.08,
  DROP_THROUGH_TIME: 0.28,
  FIXED_DT: 1 / 120,
  MAX_FRAME_DT: 0.05,
  INTRO_CALM_DURATION: 4.2,
  INTRO_TREMORS_DURATION: 4.5,
  INTRO_COLLAPSE_DURATION: 1.0,
} as const;
