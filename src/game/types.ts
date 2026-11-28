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
  | 'INTRO_HOME'
  | 'INTRO_UNEASE'
  | 'INTRO_CATASTROPHE'
  | 'INTRO_DARKNESS'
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
  | 'wake'
  | 'alert'
  | 'run'
  | 'jump_anticipation'
  | 'jump'
  | 'fall'
  | 'land'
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
  scale?: number;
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
  | 'home_hollow'
  | 'cavern_arch'
  | 'stalactite_cluster'
  | 'luminous_pool'
  | 'stone_rubble'
  | 'fg_rock'
  | 'fg_root';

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

export interface BeatCueMarker {
  id: string;
  x: number;
  y: number;
  time: number;
  kind: 'jump' | 'switch' | 'drop';
}

export type MusicEventType =
  | 'CAMERA_SHAKE'
  | 'HEAVY_IMPACT'
  | 'COLLAPSE_BURST'
  | 'FIRE_SURGE'
  | 'CRACK_EXPAND'
  | 'LIGHT_PULSE'
  | 'SECTION_ZOOM';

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
  midRock: string;
  stoneFill: string;
  stoneEdge: string;
  ambientGlow: string;
  accentColor: string;
  darkness: number;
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
  beatCues: BeatCueMarker[];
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

export interface BeatRingEffect {
  x: number;
  y: number;
  age: number;
  duration: number;
  color: string;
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
  strideDistance: number;
  runCycle: number;
  tailPhase: number;
  animState: PlayerAnimState;
  dropThroughPlatformId: string | null;
  dropThroughTimer: number;
  coyoteTimer: number;
  landTimer: number;
  switchTimer: number;
  jumpTimer: number;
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
  onBeatCount: number;
  lastActionOnBeat: boolean;
  paused: boolean;
  muted: boolean;
}

export const GAME_CONFIG = {
  WORLD_HEIGHT: 720,
  PLAYER_WIDTH: 46,
  PLAYER_HEIGHT: 38,
  RUN_SPEED: 430,
  STRIDE_CYCLE_PX: 235,
  GRAVITY: 2250,
  JUMP_SPEED: 740,
  MAX_FALL_SPEED: 1050,
  COYOTE_TIME: 0.085,
  DROP_THROUGH_TIME: 0.25,
  FIXED_DT: 1 / 120,
  MAX_FRAME_DT: 0.05,
  INTRO_HOME_DURATION: 5.5,
  INTRO_UNEASE_DURATION: 4.5,
  INTRO_CATASTROPHE_DURATION: 4.5,
  INTRO_DARKNESS_DURATION: 2.0,
} as const;
