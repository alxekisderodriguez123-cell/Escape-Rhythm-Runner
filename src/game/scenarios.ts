import type { Camera } from './camera';
import type { LevelDefinition, Platform, TouchVisualTrace } from './types';

export function renderScenario(
  ctx: CanvasRenderingContext2D,
  level: LevelDefinition,
  camera: Camera,
  elapsedTime: number,
  touchTraces: TouchVisualTrace[]
): void {
  const { viewWidth, viewHeight, x: camX } = camera;

  // 1. Subterranean deep cavern sky/backdrop gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, viewHeight);
  bgGrad.addColorStop(0, '#090C14');
  bgGrad.addColorStop(0.5, '#111624');
  bgGrad.addColorStop(1, '#0B0F1A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // 2. Parallax distant ruined arches & pillars (subtle low-contrast silhouette)
  ctx.save();
  const parallaxX = camX * 0.3;
  const pillarSpacing = 320;
  const firstPillar = Math.floor(parallaxX / pillarSpacing) * pillarSpacing;
  for (let px = firstPillar - pillarSpacing; px < parallaxX + viewWidth + pillarSpacing; px += pillarSpacing) {
    const screenX = px - parallaxX;
    ctx.fillStyle = 'rgba(26, 33, 52, 0.45)';
    ctx.fillRect(screenX, 60, 44, viewHeight - 120);
    // Broken arch top
    ctx.fillStyle = 'rgba(32, 41, 64, 0.35)';
    ctx.beginPath();
    ctx.moveTo(screenX - 30, 140);
    ctx.quadraticCurveTo(screenX + 22, 80, screenX + 95, 130);
    ctx.lineTo(screenX + 95, 160);
    ctx.lineTo(screenX - 30, 160);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. World-space rendering
  ctx.save();
  ctx.translate(-camX, 0);

  // Subtle distance grid & zone titles on cavern wall
  renderZoneMarkers(ctx, level, camX, viewWidth);

  // End-of-stage loop archway marker
  renderLoopGate(ctx, level.length - 80, elapsedTime);

  // Platforms & structures (culled to visible horizontal range)
  const visLeft = camX - 100;
  const visRight = camX + viewWidth + 100;
  for (let i = 0; i < level.platforms.length; i++) {
    const plat = level.platforms[i];
    if (plat.x + plat.width < visLeft || plat.x > visRight) continue;
    renderPlatform(ctx, plat);
  }

  ctx.restore();

  // 4. Subtle touch gesture visual feedback traces (screen-space)
  for (let i = 0; i < touchTraces.length; i++) {
    const trace = touchTraces[i];
    const alpha = Math.max(0, 1 - trace.age / trace.duration);
    ctx.save();
    ctx.globalAlpha = alpha * 0.75;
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

function renderZoneMarkers(
  ctx: CanvasRenderingContext2D,
  level: LevelDefinition,
  camX: number,
  viewWidth: number
): void {
  ctx.save();
  for (let i = 0; i < level.zones.length; i++) {
    const zone = level.zones[i];
    if (zone.x < camX - 600 || zone.x > camX + viewWidth + 200) continue;

    // Subtle vertical stone marker line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(zone.x, 84);
    ctx.lineTo(zone.x, 606);
    ctx.stroke();

    ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(zone.title, zone.x + 12, 112);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.font = '400 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(zone.subtitle, zone.x + 12, 130);
  }
  ctx.restore();
}

function renderLoopGate(
  ctx: CanvasRenderingContext2D,
  gateX: number,
  elapsedTime: number
): void {
  const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 4);
  ctx.save();
  ctx.strokeStyle = `rgba(94, 214, 224, ${pulse * 0.7})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(gateX, 88, 28, 516);
  ctx.fillStyle = `rgba(94, 214, 224, ${pulse * 0.14})`;
  ctx.fillRect(gateX, 88, 28, 516);
  ctx.restore();
}

function renderPlatform(ctx: CanvasRenderingContext2D, plat: Platform): void {
  ctx.save();

  if (plat.kind === 'permeable') {
    // Translucent warm amber slatted platform: unmistakable as pass-through
    ctx.fillStyle = 'rgba(217, 147, 56, 0.24)';
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

    // Solid top running rail
    ctx.fillStyle = '#E8A849';
    ctx.fillRect(plat.x, plat.y, plat.width, 4);

    // Dashed bottom rail indicating permeability from below/above
    ctx.strokeStyle = 'rgba(232, 168, 73, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(plat.x, plat.y + plat.height - 1);
    ctx.lineTo(plat.x + plat.width, plat.y + plat.height - 1);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small downward chevrons along the platform
    ctx.strokeStyle = 'rgba(246, 201, 120, 0.55)';
    ctx.lineWidth = 1.5;
    for (let cx = plat.x + 28; cx < plat.x + plat.width - 20; cx += 64) {
      ctx.beginPath();
      ctx.moveTo(cx - 5, plat.y + 8);
      ctx.lineTo(cx, plat.y + 13);
      ctx.lineTo(cx + 5, plat.y + 8);
      ctx.stroke();
    }
  } else if (plat.kind === 'obstacle') {
    // Solid obstacle block: distinct slate stone with warm stone bevel
    ctx.fillStyle = '#2B3245';
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    ctx.strokeRect(plat.x + 1, plat.y + 1, plat.width - 2, plat.height - 2);

    // Diagonal warning/chiseled stone groove
    ctx.strokeStyle = 'rgba(232, 168, 73, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plat.x + 8, plat.y + 8);
    ctx.lineTo(plat.x + plat.width - 8, plat.y + plat.height - 8);
    ctx.stroke();
  } else if (plat.kind === 'lower_platform') {
    // Lower solid platform route
    ctx.fillStyle = '#1E283A';
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
    ctx.fillStyle = '#4E7A8C';
    ctx.fillRect(plat.x, plat.y, plat.width, 5);
    ctx.strokeStyle = '#33445E';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(plat.x + 0.75, plat.y + 0.75, plat.width - 1.5, plat.height - 1.5);
  } else {
    // Solid floor, ceiling, or wall
    ctx.fillStyle = '#1C2230';
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

    // Subtle stone block grid pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const step = 64;
    const startX = Math.floor(plat.x / step) * step;
    for (let sx = startX; sx < plat.x + plat.width; sx += step) {
      if (sx <= plat.x) continue;
      ctx.beginPath();
      ctx.moveTo(sx, plat.y);
      ctx.lineTo(sx, plat.y + plat.height);
      ctx.stroke();
    }

    // Crisp rim highlight on walkable/attachable edges
    ctx.fillStyle = '#475569';
    if (plat.kind === 'floor' || plat.kind === 'wall') {
      ctx.fillRect(plat.x, plat.y, plat.width, 4);
    }
    if (plat.kind === 'ceiling' || plat.kind === 'wall') {
      ctx.fillRect(plat.x, plat.y + plat.height - 4, plat.width, 4);
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(plat.x + 0.75, plat.y + 0.75, plat.width - 1.5, plat.height - 1.5);
  }

  ctx.restore();
}
