import type { Camera } from './camera';
import { renderAmbientProp, sampleBiome } from './environment';
import type {
  FallingRock,
  GamePhase,
  Hazard,
  Platform,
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
  phase: GamePhase;
}

export function renderScenario(
  ctx: CanvasRenderingContext2D,
  world: WorldDefinition,
  camera: Camera,
  fx: ScenarioRenderFx,
  touchTraces: TouchVisualTrace[]
): void {
  const { viewWidth, viewHeight, x: camX } = camera;
  const { elapsedTime, tremorStrength, fireIntensityBoost, lightPulseAlpha } = fx;

  const sampleX = camX + viewWidth * 0.35;
  const biome = sampleBiome(world.biomes, sampleX);

  // 1. Deep Subterranean Backdrop Gradient (smoothly interpolates across sections)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, viewHeight);
  bgGrad.addColorStop(0, biome.bgTop);
  bgGrad.addColorStop(1, biome.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // 2. Far Parallax Layer (distant cavern arches & stalactites at 0.25x speed)
  ctx.save();
  const parallaxFar = camX * 0.25;
  const archSpacing = 360;
  const firstArch = Math.floor(parallaxFar / archSpacing) * archSpacing;
  for (
    let ax = firstArch - archSpacing;
    ax < parallaxFar + viewWidth + archSpacing;
    ax += archSpacing
  ) {
    const sx = ax - parallaxFar;
    ctx.fillStyle = biome.farSilhouette;
    ctx.fillRect(sx, 50, 52, viewHeight - 100);
    ctx.beginPath();
    ctx.moveTo(sx - 40, 145);
    ctx.quadraticCurveTo(sx + 26, 72, sx + 110, 140);
    ctx.lineTo(sx + 110, 175);
    ctx.lineTo(sx - 40, 175);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Ambient Floating Particles (fireflies in calm home, embers/ash later)
  renderAtmosphericMotes(ctx, camX, viewWidth, viewHeight, elapsedTime, sampleX);

  // 4. World-space Camera Transform (with earthquake shake offset)
  ctx.save();
  ctx.translate(-camX + fx.shakeOffsetX, fx.shakeOffsetY);

  const visLeft = camX - 240;
  const visRight = camX + viewWidth + 240;

  // Far & Mid Ambient Props (culled to camera viewport)
  for (let i = 0; i < world.props.length; i++) {
    const prop = world.props[i];
    if (prop.layer === 'near') continue;
    if (prop.x + prop.width < visLeft || prop.x > visRight) continue;
    renderAmbientProp(ctx, prop, elapsedTime, tremorStrength, fireIntensityBoost);
  }

  // Subtle world section markers on cavern back wall
  for (let i = 0; i < world.zones.length; i++) {
    const zone = world.zones[i];
    if (zone.x < visLeft - 400 || zone.x > visRight + 200) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.36)';
    ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(zone.title, zone.x, 110);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.3)';
    ctx.font = '400 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(zone.subtitle, zone.x, 128);
    ctx.restore();
  }

  // Playable Platforms & Terrain
  for (let i = 0; i < world.platforms.length; i++) {
    const plat = world.platforms[i];
    if (plat.x + plat.width < visLeft || plat.x > visRight) continue;
    renderPlatform(ctx, plat, biome.stoneFill, biome.stoneEdge, biome.accentColor);
  }

  // Hazards (spikes, animated fire beds, magma cracks)
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (h.x + h.width < visLeft || h.x > visRight) continue;
    renderHazard(ctx, h, elapsedTime, fireIntensityBoost);
  }

  // Dynamic Falling Rocks (telegraph + plummet)
  for (let i = 0; i < world.fallingRocks.length; i++) {
    const rock = world.fallingRocks[i];
    if (rock.settled) continue;
    if (rock.x + rock.width < visLeft || rock.x > visRight) continue;
    renderFallingRock(ctx, rock, elapsedTime);
  }

  // Exterior Escape Portal Glow at end of Section 6
  if (world.exitX >= visLeft - 300 && world.exitX <= visRight + 300) {
    renderExteriorExit(ctx, world.exitX, elapsedTime);
  }

  // Near Foreground Props
  for (let i = 0; i < world.props.length; i++) {
    const prop = world.props[i];
    if (prop.layer !== 'near') continue;
    if (prop.x + prop.width < visLeft || prop.x > visRight) continue;
    renderAmbientProp(ctx, prop, elapsedTime, tremorStrength, fireIntensityBoost);
  }

  ctx.restore();

  // 5. Musical Light Pulse / Destruction Vignette Overlay (screen-space)
  if (lightPulseAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = biome.accentColor;
    ctx.globalAlpha = lightPulseAlpha * 0.16;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.restore();
  }

  // 6. Touch Gesture Visual Traces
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

function renderAtmosphericMotes(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  elapsedTime: number,
  sampleX: number
): void {
  const isFireSection = sampleX > 17600 && sampleX < 46200;
  const isDreamOrCrystal = sampleX >= 4800 && sampleX <= 17600;
  const color = isFireSection
    ? '#FB923C'
    : isDreamOrCrystal
      ? '#7DD3FC'
      : '#FDE68A';

  ctx.save();
  ctx.fillStyle = color;
  const count = 18;
  for (let i = 0; i < count; i++) {
    const seed = i * 97.3;
    const speedX = isFireSection ? -42 : 12;
    const speedY = isFireSection ? -58 : Math.sin(elapsedTime + seed) * 14;
    const rx = ((seed * 17 + elapsedTime * speedX - camX * 0.45) % viewWidth + viewWidth) % viewWidth;
    const ry = ((seed * 23 + elapsedTime * speedY) % viewHeight + viewHeight) % viewHeight;
    const alpha = 0.25 + 0.35 * Math.sin(elapsedTime * 2.5 + seed);
    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.beginPath();
    ctx.arc(rx, ry, isFireSection ? 2.2 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function renderPlatform(
  ctx: CanvasRenderingContext2D,
  plat: Platform,
  stoneFill: string,
  stoneEdge: string,
  accentColor: string
): void {
  ctx.save();

  if (plat.surface === 'permeable') {
    const isCrystal = plat.kind === 'crystal_ledge';
    const isMushroom = plat.kind === 'mushroom_cap';
    const baseFill = isCrystal
      ? 'rgba(94, 214, 224, 0.24)'
      : isMushroom
        ? 'rgba(139, 92, 246, 0.32)'
        : 'rgba(217, 147, 56, 0.26)';
    const railColor = isCrystal ? '#5ED6E0' : isMushroom ? '#7DD3FC' : '#E8A849';

    ctx.fillStyle = baseFill;
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

    ctx.fillStyle = railColor;
    ctx.fillRect(plat.x, plat.y, plat.width, 4);

    ctx.strokeStyle = railColor;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(plat.x, plat.y + plat.height - 1);
    ctx.lineTo(plat.x + plat.width, plat.y + plat.height - 1);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pass-through downward chevrons
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    for (let cx = plat.x + 28; cx < plat.x + plat.width - 20; cx += 64) {
      ctx.beginPath();
      ctx.moveTo(cx - 5, plat.y + 8);
      ctx.lineTo(cx, plat.y + 13);
      ctx.lineTo(cx + 5, plat.y + 8);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = stoneFill;
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

    // Stone brick lines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = 1;
    const step = 72;
    const startX = Math.floor(plat.x / step) * step;
    for (let sx = startX; sx < plat.x + plat.width; sx += step) {
      if (sx <= plat.x) continue;
      ctx.beginPath();
      ctx.moveTo(sx, plat.y);
      ctx.lineTo(sx, plat.y + plat.height);
      ctx.stroke();
    }

    ctx.fillStyle = stoneEdge;
    if (plat.kind === 'floor' || plat.kind === 'wall' || plat.kind === 'obstacle' || plat.kind === 'lower_platform') {
      ctx.fillRect(plat.x, plat.y, plat.width, 5);
    }
    if (plat.kind === 'ceiling' || plat.kind === 'wall' || plat.kind === 'obstacle') {
      ctx.fillRect(plat.x, plat.y + plat.height - 4, plat.width, 4);
    }

    if (plat.kind === 'obstacle') {
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.strokeRect(plat.x + 3, plat.y + 3, plat.width - 6, plat.height - 6);
    }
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

    // Jagged natural stone/crystal spike silhouette
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(h.x, baseY);
    ctx.lineTo(h.x + h.width * 0.22, isUp ? baseY - h.height * 0.55 : baseY + h.height * 0.55);
    ctx.lineTo(midX, tipY);
    ctx.lineTo(h.x + h.width * 0.78, isUp ? baseY - h.height * 0.6 : baseY + h.height * 0.6);
    ctx.lineTo(h.x + h.width, baseY);
    ctx.closePath();
    ctx.fill();

    // Lit facet
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(h.x + 2, baseY);
    ctx.lineTo(midX, tipY);
    ctx.lineTo(midX, baseY);
    ctx.closePath();
    ctx.fill();

    // Subtle warning rim near tip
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

    // Glowing ember coal bed
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(h.x, baseY - 10, h.width, 12);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(h.x + 4, baseY - 7, h.width - 8, 6);

    // Warm surrounding fire glow
    const glow = ctx.createRadialGradient(
      h.x + h.width * 0.5,
      baseY - 14,
      8,
      h.x + h.width * 0.5,
      baseY - 14,
      h.width * 0.7
    );
    glow.addColorStop(0, 'rgba(251, 146, 60, 0.38)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(h.x - 20, h.y - 30, h.width + 40, h.height + 35);

    // Animated layered flames
    const tongueCount = Math.max(4, Math.floor(h.width / 22));
    const step = h.width / tongueCount;
    for (let i = 0; i < tongueCount; i++) {
      const fx = h.x + step * (i + 0.5);
      const flicker = Math.sin(elapsedTime * 13 + i * 2.1) * 7;
      const fh = (h.height + flicker) * boost;

      // Outer orange flame
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(fx - step * 0.55, baseY - 4);
      ctx.quadraticCurveTo(fx - step * 0.25, baseY - fh * 0.65, fx + flicker * 0.25, baseY - fh);
      ctx.quadraticCurveTo(fx + step * 0.25, baseY - fh * 0.65, fx + step * 0.55, baseY - 4);
      ctx.closePath();
      ctx.fill();

      // Inner bright yellow core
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
    // Embedded ceiling boulder waiting to detach
    ctx.fillStyle = '#3B302C';
    ctx.fillRect(rock.x + 4, rock.y, rock.width - 8, rock.height * 0.65);
    ctx.restore();
    return;
  }

  if (rock.state === 'telegraph') {
    // Shaking rock + warning dust & drop-line telegraph
    const shakeX = Math.sin(elapsedTime * 55) * 3;
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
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

  // Falling rotated boulder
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
  const pulse = 0.8 + 0.2 * Math.sin(elapsedTime * 3.5);
  ctx.save();
  const grad = ctx.createLinearGradient(exitX - 180, 0, exitX + 260, 0);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0)');
  grad.addColorStop(0.55, `rgba(254, 240, 138, ${0.42 * pulse})`);
  grad.addColorStop(1, `rgba(255, 251, 235, ${0.88 * pulse})`);
  ctx.fillStyle = grad;
  ctx.fillRect(exitX - 180, 0, 520, 620);
  ctx.restore();
}
