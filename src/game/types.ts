export type GravityDirection = 1 | -1;

export type GestureType = 'TAP' | 'SWIPE_UP' | 'SWIPE_DOWN';

export type SurfaceType = 'solid' | 'permeable';

export type PlatformKind =
  | 'floor'
  | 'ceiling'
  | 'wall'
  | 'obstacle'
  | 'permeable'
  | 'lower_platform';

export interface Platform {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  surface: SurfaceType;
  kind: PlatformKind;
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
  dropThroughPlatformId: string | null;
  dropThroughTimer: number;
  coyoteTimer: number;
  switchBeam: SwitchBeamEffect | null;
  blockedFlashTimer: number;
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
  lap: number;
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
  COYOTE_TIME: 0.075,
  DROP_THROUGH_TIME: 0.28,
  FIXED_DT: 1 / 120,
  MAX_FRAME_DT: 0.05,
} as const;
