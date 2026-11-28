import {
  GAME_CONFIG,
  type FallingRock,
  type GravityDirection,
  type Hazard,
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

export interface RockImpactEvent {
  x: number;
  y: number;
  width: number;
  scale: number;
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
    strideDistance: 0,
    runCycle: 0,
    tailPhase: 0,
    animState: 'run',
    dropThroughPlatformId: null,
    dropThroughTimer: 0,
    coyoteTimer: 0,
    landTimer: 0,
    switchTimer: 0,
    jumpTimer: 0,
    switchBeam: null,
    blockedFlashTimer: 0,
    deathTimer: 0,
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

  if (player.dropThroughTimer > 0) {
    player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);
    if (player.dropThroughTimer === 0) {
      player.dropThroughPlatformId = null;
    }
  }
  if (player.blockedFlashTimer > 0) {
    player.blockedFlashTimer = Math.max(0, player.blockedFlashTimer - dt);
  }
  if (player.landTimer > 0) {
    player.landTimer = Math.max(0, player.landTimer - dt);
  }
  if (player.switchTimer > 0) {
    player.switchTimer = Math.max(0, player.switchTimer - dt);
  }
  if (player.jumpTimer > 0) {
    player.jumpTimer = Math.max(0, player.jumpTimer - dt);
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
    if (plat.x > player.x + player.width + 40 || plat.x + plat.width < player.x - 40) continue;

    const vertOverlap =
      player.y + player.height > plat.y + 1 && player.y < plat.y + plat.height - 1;
    if (!vertOverlap) continue;

    if (player.x + player.width > plat.x && prevX + player.width <= plat.x + 10) {
      player.x = plat.x - player.width;
      player.blockedByWall = true;
    } else if (
      rectsOverlap(
        player.x,
        player.y,
        player.width,
        player.height,
        plat.x,
        plat.y,
        plat.width,
        plat.height
      )
    ) {
      player.x = plat.x - player.width;
      player.blockedByWall = true;
    }
  }

  const actualDx = Math.max(0, player.x - prevX);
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

  for (let i = 0; i < platforms.length; i++) {
    const plat = platforms[i];
    if (plat.surface !== 'solid') continue;
    if (plat.x > player.x + player.width + 20 || plat.x + plat.width < player.x - 20) continue;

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

  // Permeable one-way platforms (from above when gravityDir === 1)
  if (player.gravityDir === 1 && player.vy >= 0) {
    for (let i = 0; i < platforms.length; i++) {
      const plat = platforms[i];
      if (plat.surface !== 'permeable') continue;
      if (plat.x > player.x + player.width + 20 || plat.x + plat.width < player.x - 20) continue;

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

  const landed = !wasGrounded && player.isGrounded;
  if (landed && player.switchTimer <= 0) {
    player.landTimer = 0.11;
  }

  player.tailPhase += dt * 7;

  if (player.isGrounded) {
    player.coyoteTimer = GAME_CONFIG.COYOTE_TIME;
    if (!player.blockedByWall) {
      player.strideDistance += actualDx;
      player.runCycle += dt * 16;
    }
    if (player.switchTimer > 0) {
      player.animState = 'switch';
    } else if (player.landTimer > 0) {
      player.animState = 'land';
    } else if (player.blockedByWall) {
      player.animState = 'jump_anticipation';
    } else {
      player.animState = 'run';
    }
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    if (player.switchTimer > 0) {
      player.animState = 'switch';
    } else if (player.jumpTimer > 0.09) {
      player.animState = 'jump_anticipation';
    } else {
      const movingAwayFromGravity = player.vy * player.gravityDir < 0;
      player.animState = movingAwayFromGravity ? 'jump' : 'fall';
    }
  }

  const fellOut =
    player.y > GAME_CONFIG.WORLD_HEIGHT + 90 || player.y + player.height < -90;

  return {
    landed,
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
  player.landTimer = 0;
  player.switchTimer = 0;
  player.jumpTimer = 0.12;
  player.animState = 'jump';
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
  player.landTimer = 0;
  player.vy = Math.max(player.vy, 175);
  player.animState = 'fall';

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
  player.landTimer = 0;
  player.switchTimer = 0.13;
  player.animState = 'switch';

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

export function stepFallingRocks(
  rocks: FallingRock[],
  playerX: number,
  musicTime: number,
  dt: number
): RockImpactEvent[] {
  const impacts: RockImpactEvent[] = [];

  for (let i = 0; i < rocks.length; i++) {
    const rock = rocks[i];
    if (rock.state === 'landed') continue;

    if (rock.state === 'idle') {
      const triggeredByX = rock.triggerX !== undefined && playerX >= rock.triggerX;
      const triggeredByTime = rock.triggerTime !== undefined && musicTime >= rock.triggerTime;
      if (triggeredByX || triggeredByTime) {
        rock.state = rock.telegraphDuration > 0 ? 'telegraph' : 'falling';
        rock.telegraphTimer = rock.telegraphDuration;
      }
      continue;
    }

    if (rock.state === 'telegraph') {
      rock.telegraphTimer -= dt;
      if (rock.telegraphTimer <= 0) {
        rock.state = 'falling';
      }
      continue;
    }

    if (rock.state === 'falling') {
      rock.vy = Math.min(1040, rock.vy + 1850 * dt);
      rock.y += rock.vy * dt;
      rock.rotation += rock.rotSpeed * dt;

      if (rock.y + rock.height >= rock.targetY) {
        rock.y = rock.targetY - rock.height;
        rock.vy = 0;
        rock.state = 'landed';
        rock.settled = true;
        rock.lethal = false;
        impacts.push({
          x: rock.x + rock.width * 0.5,
          y: rock.targetY,
          width: rock.width,
          scale: rock.scale ?? 1,
        });
      }
    }
  }

  return impacts;
}

export function checkHazardCollision(
  player: PlayerState,
  hazards: Hazard[],
  fallingRocks: FallingRock[]
): string | null {
  const px = player.x + 8;
  const py = player.y + 6;
  const pw = player.width - 16;
  const ph = player.height - 10;

  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    if (h.x > player.x + player.width + 40 || h.x + h.width < player.x - 40) continue;

    if (h.kind === 'spike_up') {
      const insetX = Math.max(6, h.width * 0.22);
      const insetTop = Math.max(8, h.height * 0.24);
      if (rectsOverlap(px, py, pw, ph, h.x + insetX, h.y + insetTop, h.width - insetX * 2, h.height - insetTop)) {
        return 'Roca afilada en suelo';
      }
    } else if (h.kind === 'spike_down') {
      const insetX = Math.max(6, h.width * 0.22);
      const insetBottom = Math.max(8, h.height * 0.24);
      if (rectsOverlap(px, py, pw, ph, h.x + insetX, h.y, h.width - insetX * 2, h.height - insetBottom)) {
        return 'Estalactita afilada';
      }
    } else if (h.kind === 'fire_bed') {
      const insetX = 9;
      const insetTop = Math.max(10, h.height * 0.32);
      if (rectsOverlap(px, py, pw, ph, h.x + insetX, h.y + insetTop, h.width - insetX * 2, h.height - insetTop)) {
        return 'Raíz incendiada';
      }
    } else if (h.kind === 'magma_crack') {
      if (rectsOverlap(px, py, pw, ph, h.x + 6, h.y + 4, h.width - 12, h.height)) {
        return 'Grieta incandescente';
      }
    }
  }

  for (let i = 0; i < fallingRocks.length; i++) {
    const rock = fallingRocks[i];
    if (!rock.lethal || rock.state !== 'falling') continue;
    if (rock.x > player.x + player.width + 40 || rock.x + rock.width < player.x - 40) continue;

    const inset = 7;
    if (
      rectsOverlap(
        px,
        py,
        pw,
        ph,
        rock.x + inset,
        rock.y + inset,
        Math.max(10, rock.width - inset * 2),
        Math.max(10, rock.height - inset * 2)
      )
    ) {
      return 'Roca desprendida';
    }
  }

  return null;
}
