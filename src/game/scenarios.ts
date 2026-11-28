import type { Camera } from './camera';
import {
  renderFarCavernPlane,
  renderForegroundCavernPlane,
  renderMidCavernPlane,
  renderSculptedPlatform,
} from './cavernRenderer';
import { renderAmbientProp, sampleBiome } from './environment';
import type {
  BeatCueMarker,
  FallingRock,
  GamePhase,
  Hazard,
  TouchVisualTrace,
  WorldDefinition,
} from './types';

export interface ScenarioRenderFx {
  elapsedTime: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
  tremorStrength: number;
  fireIntensityBoost: number;
  lightPulseAlpha: number;
  darknessAlpha: number;
  impactFlashAlpha: number;
  beatPhase: number;
  phase: GamePhase;
}

export function renderWorldBackdrop(
  ctx: CanvasRenderingContext2D,
  world: WorldDefinition,
  camera: Camera,
  fx: ScenarioRenderFx
): void {
  const { viewWidth, viewHeight, x: camX } = camera;
  const { elapsedTime, tremorStrength, fireIntensityBoost, beatPhase } = fx;
  const camOffset = camera.getEffectiveOffset();

  const sampleX = camX + viewWidth * 0.42;
  const biome = sampleBiome(world.biomes, sampleX);

  // Plane 1: Far Cavern Depth (0.22x parallax)
  renderFarCavernPlane(ctx, camX, viewWidth, viewHeight, biome, sampleX);

  // Plane 2: Midground Cavern Architecture (0.58x parallax)
  renderMidCavernPlane(ctx, camX, viewWidth, viewHeight, biome);

  // World-space camera transform with shake & damped vertical tracking
  ctx.save();
  ctx.translate(-camX + camOffset.dx + fx.shakeOffsetX, -camOffset.dy + fx.shakeOffsetY);

  const visLeft = camX - 280;
  const visRight = camX + viewWidth + 280;

  // Far & Mid World Props
  for (let i = 0; i < world.props.length; i++) {
    const prop = world.props[i];
    if (prop.layer === 'near') continue;
    if (prop.x + prop.width < visLeft || prop.x > visRight) continue;
    renderAmbientProp(ctx, prop, elapsedTime, tremorStrength, fireIntensityBoost);
  }

  // Subtle world section titles carved into cavern background
  for (let i = 0; i < world.zones.length; i++) {
    const zone = world.zones[i];
    if (zone.x < visLeft - 420 || zone.x > visRight + 240) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.42)';
    ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(zone.title, zone.x, 112);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.34)';
    ctx.font = '400 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(zone.subtitle, zone.x, 130);
    ctx.restore();
  }

  // Organic Playable Cavern Terrain
  for (let i = 0; i < world.platforms.length; i++) {
    const plat = world.platforms[i];
    if (plat.x + plat.width < visLeft || plat.x > visRight) continue;
    renderSculptedPlatform(
      ctx,
      plat,
      biome.stoneFill,
      biome.stoneEdge,
      biome.accentColor,
      sampleX
    );
  }

  // Musical Rhythm Takeoff/Switch Cues
  for (let i = 0; i < world.beatCues.length; i++) {
    const cue = world.beatCues[i];
    if (cue.x < visLeft || cue.x > visRight) continue;
    renderBeatCue(ctx, cue, beatPhase, biome.accentColor);
  }

  // Lethal Hazards (spikes, burning roots, magma cracks)
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (h.x + h.width < visLeft || h.x > visRight) continue;
    renderHazard(ctx, h, elapsedTime, fireIntensityBoost);
  }

  // Dynamic Falling Rocks (telegraph -> drop -> shatter)
  for (let i = 0; i < world.fallingRocks.length; i++) {
    const rock = world.fallingRocks[i];
    if (rock.settled) continue;
    if (rock.x + rock.width < visLeft || rock.x > visRight) continue;
    renderFallingRock(ctx, rock, elapsedTime);
  }

  // Exterior Daylight Exit
  if (world.exitX >= visLeft - 360 && world.exitX <= visRight + 360) {
    renderExteriorExit(ctx, world.exitX, elapsedTime);
  }

  ctx.restore();
}

export function renderWorldForeground(
  ctx: CanvasRenderingContext2D,
  world: WorldDefinition,
  camera: Camera,
  fx: ScenarioRenderFx,
  touchTraces: TouchVisualTrace[]
): void {
  const { viewWidth, viewHeight, x: camX } = camera;
  const { elapsedTime, tremorStrength, fireIntensityBoost, lightPulseAlpha } = fx;
  const camOffset = camera.getEffectiveOffset();
  const sampleX = camX + viewWidth * 0.42;
  const biome = sampleBiome(world.biomes, sampleX);

  const visLeft = camX - 240;
  const visRight = camX + viewWidth + 240;

  // Near world-space props (e.g. framing vines/sunbeams)
  ctx.save();
  ctx.translate(-camX + camOffset.dx + fx.shakeOffsetX, -camOffset.dy + fx.shakeOffsetY);
  for (let i = 0; i < world.props.length; i++) {
    const prop = world.props[i];
    if (prop.layer !== 'near') continue;
    if (prop.x + prop.width < visLeft || prop.x > visRight) continue;
    renderAmbientProp(ctx, prop, elapsedTime, tremorStrength, fireIntensityBoost);
  }
  ctx.restore();

  // Plane 3: Fast Foreground Framing Layer (1.34x parallax)
  renderForegroundCavernPlane(ctx, camX, viewWidth, viewHeight, sampleX);

  // Volumetric Atmospheric Motes (fireflies / cave dust / swift embers)
  renderAtmosphericMotes(ctx, camX, viewWidth, viewHeight, elapsedTime, sampleX);

  // Deep tunnel edge vignette (never obscures gameplay corridor)
  if (biome.darkness > 0.02) {
    const vig = ctx.createRadialGradient(
      viewWidth * 0.48,
      viewHeight * 0.5,
      viewHeight * 0.34,
      viewWidth * 0.48,
      viewHeight * 0.5,
      viewWidth * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(4, 4, 8, ${biome.darkness})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
  }

  // Musical Impact Light Pulse
  if (lightPulseAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = biome.accentColor;
    ctx.globalAlpha = lightPulseAlpha * 0.16;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.restore();
  }

  // Scene 4 Cinematic Darkness Transition (before Gameplay Impact)
  if (fx.darknessAlpha > 0.005) {
    ctx.save();
    ctx.fillStyle = `rgba(3, 3, 6, ${Math.min(0.96, fx.darknessAlpha)})`;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.restore();
  }

  // Scene 5 Opening Impact Flash
  if (fx.impactFlashAlpha > 0.005) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 244, 214, ${Math.min(0.95, fx.impactFlashAlpha)})`;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.restore();
  }

  // Touch Gesture Visual Traces
  for (let i = 0; i < touchTraces.length; i++) {
    const trace = touchTraces[i];
    const alpha = Math.max(0, 1 - trace.age / trace.duration);
    ctx.save();
    ctx.globalAlpha = alpha * 0.72;
    if (trace.type === 'TAP') {
      const r = 12 + (trace.age / trace.duration) * 26;
      ctx.strokeStyle = '#5ED6E0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(trace.startX, trace.startY, r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = trace.type === 'SWIPE_UP' ? '#F5C25C' : '#E88B49';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(trace.startX, trace.startY);
      ctx.lineTo(trace.endX, trace.endY);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function renderBeatCue(
  ctx: CanvasRenderingContext2D,
  cue: BeatCueMarker,
  beatPhase: number,
  accentColor: string
): void {
  const pulse = 0.45 + 0.55 * (1 - beatPhase);
  ctx.save();
  ctx.globalAlpha = 0.55 * pulse;
  ctx.strokeStyle = cue.kind === 'switch' ? '#5ED6E0' : accentColor;
  ctx.lineWidth = 2;

  if (cue.kind === 'jump') {
    // Subtle glowing floor takeoff chevron
    ctx.beginPath();
    ctx.moveTo(cue.x - 9, cue.y - 4);
    ctx.lineTo(cue.x, cue.y - 13);
    ctx.lineTo(cue.x + 9, cue.y - 4);
    ctx.stroke();
  } else if (cue.kind === 'switch') {
    // Subtle cyan diamond pulse for instant Spider switch
    ctx.beginPath();
    ctx.moveTo(cue.x, cue.y - 16);
    ctx.lineTo(cue.x + 7, cue.y - 9);
    ctx.lineTo(cue.x, cue.y - 2);
    ctx.lineTo(cue.x - 7, cue.y - 9);
    ctx.closePath();
    ctx.stroke();
  } else {
    // Downward chevron for permeable drop
    ctx.beginPath();
    ctx.moveTo(cue.x - 8, cue.y - 12);
    ctx.lineTo(cue.x, cue.y - 4);
    ctx.lineTo(cue.x + 8, cue.y - 12);
    ctx.stroke();
  }
  ctx.restore();
}

function renderAtmosphericMotes(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  elapsedTime: number,
  sampleX: number
): void {
  const isFireSection = sampleX > 25000 && sampleX < 65000;
  const isDreamOrCrystal = sampleX >= 6800 && sampleX <= 25000;
  const color = isFireSection
    ? '#FB923C'
    : isDreamOrCrystal
      ? '#7DD3FC'
      : '#FDE68A';

  ctx.save();
  ctx.fillStyle = color;
  const count = 26;
  for (let i = 0; i < count; i++) {
    const seed = i * 97.3;
    const parallaxSpeed = i % 3 === 0 ? 1.25 : 0.65;
    const speedX = isFireSection ? -80 : 18;
    const speedY = isFireSection ? -72 : Math.sin(elapsedTime + seed) * 16;
    const rx =
      (((seed * 17 + elapsedTime * speedX - camX * parallaxSpeed) % viewWidth) + viewWidth) %
      viewWidth;
    const ry =
      (((seed * 23 + elapsedTime * speedY) % viewHeight) + viewHeight) % viewHeight;
    const alpha = 0.22 + 0.42 * Math.sin(elapsedTime * 2.8 + seed);
    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.beginPath();
    ctx.arc(rx, ry, i % 3 === 0 ? 2.8 : 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function renderHazard(
  ctx: CanvasRenderingContext2D,
  h: Hazard,
  elapsedTime: number,
  fireIntensityBoost: number
): void {
  ctx.save();

  if (h.kind === 'spike_up' || h.kind === 'spike_down') {
    const isUp = h.kind === 'spike_up';
    const baseY = isUp ? h.y + h.height : h.y;
    const tipY = isUp ? h.y : h.y + h.height;
    const midX = h.x + h.width * 0.5;

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(h.x, baseY);
    ctx.lineTo(h.x + h.width * 0.22, isUp ? baseY - h.height * 0.55 : baseY + h.height * 0.55);
    ctx.lineTo(midX, tipY);
    ctx.lineTo(h.x + h.width * 0.78, isUp ? baseY - h.height * 0.6 : baseY + h.height * 0.6);
    ctx.lineTo(h.x + h.width, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(h.x + 2, baseY);
    ctx.lineTo(midX, tipY);
    ctx.lineTo(midX, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(h.x + h.width * 0.24, isUp ? baseY - h.height * 0.55 : baseY + h.height * 0.55);
    ctx.lineTo(midX, tipY);
    ctx.lineTo(h.x + h.width * 0.76, isUp ? baseY - h.height * 0.55 : baseY + h.height * 0.55);
    ctx.stroke();
  } else if (h.kind === 'fire_bed') {
    const baseY = h.y + h.height;
    const boost = 1 + fireIntensityBoost * 0.35;

    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(h.x, baseY - 10, h.width, 12);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(h.x + 4, baseY - 7, h.width - 8, 6);

    // Warm fire illumination cast onto neighboring rocks
    const glow = ctx.createRadialGradient(
      h.x + h.width * 0.5,
      baseY - 14,
      10,
      h.x + h.width * 0.5,
      baseY - 14,
      h.width * 0.9
    );
    glow.addColorStop(0, 'rgba(251, 146, 60, 0.44)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(h.x - 36, h.y - 45, h.width + 72, h.height + 55);

    const tongueCount = Math.max(4, Math.floor(h.width / 22));
    const step = h.width / tongueCount;
    for (let i = 0; i < tongueCount; i++) {
      const fx = h.x + step * (i + 0.5);
      const flicker = Math.sin(elapsedTime * 13 + i * 2.1) * 7;
      const fh = (h.height + flicker) * boost;

      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(fx - step * 0.55, baseY - 4);
      ctx.quadraticCurveTo(fx - step * 0.25, baseY - fh * 0.65, fx + flicker * 0.25, baseY - fh);
      ctx.quadraticCurveTo(fx + step * 0.25, baseY - fh * 0.65, fx + step * 0.55, baseY - 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(fx - step * 0.28, baseY - 4);
      ctx.quadraticCurveTo(fx, baseY - fh * 0.72, fx + step * 0.28, baseY - 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (h.kind === 'magma_crack') {
    const pulse = 0.75 + 0.25 * Math.sin(elapsedTime * 6 + h.x * 0.02);
    ctx.fillStyle = `rgba(239, 68, 68, ${0.85 * pulse})`;
    ctx.fillRect(h.x, h.y + 4, h.width, 10);
    ctx.fillStyle = `rgba(253, 224, 71, ${0.9 * pulse})`;
    ctx.fillRect(h.x + 8, h.y + 6, h.width - 16, 4);
  }

  ctx.restore();
}

function renderFallingRock(
  ctx: CanvasRenderingContext2D,
  rock: FallingRock,
  elapsedTime: number
): void {
  ctx.save();

  if (rock.state === 'idle') {
    ctx.fillStyle = '#3B302C';
    ctx.fillRect(rock.x + 4, rock.y, rock.width - 8, rock.height * 0.65);
    ctx.restore();
    return;
  }

  if (rock.state === 'telegraph') {
    // Stage 1 & 2 of Collapse: glowing ceiling crack + shaking boulder + pebble trickle + drop zone line
    const shakeX = Math.sin(elapsedTime * 58) * 3.5;
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(rock.x - 10, 70);
    ctx.lineTo(rock.x + rock.width * 0.5, 86);
    ctx.lineTo(rock.x + rock.width + 10, 70);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 113, 113, 0.36)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rock.x + rock.width * 0.5, rock.y + rock.height);
    ctx.lineTo(rock.x + rock.width * 0.5, rock.targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    drawBoulderShape(ctx, rock.x + shakeX, rock.y, rock.width, rock.height, 0);
    ctx.restore();
    return;
  }

  drawBoulderShape(ctx, rock.x, rock.y, rock.width, rock.height, rock.rotation);
  ctx.restore();
}

function drawBoulderShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rotation: number
): void {
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  ctx.fillStyle = '#4A3830';
  ctx.beginPath();
  ctx.moveTo(-w * 0.45, -h * 0.25);
  ctx.lineTo(-w * 0.15, -h * 0.48);
  ctx.lineTo(w * 0.34, -h * 0.42);
  ctx.lineTo(w * 0.48, 0);
  ctx.lineTo(w * 0.3, h * 0.45);
  ctx.lineTo(-w * 0.28, h * 0.44);
  ctx.lineTo(-w * 0.48, h * 0.1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function renderExteriorExit(
  ctx: CanvasRenderingContext2D,
  exitX: number,
  elapsedTime: number
): void {
  const pulse = 0.82 + 0.18 * Math.sin(elapsedTime * 3.5);
  ctx.save();
  const grad = ctx.createLinearGradient(exitX - 240, 0, exitX + 360, 0);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0)');
  grad.addColorStop(0.55, `rgba(254, 240, 138, ${0.44 * pulse})`);
  grad.addColorStop(1, `rgba(255, 251, 235, ${0.92 * pulse})`);
  ctx.fillStyle = grad;
  ctx.fillRect(exitX - 240, 0, 680, 620);
  ctx.restore();
}
