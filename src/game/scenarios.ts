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
import { sampleRegionTransition, worldAssets } from './worldAssets';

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

  const sampleX =
    fx.phase === 'INTRO_HOME' || fx.phase === 'INTRO_UNEASE'
      ? camX + 180
      : fx.phase === 'INTRO_CATASTROPHE' || fx.phase === 'INTRO_DARKNESS'
        ? 540
        : camX + viewWidth * 0.42;
  const biome = sampleBiome(world.biomes, sampleX);
  const regionTransition = sampleRegionTransition(world.biomes, sampleX);

  // Layer 1: Far Cavern Depth (0.18x parallax)
  renderFarCavernPlane(ctx, camX, viewWidth, viewHeight, biome, sampleX, regionTransition);

  // Layer 2: Midground Cavern Architecture (0.48x parallax)
  renderMidCavernPlane(ctx, camX, viewWidth, viewHeight, biome, regionTransition);

  // World-space camera transform with shake & damped vertical tracking
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(-camX + camOffset.dx + fx.shakeOffsetX, -camOffset.dy + fx.shakeOffsetY);

  const visLeft = camX - 320;
  const visRight = camX + viewWidth + 320;

  // World-anchored far/mid props (arches, giant roots, ruins, crystals, waterfalls, mushrooms, rubble)
  for (let i = 0; i < world.props.length; i++) {
    const prop = world.props[i];
    if (prop.layer === 'near') continue;
    if (prop.x + prop.width < visLeft || prop.x > visRight) continue;
    renderAmbientProp(ctx, prop, elapsedTime, tremorStrength, fireIntensityBoost);
  }

  // Subtle world region titles integrated into upper cavern space
  for (let i = 0; i < world.zones.length; i++) {
    const zone = world.zones[i];
    if (zone.x < visLeft - 420 || zone.x > visRight + 240) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
    ctx.font = '700 13px Georgia, "Times New Roman", serif';
    ctx.fillText(zone.title, Math.round(zone.x), 110);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.44)';
    ctx.font = '500 11px system-ui, -apple-system, sans-serif';
    ctx.fillText(zone.subtitle, Math.round(zone.x), 127);
    ctx.restore();
  }

  // Layer 3: Sculpted Playable Cavern Terrain
  for (let i = 0; i < world.platforms.length; i++) {
    const plat = world.platforms[i];
    if (plat.x + plat.width < visLeft || plat.x > visRight) continue;
    const platSampleX = Math.max(plat.x, Math.min(plat.x + plat.width, sampleX));
    const platRegion = sampleRegionTransition(world.biomes, platSampleX);
    renderSculptedPlatform(
      ctx,
      plat,
      biome.stoneFill,
      biome.stoneEdge,
      biome.accentColor,
      sampleX,
      platRegion.currentIndex
    );
  }

  // Musical Rhythm Takeoff/Switch Cues
  for (let i = 0; i < world.beatCues.length; i++) {
    const cue = world.beatCues[i];
    if (cue.x < visLeft || cue.x > visRight) continue;
    renderBeatCue(ctx, cue, beatPhase, biome.accentColor);
  }

  // Hand-Inked Hazards (obsidian spikes, roaring fire beds, incandescent magma cracks)
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (h.x + h.width < visLeft || h.x > visRight) continue;
    renderHazard(ctx, h, elapsedTime, fireIntensityBoost);
  }

  // Dynamic Falling Boulders (telegraph fissure -> tumbling impact)
  for (let i = 0; i < world.fallingRocks.length; i++) {
    const rock = world.fallingRocks[i];
    if (rock.settled) continue;
    if (rock.x + rock.width < visLeft || rock.x > visRight) continue;
    renderFallingRock(ctx, rock, elapsedTime);
  }

  // Sunlit Masonry Exterior Exit matching the MP4 ending sequence
  if (world.exitX >= visLeft - 420 && world.exitX <= visRight + 420) {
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
  const sampleX =
    fx.phase === 'INTRO_HOME' || fx.phase === 'INTRO_UNEASE'
      ? camX + 180
      : fx.phase === 'INTRO_CATASTROPHE' || fx.phase === 'INTRO_DARKNESS'
        ? 540
        : camX + viewWidth * 0.42;
  const biome = sampleBiome(world.biomes, sampleX);
  const regionTransition = sampleRegionTransition(world.biomes, sampleX);

  const visLeft = camX - 240;
  const visRight = camX + viewWidth + 240;

  // Near world-space props (hanging vines / exit golden rays)
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(-camX + camOffset.dx + fx.shakeOffsetX, -camOffset.dy + fx.shakeOffsetY);
  for (let i = 0; i < world.props.length; i++) {
    const prop = world.props[i];
    if (prop.layer !== 'near') continue;
    if (prop.x + prop.width < visLeft || prop.x > visRight) continue;
    renderAmbientProp(ctx, prop, elapsedTime, tremorStrength, fireIntensityBoost);
  }
  ctx.restore();

  // Layer 4: Fast Foreground Framing Layer (1.32x parallax)
  renderForegroundCavernPlane(
    ctx,
    camX,
    viewWidth,
    viewHeight,
    sampleX,
    regionTransition.currentIndex
  );

  // Layer 5: Environmental Atmospheric Effects (spores, collapse dust, glints, embers, sunlit motes)
  renderAtmosphericMotes(
    ctx,
    camX,
    viewWidth,
    viewHeight,
    elapsedTime,
    regionTransition.currentIndex
  );

  // Subtle atmospheric darkness vignette (keeps center corridor crystal-clear)
  if (biome.darkness > 0.02) {
    ctx.save();
    const cx = viewWidth * 0.5;
    const cy = viewHeight * 0.5;
    const rad = ctx.createRadialGradient(
      cx,
      cy,
      Math.min(viewWidth, viewHeight) * 0.38,
      cx,
      cy,
      Math.max(viewWidth, viewHeight) * 0.72
    );
    rad.addColorStop(0, 'rgba(6, 5, 8, 0)');
    rad.addColorStop(1, `rgba(5, 4, 7, ${(biome.darkness * 0.92).toFixed(3)})`);
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.restore();
  }

  // Musical Impact Light Pulse
  if (lightPulseAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = biome.accentColor;
    ctx.globalAlpha = lightPulseAlpha * 0.14;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.restore();
  }

  // Scene 4 Cinematic Darkness Transition (before Gameplay Impact)
  if (fx.darknessAlpha > 0.005) {
    ctx.save();
    ctx.fillStyle = `rgba(4, 3, 6, ${Math.min(0.96, fx.darknessAlpha)})`;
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
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(trace.startX, trace.startY, r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = trace.type === 'SWIPE_UP' ? '#F5C25C' : '#E88B49';
      ctx.lineWidth = 3.2;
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
  const pulse = 0.48 + 0.52 * (1 - beatPhase);
  const cx = cue.x;
  const cy = cue.y - 16;

  ctx.save();
  ctx.globalAlpha = 0.72 * pulse;
  ctx.strokeStyle = cue.kind === 'switch' ? '#67E8F9' : accentColor;
  ctx.fillStyle = cue.kind === 'switch' ? 'rgba(103, 232, 249, 0.25)' : 'rgba(251, 191, 36, 0.22)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (cue.kind === 'jump') {
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 4);
    ctx.lineTo(cx, cy - 8);
    ctx.lineTo(cx + 10, cy + 4);
    ctx.stroke();
  } else if (cue.kind === 'switch') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.lineTo(cx + 9, cy - 1);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx - 9, cy - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 6);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx + 10, cy - 6);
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
  regionIndex: number
): void {
  const palettes: Array<[string, string]> = [
    ['#FDE68A', '#F59E0B'], // 0: HOME - warm golden spores
    ['#E7E5E4', '#A8A29E'], // 1: FIRST_COLLAPSE - suspended collapse dust
    ['#67E8F9', '#E9D5FF'], // 2: CRYSTAL_PASSAGES - mineral glints & mist droplets
    ['#7DD3FC', '#A5B4FC'], // 3: DREAM_CAVE - bioluminescent spores
    ['#FB923C', '#FDE047'], // 4: BURNING_ROOTS - rising fire embers
    ['#A8A29E', '#F87171'], // 5: COLLAPSING_TUNNEL - tunnel soot & red sparks
    ['#FEF08A', '#FBBF24'], // 6: FINAL_ESCAPE - sunlit motes
  ];

  const [primary, secondary] = palettes[Math.max(0, Math.min(6, regionIndex))];
  const isRisingEmbers = regionIndex === 4 || regionIndex === 6;
  const isFallingAsh = regionIndex === 1 || regionIndex === 5;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  const count = 26;
  for (let i = 0; i < count; i++) {
    const seed = i * 97.3;
    const parallaxSpeed = i % 3 === 0 ? 1.24 : 0.68;
    const speedX = isRisingEmbers ? -76 : isFallingAsh ? -36 : 18;
    const speedY = isRisingEmbers
      ? -66
      : isFallingAsh
        ? 48
        : Math.sin(elapsedTime * 0.9 + seed) * 14;

    const rx =
      (((seed * 17 + elapsedTime * speedX - camX * parallaxSpeed) % viewWidth) + viewWidth) %
      viewWidth;
    const ry = (((seed * 23 + elapsedTime * speedY) % viewHeight) + viewHeight) % viewHeight;
    const radius = i % 5 === 0 ? 3.2 : 1.9;
    const alpha = 0.2 + 0.45 * Math.sin(elapsedTime * 2.5 + seed);

    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.fillStyle = i % 2 === 0 ? primary : secondary;
    ctx.beginPath();
    ctx.arc(rx, ry, radius, 0, Math.PI * 2);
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
  ctx.imageSmoothingEnabled = true;

  if (h.kind === 'spike_up' || h.kind === 'spike_down') {
    const isUp = h.kind === 'spike_up';
    const count = h.width > 58 ? Math.max(2, Math.round(h.width / 32)) : 2;
    const toothW = h.width / count;
    const baseY = isUp ? h.y + h.height : h.y;
    const tipY = isUp ? h.y : h.y + h.height;

    // Subtle warning rim glow behind spikes for instant silhouette readability
    const aura = ctx.createRadialGradient(
      h.x + h.width * 0.5,
      h.y + h.height * 0.5,
      4,
      h.x + h.width * 0.5,
      h.y + h.height * 0.5,
      Math.max(h.width, h.height) * 0.72
    );
    aura.addColorStop(0, 'rgba(244, 63, 94, 0.22)');
    aura.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(h.x - 10, h.y - 10, h.width + 20, h.height + 20);

    for (let i = 0; i < count; i++) {
      const sx = h.x + i * toothW;
      const midX = sx + toothW * 0.5;

      const grad = ctx.createLinearGradient(sx, tipY, sx + toothW, baseY);
      grad.addColorStop(0, '#E2E8F0');
      grad.addColorStop(0.28, '#64748B');
      grad.addColorStop(1, '#1E1B24');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#0B080D';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sx + 1, baseY);
      ctx.lineTo(midX, tipY);
      ctx.lineTo(sx + toothW - 1, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner crisp ridge line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(midX, tipY + (isUp ? 3 : -3));
      ctx.lineTo(midX - toothW * 0.08, baseY);
      ctx.stroke();
    }
  } else if (h.kind === 'fire_bed') {
    const boost = 1 + fireIntensityBoost * 0.25;
    const drawH = h.height * boost;
    const baseY = h.y + h.height;
    const drawY = baseY - drawH;

    // Warm atmospheric fire glow
    const glow = ctx.createRadialGradient(
      h.x + h.width * 0.5,
      baseY - drawH * 0.35,
      8,
      h.x + h.width * 0.5,
      baseY - drawH * 0.35,
      h.width * 0.72
    );
    glow.addColorStop(0, 'rgba(251, 146, 60, 0.44)');
    glow.addColorStop(0.6, 'rgba(234, 88, 12, 0.18)');
    glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(h.x - 24, drawY - 26, h.width + 48, drawH + 34);

    // Painted layered fire tongues
    const tongues = Math.max(4, Math.round(h.width / 22));
    const segW = h.width / tongues;
    for (let i = 0; i < tongues; i++) {
      const tx = h.x + (i + 0.5) * segW;
      const flicker = Math.sin(elapsedTime * 12 + i * 1.9 + h.x * 0.03) * 7;
      const tipY = drawY + flicker - (i % 2 === 0 ? 6 : 0);

      // Outer crimson-orange flame tongue
      ctx.fillStyle = '#EA580C';
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(tx - segW * 0.62, baseY);
      ctx.quadraticCurveTo(tx - segW * 0.4, baseY - drawH * 0.6, tx, tipY);
      ctx.quadraticCurveTo(tx + segW * 0.4, baseY - drawH * 0.6, tx + segW * 0.62, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner incandescent amber-gold flame core
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(tx - segW * 0.32, baseY);
      ctx.quadraticCurveTo(tx - segW * 0.18, baseY - drawH * 0.4, tx, tipY + drawH * 0.28);
      ctx.quadraticCurveTo(tx + segW * 0.18, baseY - drawH * 0.4, tx + segW * 0.32, baseY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (h.kind === 'magma_crack') {
    const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * 6 + h.x * 0.02);
    const cy = h.y + h.height * 0.5;
    const aura = ctx.createRadialGradient(
      h.x + h.width * 0.5,
      cy,
      4,
      h.x + h.width * 0.5,
      cy,
      h.width * 0.65
    );
    aura.addColorStop(0, `rgba(251, 146, 60, ${(0.45 * pulse).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(h.x - 16, h.y - 18, h.width + 32, h.height + 36);

    ctx.fillStyle = '#2A0E0A';
    ctx.strokeStyle = '#0E0605';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(h.x, h.y + 3, h.width, 13, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgba(249, 115, 22, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(h.x + 5, h.y + 5, Math.max(8, h.width - 10), 8, 4);
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.roundRect(h.x + 12, h.y + 7, Math.max(4, h.width - 24), 4, 2);
    ctx.fill();
  }

  ctx.restore();
}

function renderFallingRock(
  ctx: CanvasRenderingContext2D,
  rock: FallingRock,
  elapsedTime: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = true;

  const variant = rock.id.length % 2;

  if (rock.state === 'idle') {
    drawPainterlyBoulder(ctx, rock.x, rock.y, rock.width, rock.height * 0.8, 0, variant);
    ctx.restore();
    return;
  }

  if (rock.state === 'telegraph') {
    const shakeX = Math.sin(elapsedTime * 54) * 3.5;
    const cx = rock.x + rock.width * 0.5;

    // Glowing ceiling fissure telegraph
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rock.x - 14, 72);
    ctx.lineTo(rock.x + 4, 78);
    ctx.lineTo(cx, 83);
    ctx.lineTo(rock.x + rock.width - 4, 78);
    ctx.lineTo(rock.x + rock.width + 14, 72);
    ctx.stroke();

    // Dashed warning trajectory
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(cx, rock.y + rock.height);
    ctx.lineTo(cx, rock.targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Warning pebbles trickling downward
    const pebbleY = ((elapsedTime * 230) % 95) + rock.y + rock.height;
    ctx.fillStyle = '#A8A29E';
    ctx.beginPath();
    ctx.arc(cx - 9, pebbleY, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 7, pebbleY + 26, 2, 0, Math.PI * 2);
    ctx.fill();

    drawPainterlyBoulder(ctx, rock.x + shakeX, rock.y, rock.width, rock.height, 0, variant);
    ctx.restore();
    return;
  }

  drawPainterlyBoulder(ctx, rock.x, rock.y, rock.width, rock.height, rock.rotation, variant);
  ctx.restore();
}

function drawPainterlyBoulder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rotation: number,
  variant: number
): void {
  const stamp = worldAssets.boulders[variant % Math.max(1, worldAssets.boulders.length)];
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  if (stamp) {
    ctx.drawImage(stamp, -w * 0.5, -h * 0.5, w, h);
  } else {
    ctx.fillStyle = '#4A3830';
    ctx.strokeStyle = '#120C09';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.46, h * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function renderExteriorExit(
  ctx: CanvasRenderingContext2D,
  exitX: number,
  elapsedTime: number
): void {
  const pulse = 0.85 + 0.15 * Math.sin(elapsedTime * 3.2);
  ctx.save();
  ctx.imageSmoothingEnabled = true;

  // Blazing golden daylight wash pouring through the final stone breach
  const glowGrad = ctx.createLinearGradient(exitX - 320, 0, exitX + 420, 0);
  glowGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
  glowGrad.addColorStop(0.35, `rgba(253, 224, 71, ${(0.28 * pulse).toFixed(3)})`);
  glowGrad.addColorStop(0.7, `rgba(254, 243, 199, ${(0.68 * pulse).toFixed(3)})`);
  glowGrad.addColorStop(1, `rgba(255, 251, 235, ${(0.95 * pulse).toFixed(3)})`);
  ctx.fillStyle = glowGrad;
  ctx.fillRect(exitX - 320, 0, 820, 620);

  // Hand-inked stone masonry gateway frame flanking the sunlit opening (MP4 final frame)
  const archX = exitX - 180;
  ctx.fillStyle = '#38271B';
  ctx.strokeStyle = '#120B08';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(archX, 0);
  ctx.lineTo(archX + 76, 0);
  ctx.lineTo(archX + 54, 620);
  ctx.lineTo(archX - 10, 620);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}
