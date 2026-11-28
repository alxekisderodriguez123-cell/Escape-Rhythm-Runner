import type { AmbientProp, BiomePalette } from './types';
import { ATLAS_RECTS, PIXEL_SCALE, snapPx, worldAssets } from './worldAssets';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function lerpColor(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

export function sampleBiome(biomes: BiomePalette[], worldX: number): {
  current: BiomePalette;
  bgTop: string;
  bgBottom: string;
  farSilhouette: string;
  midRock: string;
  stoneFill: string;
  stoneEdge: string;
  accentColor: string;
  darkness: number;
} {
  let idx = 0;
  for (let i = 0; i < biomes.length; i++) {
    if (worldX >= biomes[i].startX) {
      idx = i;
    }
  }
  const current = biomes[idx];
  const next = biomes[idx + 1];
  if (!next) {
    return {
      current,
      bgTop: current.bgTop,
      bgBottom: current.bgBottom,
      farSilhouette: current.farSilhouette,
      midRock: current.midRock,
      stoneFill: current.stoneFill,
      stoneEdge: current.stoneEdge,
      accentColor: current.accentColor,
      darkness: current.darkness,
    };
  }

  const blendZone = 1400;
  const distToNext = next.startX - worldX;
  const t = distToNext < blendZone ? 1 - distToNext / blendZone : 0;

  return {
    current,
    bgTop: lerpColor(current.bgTop, next.bgTop, t),
    bgBottom: lerpColor(current.bgBottom, next.bgBottom, t),
    farSilhouette: lerpColor(current.farSilhouette, next.farSilhouette, t),
    midRock: lerpColor(current.midRock, next.midRock, t),
    stoneFill: lerpColor(current.stoneFill, next.stoneFill, t),
    stoneEdge: lerpColor(current.stoneEdge, next.stoneEdge, t),
    accentColor: lerpColor(current.accentColor, next.accentColor, t),
    darkness: current.darkness + (next.darkness - current.darkness) * t,
  };
}

function drawPixelSteppedLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / PIXEL_SCALE));
  const size = Math.max(PIXEL_SCALE, snapPx(thickness));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = snapPx(x0 + dx * t);
    const py = snapPx(y0 + dy * t);
    ctx.fillRect(px, py, size, size);
  }
}

export function renderAmbientProp(
  ctx: CanvasRenderingContext2D,
  prop: AmbientProp,
  elapsedTime: number,
  tremorStrength: number,
  fireIntensityBoost: number
): void {
  const rawSway = Math.sin(elapsedTime * 1.8 + prop.seed) * (1.8 + tremorStrength * 5.5);
  const sway = snapPx(rawSway);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (prop.flipX) {
    ctx.translate(Math.round(prop.x + prop.width * 0.5), 0);
    ctx.scale(-1, 1);
    ctx.translate(-Math.round(prop.x + prop.width * 0.5), 0);
  }

  switch (prop.kind) {
    case 'sunbeam': {
      // Stepped pixel-art diagonal light shaft with ordered dithering bands
      const stepY = 12;
      const rows = Math.ceil(prop.height / stepY);
      for (let r = 0; r < rows; r++) {
        const t = r / rows;
        const alpha = Math.max(0.03, 0.28 * (1 - t * 0.85));
        const rx = snapPx(prop.x + t * prop.width * 0.22);
        const rw = snapPx(prop.width * (0.52 + t * 0.48));
        const ry = snapPx(prop.y + r * stepY);
        ctx.fillStyle = `rgba(255, 224, 145, ${alpha.toFixed(3)})`;
        ctx.fillRect(rx, ry, rw, stepY);
        // Subtle brighter core ray
        if (r % 2 === 0) {
          ctx.fillStyle = `rgba(254, 243, 199, ${(alpha * 0.65).toFixed(3)})`;
          ctx.fillRect(rx + snapPx(rw * 0.22), ry, snapPx(rw * 0.42), stepY);
        }
      }
      break;
    }

    case 'home_hollow': {
      const hollowImg = worldAssets.getReadyImage('home_hollow');
      if (hollowImg) {
        const r = ATLAS_RECTS.homeHollow;
        ctx.drawImage(
          hollowImg,
          r.sx,
          r.sy,
          r.sw,
          r.sh,
          snapPx(prop.x),
          snapPx(prop.y),
          snapPx(prop.width),
          snapPx(prop.height)
        );
        // Subtle warm pixel den glow inside doorway
        const pulse = 0.22 + 0.08 * Math.sin(elapsedTime * 2.2);
        ctx.fillStyle = `rgba(245, 194, 92, ${pulse.toFixed(3)})`;
        ctx.fillRect(
          snapPx(prop.x + prop.width * 0.36),
          snapPx(prop.y + prop.height * 0.72),
          snapPx(prop.width * 0.28),
          snapPx(prop.height * 0.22)
        );
      } else {
        ctx.fillStyle = '#4A311F';
        ctx.fillRect(snapPx(prop.x), snapPx(prop.y), snapPx(prop.width), snapPx(prop.height));
      }
      break;
    }

    case 'giant_root': {
      const rootsImg = worldAssets.getReadyImage('giant_roots');
      const variant = prop.x > 1200 ? 1 : 0;
      if (rootsImg) {
        const r = ATLAS_RECTS.giantRoots[variant];
        ctx.drawImage(
          rootsImg,
          r.sx,
          r.sy,
          r.sw,
          r.sh,
          snapPx(prop.x + sway * 0.5),
          snapPx(prop.y),
          snapPx(prop.width),
          snapPx(prop.height)
        );
      } else {
        ctx.fillStyle = '#3E291B';
        ctx.fillRect(
          snapPx(prop.x + prop.width * 0.28 + sway * 0.5),
          snapPx(prop.y),
          snapPx(prop.width * 0.32),
          snapPx(prop.height)
        );
      }
      break;
    }

    case 'burning_root': {
      const rootsImg = worldAssets.getReadyImage('giant_roots');
      const r = ATLAS_RECTS.giantRoots[2];
      if (rootsImg) {
        ctx.drawImage(
          rootsImg,
          r.sx,
          r.sy,
          r.sw,
          r.sh,
          snapPx(prop.x + sway * 0.5),
          snapPx(prop.y),
          snapPx(prop.width),
          snapPx(prop.height)
        );
      } else {
        ctx.fillStyle = '#241410';
        ctx.fillRect(
          snapPx(prop.x + prop.width * 0.25),
          snapPx(prop.y),
          snapPx(prop.width * 0.32),
          snapPx(prop.height)
        );
      }
      // Flickering pixel ember sparks along burning root veins
      const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 7 + prop.seed) + fireIntensityBoost * 0.4;
      ctx.fillStyle = pulse > 0.7 ? '#FDE047' : '#FB923C';
      ctx.globalAlpha = Math.min(0.9, 0.45 + pulse * 0.35);
      for (let k = 0; k < 4; k++) {
        const sy = snapPx(prop.y + prop.height * (0.2 + k * 0.2));
        const sx = snapPx(prop.x + prop.width * (0.42 + (k % 2) * 0.14) + sway * 0.5);
        ctx.fillRect(sx, sy, PIXEL_SCALE * 2, PIXEL_SCALE * 2);
      }
      break;
    }

    case 'ruin_pillar': {
      const pillarImg = worldAssets.getReadyImage('ruin_pillar');
      const variant = Math.floor(prop.seed) % 2;
      if (pillarImg) {
        const r = ATLAS_RECTS.ruinPillars[variant];
        ctx.drawImage(
          pillarImg,
          r.sx,
          r.sy,
          r.sw,
          r.sh,
          snapPx(prop.x),
          snapPx(prop.y),
          snapPx(prop.width),
          snapPx(prop.height)
        );
      } else {
        ctx.fillStyle = '#383438';
        ctx.fillRect(snapPx(prop.x), snapPx(prop.y), snapPx(prop.width), snapPx(prop.height));
      }
      break;
    }

    case 'cavern_arch': {
      // Stepped pixel-art stone cavern rib/arch
      const archColor = 'rgba(26, 22, 28, 0.72)';
      const rimColor = 'rgba(110, 96, 108, 0.25)';
      ctx.fillStyle = archColor;
      const colW = snapPx(prop.width * 0.22);
      ctx.fillRect(snapPx(prop.x), snapPx(prop.y), colW, snapPx(prop.height));
      ctx.fillRect(snapPx(prop.x + prop.width - colW), snapPx(prop.y), colW, snapPx(prop.height));
      // Stepped arch vault top
      const steps = 6;
      for (let s = 0; s < steps; s++) {
        const inset = snapPx(colW * (s / steps));
        const bandH = snapPx((prop.height * 0.28) / steps);
        const by = snapPx(prop.y + s * bandH);
        ctx.fillRect(snapPx(prop.x) + inset, by, snapPx(prop.width) - inset * 2, bandH + PIXEL_SCALE);
      }
      ctx.fillStyle = rimColor;
      ctx.fillRect(snapPx(prop.x) + colW, snapPx(prop.y), PIXEL_SCALE, snapPx(prop.height));
      ctx.fillRect(snapPx(prop.x + prop.width - colW - PIXEL_SCALE), snapPx(prop.y), PIXEL_SCALE, snapPx(prop.height));
      break;
    }

    case 'stalactite_cluster': {
      const baseY = prop.inverted ? prop.y + prop.height : prop.y;
      const dir = prop.inverted ? -1 : 1;
      const teeth = [
        { ox: 0.14, w: 0.22, h: 0.65 },
        { ox: 0.45, w: 0.3, h: 1.0 },
        { ox: 0.78, w: 0.22, h: 0.72 },
      ];
      for (const t of teeth) {
        const cx = snapPx(prop.x + prop.width * t.ox);
        const maxW = snapPx(prop.width * t.w);
        const totalH = snapPx(prop.height * t.h);
        const slices = Math.max(3, Math.floor(totalH / (PIXEL_SCALE * 2)));
        for (let s = 0; s < slices; s++) {
          const frac = 1 - s / slices;
          const sw = Math.max(PIXEL_SCALE, snapPx(maxW * frac));
          const sy = snapPx(baseY + dir * s * PIXEL_SCALE * 2 - (dir < 0 ? PIXEL_SCALE * 2 : 0));
          ctx.fillStyle = '#0D0A0E';
          ctx.fillRect(cx - snapPx(sw * 0.5) - PIXEL_SCALE, sy, sw + PIXEL_SCALE * 2, PIXEL_SCALE * 2);
          ctx.fillStyle = '#2B242B';
          ctx.fillRect(cx - snapPx(sw * 0.5), sy, sw, PIXEL_SCALE * 2);
          if (sw >= PIXEL_SCALE * 2) {
            ctx.fillStyle = '#4B414D';
            ctx.fillRect(cx - snapPx(sw * 0.5), sy, PIXEL_SCALE, PIXEL_SCALE * 2);
          }
        }
      }
      break;
    }

    case 'crystal_cluster': {
      const crystalImg = worldAssets.getReadyImage('crystals_atlas');
      const variantIndex = Math.abs(Math.floor(prop.colorVariant ?? 0)) % 4;
      const r = ATLAS_RECTS.crystals[variantIndex];

      ctx.save();
      if (prop.inverted) {
        ctx.translate(0, snapPx(prop.y * 2 + prop.height));
        ctx.scale(1, -1);
      }

      if (crystalImg) {
        ctx.drawImage(
          crystalImg,
          r.sx,
          r.sy,
          r.sw,
          r.sh,
          snapPx(prop.x),
          snapPx(prop.y),
          snapPx(prop.width),
          snapPx(prop.height)
        );
      } else {
        const fallbackCols = ['#2DD4BF', '#A855F7', '#38BDF8', '#F59E0B'];
        ctx.fillStyle = fallbackCols[variantIndex];
        ctx.fillRect(snapPx(prop.x), snapPx(prop.y), snapPx(prop.width), snapPx(prop.height));
      }

      // Crisp pixel sparkle glint on crystal tip
      const glint = Math.sin(elapsedTime * 4.2 + prop.seed);
      if (glint > 0.55) {
        const gx = snapPx(prop.x + prop.width * 0.48);
        const gy = snapPx(prop.y + prop.height * 0.14);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(gx - PIXEL_SCALE, gy, PIXEL_SCALE * 3, PIXEL_SCALE);
        ctx.fillRect(gx, gy - PIXEL_SCALE, PIXEL_SCALE, PIXEL_SCALE * 3);
      }
      ctx.restore();
      break;
    }

    case 'glow_mushroom': {
      const mushImg = worldAssets.getReadyImage('mushrooms_atlas');
      const variantIndex = Math.abs(Math.floor(prop.colorVariant ?? 0)) % 3;
      const r = ATLAS_RECTS.mushrooms[variantIndex];
      const pulse = 0.55 + 0.45 * Math.sin(elapsedTime * 2.5 + prop.seed);

      // Subtle stepped pixel bioluminescence halo
      ctx.save();
      ctx.globalAlpha = 0.14 * pulse;
      ctx.fillStyle = variantIndex === 0 ? '#FDE68A' : '#67E8F9';
      ctx.fillRect(
        snapPx(prop.x - PIXEL_SCALE * 2),
        snapPx(prop.y - PIXEL_SCALE * 2),
        snapPx(prop.width + PIXEL_SCALE * 4),
        snapPx(prop.height * 0.52)
      );
      ctx.restore();

      if (mushImg) {
        ctx.drawImage(
          mushImg,
          r.sx,
          r.sy,
          r.sw,
          r.sh,
          snapPx(prop.x),
          snapPx(prop.y),
          snapPx(prop.width),
          snapPx(prop.height)
        );
      } else {
        ctx.fillStyle = variantIndex === 0 ? '#D97706' : '#6366F1';
        ctx.fillRect(snapPx(prop.x), snapPx(prop.y), snapPx(prop.width), snapPx(prop.height));
      }
      break;
    }

    case 'waterfall': {
      const wx = snapPx(prop.x);
      const wy = snapPx(prop.y);
      const ww = snapPx(prop.width);
      const wh = snapPx(prop.height);

      // Deep cyan translucent pixel column
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
      ctx.fillRect(wx + snapPx(ww * 0.2), wy, snapPx(ww * 0.6), wh);

      // Scrolling pixel water streaks
      const flowOffset = snapPx((elapsedTime * 220) % 48);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.68)';
      for (let sx = wx + PIXEL_SCALE * 3; sx < wx + ww - PIXEL_SCALE * 3; sx += PIXEL_SCALE * 5) {
        for (let sy = wy + flowOffset; sy < wy + wh - 18; sy += 48) {
          ctx.fillRect(sx, sy, PIXEL_SCALE, 18);
        }
      }

      // Pixelated ripple pool splash at waterfall base
      const splashPulse = Math.sin(elapsedTime * 8) > 0 ? 1 : 0;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.fillRect(wx - 12 - splashPulse * 6, wy + wh - 9, ww + 24 + splashPulse * 12, 6);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.fillRect(wx - 3, wy + wh - 15 - splashPulse * 3, ww + 6, 3);
      break;
    }

    case 'hanging_vine': {
      ctx.fillStyle = '#36532D';
      drawPixelSteppedLine(
        ctx,
        prop.x + prop.width * 0.3,
        prop.y,
        prop.x + prop.width * 0.35 + sway * 1.4,
        prop.y + prop.height,
        PIXEL_SCALE
      );
      // Small pixel leaves along the vine
      ctx.fillStyle = '#5F8242';
      for (let f = 0.25; f < 0.95; f += 0.28) {
        const lx = snapPx(prop.x + prop.width * 0.3 + sway * f);
        const ly = snapPx(prop.y + prop.height * f);
        ctx.fillRect(lx - PIXEL_SCALE, ly, PIXEL_SCALE * 3, PIXEL_SCALE * 2);
      }
      break;
    }

    case 'wall_crack': {
      const isHot = prop.x > 25000;
      ctx.fillStyle = 'rgba(10, 7, 6, 0.85)';
      const xA = prop.x + prop.width * 0.5;
      const yA = prop.y;
      const xB = prop.x + prop.width * 0.36;
      const yB = prop.y + prop.height * 0.34;
      const xC = prop.x + prop.width * 0.58;
      const yC = prop.y + prop.height * 0.62;
      const xD = prop.x + prop.width * 0.42;
      const yD = prop.y + prop.height;

      drawPixelSteppedLine(ctx, xA, yA, xB, yB, PIXEL_SCALE * 2);
      drawPixelSteppedLine(ctx, xB, yB, xC, yC, PIXEL_SCALE * 2);
      drawPixelSteppedLine(ctx, xC, yC, xD, yD, PIXEL_SCALE * 2);
      drawPixelSteppedLine(ctx, xB, yB, prop.x + prop.width * 0.14, prop.y + prop.height * 0.5, PIXEL_SCALE);
      drawPixelSteppedLine(ctx, xC, yC, prop.x + prop.width * 0.84, prop.y + prop.height * 0.78, PIXEL_SCALE);

      if (isHot) {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
        drawPixelSteppedLine(ctx, xB, yB, xC, yC, PIXEL_SCALE);
      }
      break;
    }

    case 'fg_rock':
    case 'fg_root':
      break;
  }

  ctx.restore();
}
