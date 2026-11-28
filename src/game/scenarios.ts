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
import {
  ATLAS_RECTS,
  PIXEL_SCALE,
  drawTiledAtlasHorizontal,
  sampleRegionTransition,
  snapPx,
  worldAssets,
} from './worldAssets';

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

  // Layer 1: Far Cavern Depth (0.20x parallax)
  renderFarCavernPlane(ctx, camX, viewWidth, viewHeight, biome, sampleX, regionTransition);

  // Layer 2: Midground Cavern Architecture (0.52x parallax)
  renderMidCavernPlane(ctx, camX, viewWidth, viewHeight, biome, regionTransition);

  // World-space camera transform with shake & damped vertical tracking
  ctx.save();
  ctx.translate(-camX + camOffset.dx + fx.shakeOffsetX, -camOffset.dy + fx.shakeOffsetY);

  const visLeft = camX - 280;
  const visRight = camX + viewWidth + 280;

  // Far & Mid World Props (Layer 2 world-anchored props)
  for (let i = 0; i < world.props.length; i++) {
    const prop = world.props[i];
    if (prop.layer === 'near') continue;
    if (prop.x + prop.width < visLeft || prop.x > visRight) continue;
    renderAmbientProp(ctx, prop, elapsedTime, tremorStrength, fireIntensityBoost);
  }

  // Subtle world section titles in cavern upper space
  for (let i = 0; i < world.zones.length; i++) {
    const zone = world.zones[i];
    if (zone.x < visLeft - 420 || zone.x > visRight + 240) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.56)';
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(zone.title, Math.round(zone.x), 108);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.42)';
    ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(zone.subtitle, Math.round(zone.x), 126);
    ctx.restore();
  }

  // Layer 3: Pixel-Art Playable Cavern Terrain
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

  // Lethal Hazards (pixel spikes, animated burning roots, wavy magma cracks)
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

  // Near world-space props (framing vines / exit sunbeam)
  ctx.save();
  ctx.translate(-camX + camOffset.dx + fx.shakeOffsetX, -camOffset.dy + fx.shakeOffsetY);
  for (let i = 0; i < world.props.length; i++) {
    const prop = world.props[i];
    if (prop.layer !== 'near') continue;
    if (prop.x + prop.width < visLeft || prop.x > visRight) continue;
    renderAmbientProp(ctx, prop, elapsedTime, tremorStrength, fireIntensityBoost);
  }
  ctx.restore();

  // Layer 4: Fast Foreground Framing Layer (1.34x parallax)
  renderForegroundCavernPlane(
    ctx,
    camX,
    viewWidth,
    viewHeight,
    sampleX,
    regionTransition.currentIndex
  );

  // Layer 5: Crisp Pixel Atmospheric Motes (spores, crystal glints, embers, ash, sunlit flecks)
  renderAtmosphericMotes(
    ctx,
    camX,
    viewWidth,
    viewHeight,
    elapsedTime,
    regionTransition.currentIndex
  );

  // Subtle stepped edge tunnel darkness (keeps center corridor crystal-clear)
  if (biome.darkness > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(4, 4, 8, ${(biome.darkness * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, viewWidth, 24);
    ctx.fillRect(0, viewHeight - 24, viewWidth, 24);
    ctx.fillRect(0, 24, 24, viewHeight - 48);
    ctx.fillRect(viewWidth - 24, 24, 24, viewHeight - 48);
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
  const cx = snapPx(cue.x);
  const cy = snapPx(cue.y);
  const p = PIXEL_SCALE;

  ctx.save();
  ctx.globalAlpha = 0.62 * pulse;
  ctx.fillStyle = cue.kind === 'switch' ? '#5ED6E0' : accentColor;

  if (cue.kind === 'jump') {
    // Pixel-art upward takeoff chevron
    ctx.fillRect(cx - p, cy - p * 4, p * 2, p);
    ctx.fillRect(cx - p * 2, cy - p * 3, p, p);
    ctx.fillRect(cx + p, cy - p * 3, p, p);
    ctx.fillRect(cx - p * 3, cy - p * 2, p, p);
    ctx.fillRect(cx + p * 2, cy - p * 2, p, p);
  } else if (cue.kind === 'switch') {
    // Pixel-art cyan diamond pulse for instant Spider switch
    ctx.fillRect(cx - p, cy - p * 5, p * 2, p);
    ctx.fillRect(cx - p * 2, cy - p * 4, p, p);
    ctx.fillRect(cx + p, cy - p * 4, p, p);
    ctx.fillRect(cx - p * 2, cy - p * 3, p, p);
    ctx.fillRect(cx + p, cy - p * 3, p, p);
    ctx.fillRect(cx - p, cy - p * 2, p * 2, p);
  } else {
    // Pixel-art downward chevron for permeable drop
    ctx.fillRect(cx - p * 3, cy - p * 4, p, p);
    ctx.fillRect(cx + p * 2, cy - p * 4, p, p);
    ctx.fillRect(cx - p * 2, cy - p * 3, p, p);
    ctx.fillRect(cx + p, cy - p * 3, p, p);
    ctx.fillRect(cx - p, cy - p * 2, p * 2, p);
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
    ['#FDE68A', '#F5C25C'], // 0: HOME - golden spores
    ['#D6D3D1', '#A8A29E'], // 1: FIRST_COLLAPSE - collapse dust
    ['#5EEAD4', '#E9D5FF'], // 2: CRYSTAL_PASSAGES - crystal glints
    ['#7DD3FC', '#A5B4FC'], // 3: DREAM_CAVE - bioluminescent spores
    ['#FB923C', '#FDE047'], // 4: BURNING_ROOTS - rising fire embers
    ['#78716C', '#F87171'], // 5: COLLAPSING_TUNNEL - soot & red sparks
    ['#FEF08A', '#FBBF24'], // 6: FINAL_ESCAPE - sunlit motes
  ];

  const [primary, secondary] = palettes[Math.max(0, Math.min(6, regionIndex))];
  const isRisingEmbers = regionIndex === 4 || regionIndex === 6;
  const isFallingAsh = regionIndex === 1 || regionIndex === 5;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const count = 28;
  for (let i = 0; i < count; i++) {
    const seed = i * 97.3;
    const parallaxSpeed = i % 3 === 0 ? 1.25 : 0.65;
    const speedX = isRisingEmbers ? -72 : isFallingAsh ? -36 : 16;
    const speedY = isRisingEmbers
      ? -68
      : isFallingAsh
        ? 54
        : Math.sin(elapsedTime + seed) * 14;

    const rawRx =
      (((seed * 17 + elapsedTime * speedX - camX * parallaxSpeed) % viewWidth) + viewWidth) %
      viewWidth;
    const rawRy =
      (((seed * 23 + elapsedTime * speedY) % viewHeight) + viewHeight) % viewHeight;
    const rx = snapPx(rawRx);
    const ry = snapPx(rawRy);
    const size = i % 4 === 0 ? PIXEL_SCALE * 2 : PIXEL_SCALE;
    const alpha = 0.25 + 0.48 * Math.sin(elapsedTime * 2.8 + seed);
    ctx.globalAlpha = Math.max(0.1, alpha);
    ctx.fillStyle = i % 2 === 0 ? primary : secondary;
    ctx.fillRect(rx, ry, size, size);
  }
  ctx.restore();
}

function renderHazard(
  ctx: CanvasRenderingContext2D,
  h: Hazard,
  elapsedTime: number,
  fireIntensityBoost: number
): void {
  const hazardsImg = worldAssets.getReadyImage('hazards_atlas');
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (h.kind === 'spike_up' || h.kind === 'spike_down') {
    const rect =
      h.kind === 'spike_up' ? ATLAS_RECTS.hazards.spike_up : ATLAS_RECTS.hazards.spike_down;
    if (hazardsImg) {
      const count = h.width > 58 ? Math.max(2, Math.round(h.width / 36)) : 1;
      const toothW = h.width / count;
      for (let i = 0; i < count; i++) {
        ctx.drawImage(
          hazardsImg,
          rect.sx,
          rect.sy,
          rect.sw,
          rect.sh,
          Math.floor(h.x + i * toothW),
          Math.floor(h.y),
          Math.ceil(toothW),
          Math.ceil(h.height)
        );
      }
    } else {
      ctx.fillStyle = '#475569';
      ctx.fillRect(Math.floor(h.x), Math.floor(h.y), Math.ceil(h.width), Math.ceil(h.height));
    }
  } else if (h.kind === 'fire_bed') {
    const frameIdx = Math.floor(elapsedTime * 9 + h.x * 0.05) % 4;
    const rect = ATLAS_RECTS.hazards.fire_frames[frameIdx];
    const boost = 1 + fireIntensityBoost * 0.25;
    const drawH = Math.round(h.height * boost);
    const drawY = Math.floor(h.y + h.height - drawH);

    // Subtle stepped orange pixel glow behind flames
    ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
    ctx.fillRect(snapPx(h.x - 9), snapPx(drawY - 12), snapPx(h.width + 18), snapPx(drawH + 15));

    if (hazardsImg) {
      drawTiledAtlasHorizontal(
        ctx,
        hazardsImg,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        h.x,
        drawY,
        h.width,
        drawH,
        2
      );
    } else {
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(Math.floor(h.x), drawY, Math.ceil(h.width), drawH);
    }
  } else if (h.kind === 'magma_crack') {
    const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * 6 + h.x * 0.02);
    const rect = ATLAS_RECTS.hazards.magma_crack;
    ctx.globalAlpha = pulse;
    if (hazardsImg) {
      drawTiledAtlasHorizontal(
        ctx,
        hazardsImg,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        h.x,
        h.y,
        h.width,
        Math.max(h.height, 21),
        PIXEL_SCALE
      );
    } else {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(Math.floor(h.x), Math.floor(h.y + 3), Math.ceil(h.width), 12);
    }
  }

  ctx.restore();
}

function renderFallingRock(
  ctx: CanvasRenderingContext2D,
  rock: FallingRock,
  elapsedTime: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const variant = rock.id.length % 2;

  if (rock.state === 'idle') {
    drawPixelBoulder(ctx, rock.x, rock.y, rock.width, rock.height * 0.8, 0, variant);
    ctx.restore();
    return;
  }

  if (rock.state === 'telegraph') {
    const shakeX = snapPx(Math.sin(elapsedTime * 58) * 4);
    const cx = snapPx(rock.x + rock.width * 0.5);

    // Pixel ceiling fissure telegraph
    ctx.fillStyle = 'rgba(251, 146, 60, 0.85)';
    ctx.fillRect(snapPx(rock.x - 12), 72, PIXEL_SCALE * 3, PIXEL_SCALE);
    ctx.fillRect(snapPx(rock.x), 75, PIXEL_SCALE * 4, PIXEL_SCALE);
    ctx.fillRect(cx - PIXEL_SCALE, 78, PIXEL_SCALE * 3, PIXEL_SCALE * 2);
    ctx.fillRect(snapPx(rock.x + rock.width - 12), 75, PIXEL_SCALE * 4, PIXEL_SCALE);
    ctx.fillRect(snapPx(rock.x + rock.width + 3), 72, PIXEL_SCALE * 3, PIXEL_SCALE);

    // Dashed pixel trajectory line
    ctx.fillStyle = 'rgba(248, 113, 113, 0.42)';
    for (let dy = Math.floor(rock.y + rock.height); dy < rock.targetY; dy += 18) {
      ctx.fillRect(cx - 1, dy, PIXEL_SCALE, 9);
    }

    // Trickle pixel pebbles warning
    const pebbleY = ((elapsedTime * 220) % 90) + rock.y + rock.height;
    ctx.fillStyle = '#A8A29E';
    ctx.fillRect(cx - 9, snapPx(pebbleY), PIXEL_SCALE, PIXEL_SCALE);
    ctx.fillRect(cx + 6, snapPx(pebbleY + 24), PIXEL_SCALE, PIXEL_SCALE);

    drawPixelBoulder(ctx, rock.x + shakeX, rock.y, rock.width, rock.height, 0, variant);
    ctx.restore();
    return;
  }

  drawPixelBoulder(ctx, rock.x, rock.y, rock.width, rock.height, rock.rotation, variant);
  ctx.restore();
}

function drawPixelBoulder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rotation: number,
  variant: number
): void {
  const boulderImg = worldAssets.getReadyImage('boulders_atlas');
  const cx = Math.round(x + w * 0.5);
  const cy = Math.round(y + h * 0.5);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(cx, cy);
  // Quantize rotation to clean pixel steps for retro crispness
  const quantizedRot = Math.round(rotation / 0.25) * 0.25;
  ctx.rotate(quantizedRot);

  if (boulderImg) {
    const r = ATLAS_RECTS.boulders[variant % 2];
    ctx.drawImage(
      boulderImg,
      r.sx,
      r.sy,
      r.sw,
      r.sh,
      -Math.round(w * 0.5),
      -Math.round(h * 0.5),
      Math.round(w),
      Math.round(h)
    );
  } else {
    ctx.fillStyle = '#4A3830';
    ctx.fillRect(-Math.round(w * 0.45), -Math.round(h * 0.45), Math.round(w * 0.9), Math.round(h * 0.9));
  }
  ctx.restore();
}

function renderExteriorExit(
  ctx: CanvasRenderingContext2D,
  exitX: number,
  elapsedTime: number
): void {
  const pulse = 0.82 + 0.18 * Math.sin(elapsedTime * 3.5);
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Pixel-stepped vertical golden daylight columns opening to the outside world
  const colW = 24;
  const startX = snapPx(exitX - 240);
  const totalCols = 28;
  for (let i = 0; i < totalCols; i++) {
    const t = i / (totalCols - 1);
    const alpha = Math.min(0.95, Math.pow(t, 1.45) * 0.92 * pulse);
    if (alpha <= 0.02) continue;
    ctx.fillStyle =
      t > 0.72
        ? `rgba(255, 251, 235, ${alpha.toFixed(3)})`
        : `rgba(254, 240, 138, ${alpha.toFixed(3)})`;
    ctx.fillRect(startX + i * colW, 0, colW, 620);
  }

  ctx.restore();
}
