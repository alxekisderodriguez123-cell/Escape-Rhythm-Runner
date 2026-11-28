import {
  GAME_CONFIG,
  type GravityDirection,
  type Platform,
  type PlayerState,
  type SurfaceType,
} from './types';

export interface PhysicsStepResult {
  landed: boolean;
  fellOut: boolean;
}

export interface ActionResult {
  ok: boolean;
  reason: string;
}

export function createInitialPlayer(spawnX: number, spawnY: number): PlayerState {
  return {
    x: spawnX,
    y: spawnY,
    width: GAME_CONFIG.PLAYER_WIDTH,
    height: GAME_CONFIG.PLAYER_HEIGHT,
    vx: GAME_CONFIG.RUN_SPEED,
    vy: 0,
    gravityDir: 1,
    isGrounded: false,
    groundedSurface: null,
    groundedPlatformId: null,
    blockedByWall: false,
    runCycle: 0,
    dropThroughPlatformId: null,
    dropThroughTimer: 0,
    coyoteTimer: 0,
    switchBeam: null,
    blockedFlashTimer: 0,
  };
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function stepPlayerPhysics(
  player: PlayerState,
  platforms: Platform[],
  dt: number
): PhysicsStepResult {
  const wasGrounded = player.isGrounded;

  // Update transient timers
  if (player.dropThroughTimer > 0) {
    player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);
    if (player.dropThroughTimer === 0) {
      player.dropThroughPlatformId = null;
    }
  }
  if (player.blockedFlashTimer > 0) {
    player.blockedFlashTimer = Math.max(0, player.blockedFlashTimer - dt);
  }
  if (player.switchBeam) {
    player.switchBeam.age += dt;
    if (player.switchBeam.age >= player.switchBeam.duration) {
      player.switchBeam = null;
    }
  }

  // 1. Auto-advance horizontally & resolve solid horizontal collisions
  const prevX = player.x;
  player.x += GAME_CONFIG.RUN_SPEED * dt;
  player.blockedByWall = false;

  for (let i = 0; i < platforms.length; i++) {
    const plat = platforms[i];
    if (plat.surface !== 'solid') continue;

    // Slight vertical inset prevents catching on flush horizontal floor/ceiling seams
    const vertOverlap =
      player.y + player.height > plat.y + 1 && player.y < plat.y + plat.height - 1;
    if (!vertOverlap) continue;

    if (player.x + player.width > plat.x && prevX + player.width <= plat.x + 8) {
      player.x = plat.x - player.width;
      player.blockedByWall = true;
    } else if (rectsOverlap(player.x, player.y, player.width, player.height, plat.x, plat.y, plat.width, plat.height)) {
      player.x = plat.x - player.width;
      player.blockedByWall = true;
    }
  }

  player.vx = player.blockedByWall ? 0 : GAME_CONFIG.RUN_SPEED;

  // 2. Vertical gravity integration & collision resolution
  const prevY = player.y;
  const prevTop = prevY;
  const prevBottom = prevY + player.height;

  player.vy += player.gravityDir * GAME_CONFIG.GRAVITY * dt;
  if (player.vy > GAME_CONFIG.MAX_FALL_SPEED) player.vy = GAME_CONFIG.MAX_FALL_SPEED;
  if (player.vy < -GAME_CONFIG.MAX_FALL_SPEED) player.vy = -GAME_CONFIG.MAX_FALL_SPEED;

  player.y += player.vy * dt;

  player.isGrounded = false;
  player.groundedSurface = null;
  player.groundedPlatformId = null;

  // Resolve solid platforms (both floor-top and ceiling-bottom)
  for (let i = 0; i < platforms.length; i++) {
    const plat = platforms[i];
    if (plat.surface !== 'solid') continue;

    const horizOverlap =
      player.x + player.width > plat.x + 0.5 && player.x < plat.x + plat.width - 0.5;
    if (!horizOverlap) continue;

    if (player.y + player.height > plat.y && player.y < plat.y + plat.height) {
      const stepTolerance = Math.abs(player.vy * dt) + 4;
      if (player.vy >= 0 && prevBottom <= plat.y + stepTolerance) {
        player.y = plat.y - player.height;
        player.vy = 0;
        if (player.gravityDir === 1) {
          player.isGrounded = true;
          player.groundedSurface = 'solid';
          player.groundedPlatformId = plat.id;
        }
      } else if (player.vy <= 0 && prevTop >= plat.y + plat.height - stepTolerance) {
        player.y = plat.y + plat.height;
        player.vy = 0;
        if (player.gravityDir === -1) {
          player.isGrounded = true;
          player.groundedSurface = 'solid';
          player.groundedPlatformId = plat.id;
        }
      }
    }
  }

  // Resolve permeable one-way platforms (only solid from above when gravityDir === 1 and falling)
  if (player.gravityDir === 1 && player.vy >= 0) {
    for (let i = 0; i < platforms.length; i++) {
      const plat = platforms[i];
      if (plat.surface !== 'permeable') continue;

      if (plat.id === player.dropThroughPlatformId) {
        if (player.y > plat.y + plat.height) {
          player.dropThroughPlatformId = null;
          player.dropThroughTimer = 0;
        }
        continue;
      }

      const horizOverlap =
        player.x + player.width > plat.x + 0.5 && player.x < plat.x + plat.width - 0.5;
      if (!horizOverlap) continue;

      if (prevBottom <= plat.y + 8 && player.y + player.height >= plat.y) {
        player.y = plat.y - player.height;
        player.vy = 0;
        player.isGrounded = true;
        player.groundedSurface = 'permeable';
        player.groundedPlatformId = plat.id;
      }
    }
  }

  // Update coyote time and running animation phase
  if (player.isGrounded) {
    player.coyoteTimer = GAME_CONFIG.COYOTE_TIME;
    if (!player.blockedByWall) {
      player.runCycle += dt * 13;
    }
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  const fellOut =
    player.y > GAME_CONFIG.WORLD_HEIGHT + 90 || player.y + player.height < -90;

  return {
    landed: !wasGrounded && player.isGrounded,
    fellOut,
  };
}

export function attemptJump(player: PlayerState): ActionResult {
  if (!player.isGrounded && player.coyoteTimer <= 0) {
    return { ok: false, reason: 'Salto bloqueado: en el aire' };
  }

  player.vy = -player.gravityDir * GAME_CONFIG.JUMP_SPEED;
  player.isGrounded = false;
  player.groundedSurface = null;
  player.groundedPlatformId = null;
  player.coyoteTimer = 0;
  return {
    ok: true,
    reason: player.gravityDir === 1 ? 'Salto desde suelo' : 'Salto desde techo',
  };
}

export function attemptDropThrough(player: PlayerState): ActionResult {
  if (!player.isGrounded) {
    return { ok: false, reason: 'Descenso ignorado: en el aire' };
  }
  if (player.gravityDir !== 1) {
    return { ok: false, reason: 'Descenso ignorado: adherido al techo' };
  }
  if (player.groundedSurface !== 'permeable' || !player.groundedPlatformId) {
    player.blockedFlashTimer = 0.22;
    return { ok: false, reason: 'Bloqueado: superficie sólida no atravesable' };
  }

  player.dropThroughPlatformId = player.groundedPlatformId;
  player.dropThroughTimer = GAME_CONFIG.DROP_THROUGH_TIME;
  player.isGrounded = false;
  player.groundedSurface = null;
  player.groundedPlatformId = null;
  player.coyoteTimer = 0;
  player.vy = Math.max(player.vy, 150);

  return { ok: true, reason: 'Atravesó plataforma permeable' };
}

interface SurfaceHit {
  targetY: number;
  surface: SurfaceType;
  platformId: string;
}

function findOppositeSurface(
  player: PlayerState,
  platforms: Platform[],
  nextDir: GravityDirection
): SurfaceHit | null {
  const probeLeft = player.x + 3;
  const probeRight = player.x + player.width - 3;

  let bestPlat: Platform | null = null;
  let bestTargetY = 0;

  if (nextDir === -1) {
    // Switching UPWARD: find closest solid underside above player's top
    let closestBottom = -Infinity;
    for (let i = 0; i < platforms.length; i++) {
      const plat = platforms[i];
      if (plat.surface !== 'solid') continue;
      if (plat.x + plat.width <= probeLeft || plat.x >= probeRight) continue;

      const platBottom = plat.y + plat.height;
      if (platBottom <= player.y + 2 && platBottom > closestBottom) {
        closestBottom = platBottom;
        bestPlat = plat;
      }
    }
    if (!bestPlat) return null;
    bestTargetY = closestBottom;
  } else {
    // Switching DOWNWARD: find closest solid or permeable top below player's bottom
    let closestTop = Infinity;
    for (let i = 0; i < platforms.length; i++) {
      const plat = platforms[i];
      if (plat.x + plat.width <= probeLeft || plat.x >= probeRight) continue;

      if (plat.y >= player.y + player.height - 2 && plat.y < closestTop) {
        closestTop = plat.y;
        bestPlat = plat;
      }
    }
    if (!bestPlat) return null;
    bestTargetY = closestTop - player.height;
  }

  if (bestTargetY < 0 || bestTargetY + player.height > GAME_CONFIG.WORLD_HEIGHT) {
    return null;
  }

  // Verify destination AABB has zero overlap with any solid geometry
  for (let i = 0; i < platforms.length; i++) {
    const plat = platforms[i];
    if (plat.surface !== 'solid') continue;
    if (
      rectsOverlap(
        probeLeft,
        bestTargetY + 1,
        player.width - 6,
        player.height - 2,
        plat.x,
        plat.y,
        plat.width,
        plat.height
      )
    ) {
      return null;
    }
  }

  return {
    targetY: bestTargetY,
    surface: bestPlat.surface,
    platformId: bestPlat.id,
  };
}

export function attemptGravitySwitch(
  player: PlayerState,
  platforms: Platform[]
): ActionResult {
  if (!player.isGrounded && player.coyoteTimer <= 0) {
    return { ok: false, reason: 'Cambio bloqueado: requiere superficie' };
  }

  const nextDir: GravityDirection = player.gravityDir === 1 ? -1 : 1;
  const hit = findOppositeSurface(player, platforms, nextDir);

  if (!hit) {
    player.blockedFlashTimer = 0.25;
    return { ok: false, reason: 'Cambio bloqueado: sin superficie válida' };
  }

  const oldCenterY = player.y + player.height * 0.5;
  player.y = hit.targetY;
  player.vy = 0;
  player.gravityDir = nextDir;
  player.isGrounded = true;
  player.groundedSurface = hit.surface;
  player.groundedPlatformId = hit.platformId;
  player.coyoteTimer = GAME_CONFIG.COYOTE_TIME;
  player.dropThroughPlatformId = null;
  player.dropThroughTimer = 0;

  player.switchBeam = {
    x: player.x + player.width * 0.5,
    fromY: oldCenterY,
    toY: player.y + player.height * 0.5,
    age: 0,
    duration: 0.2,
    toGravity: nextDir,
  };

  return {
    ok: true,
    reason:
      nextDir === -1
        ? 'Cambio instantáneo -> Techo'
        : `Cambio instantáneo -> ${hit.surface === 'permeable' ? 'Plataforma' : 'Suelo'}`,
  };
}
