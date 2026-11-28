import type { BiomePalette, Platform } from './types';

function hash1D(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Plane 1 (Far Cavern Depth, parallax ~0.22x):
 * Deep receding tunnels, subterranean ridges, giant distant columns, and far ambient glow.
 */
export function renderFarCavernPlane(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  biome: {
    current: BiomePalette;
    bgTop: string;
    bgBottom: string;
    farSilhouette: string;
    midRock: string;
    accentColor: string;
  },
  sampleX: number
): void {
  // Base subterranean atmosphere
  const bgGrad = ctx.createLinearGradient(0, 0, 0, viewHeight);
  bgGrad.addColorStop(0, biome.bgTop);
  bgGrad.addColorStop(0.52, biome.bgBottom);
  bgGrad.addColorStop(1, '#09090C');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // Subtle distant cavern depth haze / magma or daylight aura
  const isFireDepth = sampleX > 25000 && sampleX < 66000;
  const isExitApproach = sampleX >= 65000;
  if (isFireDepth || isExitApproach) {
    const hazeGrad = ctx.createLinearGradient(0, viewHeight * 0.45, 0, viewHeight);
    hazeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    hazeGrad.addColorStop(
      1,
      isExitApproach ? 'rgba(251, 191, 36, 0.18)' : 'rgba(234, 88, 12, 0.14)'
    );
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, viewHeight * 0.45, viewWidth, viewHeight * 0.55);
  }

  // Far parallax layer (0.22x)
  const px = camX * 0.22;
  const span = 420;
  const startSpan = Math.floor(px / span) * span;

  ctx.save();
  for (let x = startSpan - span; x < px + viewWidth + span; x += span) {
    const sx = x - px;
    const idx = Math.round(x / span);
    const r1 = hash1D(idx);
    const r2 = hash1D(idx + 19.3);

    // Distant cavernous ceiling vault & jagged upper stalactite silhouette
    ctx.fillStyle = biome.farSilhouette;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + span, 0);
    ctx.lineTo(sx + span, 155 + r2 * 70);
    ctx.lineTo(sx + span * 0.72, 110 + r1 * 85);
    ctx.lineTo(sx + span * 0.45, 190 + r2 * 60);
    ctx.lineTo(sx + span * 0.18, 125 + r1 * 50);
    ctx.lineTo(sx, 160 + r1 * 65);
    ctx.closePath();
    ctx.fill();

    // Distant subterranean mountain ridge & deep receding tunnel cavities
    ctx.beginPath();
    ctx.moveTo(sx, viewHeight);
    ctx.lineTo(sx, 450 + r1 * 60);
    ctx.lineTo(sx + span * 0.3, 390 + r2 * 65);
    ctx.lineTo(sx + span * 0.65, 440 + r1 * 70);
    ctx.lineTo(sx + span, 410 + r2 * 55);
    ctx.lineTo(sx + span, viewHeight);
    ctx.closePath();
    ctx.fill();

    // Deep receding dark tunnel opening (every other span)
    if (Math.abs(idx) % 2 === 0) {
      const tx = sx + span * 0.5;
      const ty = 340 + r1 * 45;
      const tGrad = ctx.createRadialGradient(tx, ty, 12, tx, ty, 125);
      tGrad.addColorStop(0, 'rgba(5, 6, 10, 0.72)');
      tGrad.addColorStop(0.65, 'rgba(8, 10, 16, 0.32)');
      tGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 115, 130, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Giant distant stone column connecting roof to abyss
    if (Math.abs(idx) % 3 === 1) {
      const colX = sx + span * (0.35 + r2 * 0.25);
      const colW = 36 + r1 * 28;
      ctx.fillStyle = biome.farSilhouette;
      ctx.beginPath();
      ctx.moveTo(colX - colW * 0.75, 0);
      ctx.lineTo(colX + colW * 0.75, 0);
      ctx.lineTo(colX + colW * 0.48, viewHeight * 0.45);
      ctx.lineTo(colX + colW * 0.82, viewHeight);
      ctx.lineTo(colX - colW * 0.82, viewHeight);
      ctx.lineTo(colX - colW * 0.45, viewHeight * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Plane 2 (Midground Cavern Architecture, parallax ~0.58x):
 * Massive arched cavern vaults, stepped rock strata, natural columns & stone ruins.
 */
export function renderMidCavernPlane(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  biome: {
    midRock: string;
    stoneFill: string;
    stoneEdge: string;
    accentColor: string;
  }
): void {
  const px = camX * 0.58;
  const span = 520;
  const startSpan = Math.floor(px / span) * span;

  ctx.save();
  for (let x = startSpan - span; x < px + viewWidth + span; x += span) {
    const sx = x - px;
    const idx = Math.round(x / span);
    const r1 = hash1D(idx * 3.7);
    const r2 = hash1D(idx * 7.1 + 5.2);

    // Sculpted overhanging rock arch rib
    ctx.fillStyle = biome.midRock;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 135 + r1 * 55, 0);
    ctx.quadraticCurveTo(sx + 75, 170 + r2 * 60, sx + 48, 320 + r1 * 50);
    ctx.lineTo(sx + 38, viewHeight);
    ctx.lineTo(sx - 25, viewHeight);
    ctx.lineTo(sx - 25, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle rock rim highlight along arch inner curve
    ctx.strokeStyle = biome.stoneEdge;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx + 130 + r1 * 55, 0);
    ctx.quadraticCurveTo(sx + 75, 170 + r2 * 60, sx + 48, 320 + r1 * 50);
    ctx.stroke();

    // Natural stalactite cluster on midground ceiling
    ctx.fillStyle = biome.midRock;
    ctx.globalAlpha = 0.64;
    const stX = sx + 240 + r2 * 130;
    ctx.beginPath();
    ctx.moveTo(stX - 45, 0);
    ctx.lineTo(stX - 18, 95 + r1 * 45);
    ctx.lineTo(stX + 6, 48 + r2 * 25);
    ctx.lineTo(stX + 32, 118 + r1 * 48);
    ctx.lineTo(stX + 62, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Plane 3 (Foreground Framing Layer, parallax ~1.34x):
 * Fast-moving rock eaves, dark foreground roots, and dust streaks at screen margins.
 * Strictly constrained to outer top/bottom edges so player & obstacles remain 100% readable.
 */
export function renderForegroundCavernPlane(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  sampleX: number
): void {
  const px = camX * 1.34;
  const span = 640;
  const startSpan = Math.floor(px / span) * span;
  const isBurning = sampleX > 25000 && sampleX < 65000;

  ctx.save();
  for (let x = startSpan - span; x < px + viewWidth + span; x += span) {
    const sx = x - px;
    const idx = Math.round(x / span);
    const r1 = hash1D(idx * 11.3);
    const r2 = hash1D(idx * 17.9);

    // Top-edge dark rock overhang lip (stays <= 44px from top)
    ctx.fillStyle = '#07070A';
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 210 + r1 * 90, 0);
    ctx.lineTo(sx + 145 + r2 * 40, 32 + r1 * 14);
    ctx.lineTo(sx + 48, 22 + r2 * 16);
    ctx.lineTo(sx, 36);
    ctx.closePath();
    ctx.fill();

    // Bottom-edge swift foreground rock ridge (stays >= 682px, below floor line 620)
    ctx.beginPath();
    ctx.moveTo(sx + 180, viewHeight);
    ctx.lineTo(sx + 240 + r2 * 50, viewHeight - 36 - r1 * 18);
    ctx.lineTo(sx + 380 + r1 * 70, viewHeight - 24 - r2 * 16);
    ctx.lineTo(sx + 460, viewHeight);
    ctx.closePath();
    ctx.fill();

    // Occasional swift foreground root silhouette sweeping corner
    if (Math.abs(idx) % 2 === 0) {
      ctx.strokeStyle = isBurning ? '#1E110E' : '#120D0A';
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 10 + r1 * 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx + 470, -8);
      ctx.quadraticCurveTo(sx + 505, 28, sx + 540 + r2 * 30, 52);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Renders playable terrain platforms as organic sculpted cavern geology
 * while strictly matching their exact AABB collision boundaries.
 */
export function renderSculptedPlatform(
  ctx: CanvasRenderingContext2D,
  plat: Platform,
  stoneFill: string,
  stoneEdge: string,
  accentColor: string,
  worldXSample: number
): void {
  ctx.save();

  if (plat.surface === 'permeable') {
    if (plat.kind === 'root_bridge') {
      // Woven gnarled organic root bridge
      ctx.fillStyle = '#4A2E1B';
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.width, plat.height, 6);
      ctx.fill();

      // Bark grain & twisted root ribs
      ctx.fillStyle = '#6E452A';
      ctx.fillRect(plat.x + 2, plat.y + 1, plat.width - 4, 5);
      ctx.strokeStyle = 'rgba(232, 168, 73, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(plat.x + 8, plat.y + plat.height - 2);
      ctx.lineTo(plat.x + plat.width - 8, plat.y + plat.height - 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (plat.kind === 'crystal_ledge') {
      // Translucent faceted mineral ledge anchored in rock
      ctx.fillStyle = 'rgba(45, 212, 191, 0.25)';
      ctx.beginPath();
      ctx.moveTo(plat.x, plat.y);
      ctx.lineTo(plat.x + plat.width, plat.y);
      ctx.lineTo(plat.x + plat.width - 12, plat.y + plat.height);
      ctx.lineTo(plat.x + 12, plat.y + plat.height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#5EEAD4';
      ctx.fillRect(plat.x, plat.y, plat.width, 4);

      ctx.strokeStyle = 'rgba(94, 234, 212, 0.6)';
      ctx.lineWidth = 1.5;
      for (let cx = plat.x + 36; cx < plat.x + plat.width - 28; cx += 56) {
        ctx.beginPath();
        ctx.moveTo(cx - 5, plat.y + 8);
        ctx.lineTo(cx, plat.y + 13);
        ctx.lineTo(cx + 5, plat.y + 8);
        ctx.stroke();
      }
    } else if (plat.kind === 'mushroom_cap') {
      // Giant glowing spongy mushroom cap shelf
      ctx.fillStyle = 'rgba(99, 102, 241, 0.38)';
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.width, plat.height, 9);
      ctx.fill();

      ctx.fillStyle = '#7DD3FC';
      ctx.fillRect(plat.x + 4, plat.y, plat.width - 8, 5);

      ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
      for (let mx = plat.x + 26; mx < plat.x + plat.width - 24; mx += 48) {
        ctx.beginPath();
        ctx.ellipse(mx, plat.y + 10, 7, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Natural slatted rock/wood shelf
      ctx.fillStyle = 'rgba(217, 147, 56, 0.28)';
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = '#E8A849';
      ctx.fillRect(plat.x, plat.y, plat.width, 4);
      ctx.strokeStyle = 'rgba(232, 168, 73, 0.65)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plat.x, plat.y + plat.height - 1);
      ctx.lineTo(plat.x + plat.width, plat.y + plat.height - 1);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    return;
  }

  // Solid terrain: sculpted rocky faces with natural geological strata
  ctx.fillStyle = stoneFill;
  ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

  // Darker inner rock strata bands
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  if (plat.kind === 'floor') {
    ctx.beginPath();
    ctx.moveTo(plat.x, plat.y + 24);
    for (let sx = plat.x; sx <= plat.x + plat.width; sx += 48) {
      const wave = Math.sin(sx * 0.03) * 6;
      ctx.lineTo(sx, plat.y + 26 + wave);
    }
    ctx.lineTo(plat.x + plat.width, plat.y + plat.height);
    ctx.lineTo(plat.x, plat.y + plat.height);
    ctx.closePath();
    ctx.fill();
  } else if (plat.kind === 'ceiling') {
    ctx.beginPath();
    ctx.moveTo(plat.x, plat.y);
    ctx.lineTo(plat.x + plat.width, plat.y);
    for (let sx = plat.x + plat.width; sx >= plat.x; sx -= 48) {
      const wave = Math.cos(sx * 0.035) * 6;
      ctx.lineTo(sx, plat.y + plat.height - 22 + wave);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Carved geological rock seams
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.lineWidth = 1.4;
  const seamStep = 84;
  const startSeam = Math.ceil(plat.x / seamStep) * seamStep;
  for (let sx = startSeam; sx < plat.x + plat.width - 12; sx += seamStep) {
    const jitter = (hash1D(sx) - 0.5) * 14;
    ctx.beginPath();
    ctx.moveTo(sx, plat.y + 4);
    ctx.lineTo(sx + jitter, plat.y + plat.height * 0.5);
    ctx.lineTo(sx - jitter * 0.5, plat.y + plat.height - 4);
    ctx.stroke();
  }

  // Organic walkable/clingable rock crust (aligned strictly to collision surface)
  ctx.fillStyle = stoneEdge;
  if (plat.kind === 'floor' || plat.kind === 'lower_platform') {
    ctx.fillRect(plat.x, plat.y, plat.width, 6);
    // Mossy rim in Home sanctuary, ember veins in Burning Roots
    if (worldXSample < 1400) {
      ctx.fillStyle = '#5E7C3E';
      ctx.fillRect(plat.x, plat.y, Math.min(plat.width, 1300 - plat.x), 3);
    } else if (worldXSample > 25500 && worldXSample < 66000) {
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plat.x + 12, plat.y + 18);
      ctx.lineTo(plat.x + plat.width - 12, plat.y + 22);
      ctx.stroke();
    }
  } else if (plat.kind === 'ceiling') {
    ctx.fillRect(plat.x, plat.y + plat.height - 6, plat.width, 6);
  } else if (plat.kind === 'wall' || plat.kind === 'obstacle') {
    ctx.fillRect(plat.x, plat.y, plat.width, 5);
    ctx.fillRect(plat.x, plat.y + plat.height - 5, plat.width, 5);
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2;
    ctx.strokeRect(plat.x + 2, plat.y + 2, plat.width - 4, plat.height - 4);
  }

  ctx.restore();
}
