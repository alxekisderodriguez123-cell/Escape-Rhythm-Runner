import type { AmbientProp, BiomePalette } from './types';
import { worldAssets } from './worldAssets';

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

  const blendZone = 1500;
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

export function renderAmbientProp(
  ctx: CanvasRenderingContext2D,
  prop: AmbientProp,
  elapsedTime: number,
  tremorStrength: number,
  fireIntensityBoost: number
): void {
  const sway = Math.sin(elapsedTime * 1.7 + prop.seed) * (1.8 + tremorStrength * 5.2);

  ctx.save();
  ctx.imageSmoothingEnabled = true;

  if (prop.flipX) {
    ctx.translate(prop.x + prop.width * 0.5, 0);
    ctx.scale(-1, 1);
    ctx.translate(-(prop.x + prop.width * 0.5), 0);
  }

  switch (prop.kind) {
    case 'sunbeam': {
      // Soft painterly diagonal golden light shaft matching the MP4 opening & exit rays
      const pulse = 0.88 + 0.12 * Math.sin(elapsedTime * 1.6 + prop.seed);
      const grad = ctx.createLinearGradient(prop.x, prop.y, prop.x + prop.width * 0.45, prop.y + prop.height);
      grad.addColorStop(0, `rgba(254, 243, 199, ${(0.32 * pulse).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(251, 191, 36, ${(0.16 * pulse).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.08, prop.y);
      ctx.lineTo(prop.x + prop.width * 0.52, prop.y);
      ctx.lineTo(prop.x + prop.width, prop.y + prop.height);
      ctx.lineTo(prop.x + prop.width * 0.14, prop.y + prop.height);
      ctx.closePath();
      ctx.fill();

      // Inner brighter ray core
      const coreGrad = ctx.createLinearGradient(prop.x, prop.y, prop.x + prop.width * 0.4, prop.y + prop.height);
      coreGrad.addColorStop(0, `rgba(255, 251, 235, ${(0.24 * pulse).toFixed(3)})`);
      coreGrad.addColorStop(0.7, 'rgba(254, 240, 138, 0.04)');
      coreGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.2, prop.y);
      ctx.lineTo(prop.x + prop.width * 0.4, prop.y);
      ctx.lineTo(prop.x + prop.width * 0.72, prop.y + prop.height);
      ctx.lineTo(prop.x + prop.width * 0.36, prop.y + prop.height);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'home_hollow': {
      const stamp = worldAssets.homeHollow;
      if (stamp) {
        ctx.drawImage(stamp, prop.x, prop.y, prop.width, prop.height);
      } else {
        ctx.fillStyle = '#4A311F';
        ctx.fillRect(prop.x, prop.y, prop.width, prop.height);
      }
      // Gentle living hearth glow inside the root den
      const pulse = 0.2 + 0.08 * Math.sin(elapsedTime * 2.1);
      const cx = prop.x + prop.width * 0.5;
      const cy = prop.y + prop.height * 0.78;
      const warmGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, prop.width * 0.28);
      warmGlow.addColorStop(0, `rgba(253, 224, 71, ${pulse.toFixed(3)})`);
      warmGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = warmGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, prop.width * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'giant_root': {
      const idx = prop.x > 1200 ? 1 : 0;
      const stamp = worldAssets.giantRoots[idx] ?? worldAssets.giantRoots[0];
      if (stamp) {
        ctx.drawImage(stamp, prop.x + sway * 0.45, prop.y, prop.width, prop.height);
      } else {
        ctx.fillStyle = '#3E291B';
        ctx.fillRect(prop.x + prop.width * 0.3, prop.y, prop.width * 0.34, prop.height);
      }
      break;
    }

    case 'burning_root': {
      const stamp = worldAssets.giantRoots[2];
      if (stamp) {
        ctx.drawImage(stamp, prop.x + sway * 0.45, prop.y, prop.width, prop.height);
      } else {
        ctx.fillStyle = '#241410';
        ctx.fillRect(prop.x + prop.width * 0.28, prop.y, prop.width * 0.34, prop.height);
      }
      // Animated ember glow & rising firelight wisps along charred bark
      const pulse = 0.55 + 0.45 * Math.sin(elapsedTime * 6.5 + prop.seed) + fireIntensityBoost * 0.45;
      const cx = prop.x + prop.width * 0.48 + sway * 0.45;
      const cy = prop.y + prop.height * 0.55;
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, prop.width * 0.58);
      glow.addColorStop(0, `rgba(251, 146, 60, ${Math.min(0.42, 0.16 * pulse).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, prop.width * 0.58, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pulse > 0.75 ? '#FEF08A' : '#FB923C';
      for (let k = 0; k < 4; k++) {
        const ey = prop.y + prop.height * (0.18 + k * 0.2) - ((elapsedTime * 28 + k * 17) % 24);
        const ex = prop.x + prop.width * (0.42 + ((k % 2) * 0.14)) + sway * 0.45;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'ruin_pillar': {
      const variant = Math.floor(prop.seed) % 2;
      const stamp = worldAssets.ruinPillars[variant] ?? worldAssets.ruinPillars[0];
      if (stamp) {
        ctx.drawImage(stamp, prop.x, prop.y, prop.width, prop.height);
      } else {
        ctx.fillStyle = '#383438';
        ctx.fillRect(prop.x, prop.y, prop.width, prop.height);
      }
      break;
    }

    case 'cavern_arch': {
      // Hand-inked organic stone vault rib
      const colW = prop.width * 0.2;
      ctx.fillStyle = 'rgba(24, 19, 22, 0.68)';
      ctx.strokeStyle = 'rgba(10, 7, 8, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y);
      ctx.lineTo(prop.x + prop.width, prop.y);
      ctx.lineTo(prop.x + prop.width, prop.y + prop.height);
      ctx.lineTo(prop.x + prop.width - colW, prop.y + prop.height);
      ctx.bezierCurveTo(
        prop.x + prop.width - colW * 0.9,
        prop.y + prop.height * 0.25,
        prop.x + prop.width * 0.68,
        prop.y + 42,
        prop.x + prop.width * 0.5,
        prop.y + 42
      );
      ctx.bezierCurveTo(
        prop.x + prop.width * 0.32,
        prop.y + 42,
        prop.x + colW * 0.9,
        prop.y + prop.height * 0.25,
        prop.x + colW,
        prop.y + prop.height
      );
      ctx.lineTo(prop.x, prop.y + prop.height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(196, 170, 145, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(prop.x + colW, prop.y + prop.height - 6);
      ctx.bezierCurveTo(
        prop.x + colW * 0.9,
        prop.y + prop.height * 0.25,
        prop.x + prop.width * 0.32,
        prop.y + 44,
        prop.x + prop.width * 0.5,
        prop.y + 44
      );
      ctx.stroke();
      break;
    }

    case 'stalactite_cluster': {
      const baseY = prop.inverted ? prop.y + prop.height : prop.y;
      const dir = prop.inverted ? -1 : 1;
      const teeth = [
        { ox: 0.16, w: 0.22, h: 0.65 },
        { ox: 0.48, w: 0.32, h: 1.0 },
        { ox: 0.8, w: 0.22, h: 0.72 },
      ];
      for (const t of teeth) {
        const cx = prop.x + prop.width * t.ox;
        const hw = prop.width * t.w * 0.5;
        const tipY = baseY + dir * prop.height * t.h;
        const grad = ctx.createLinearGradient(cx - hw, baseY, cx + hw, tipY);
        grad.addColorStop(0, '#3D3233');
        grad.addColorStop(1, '#1A1416');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#0D090B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - hw, baseY);
        ctx.quadraticCurveTo(cx - hw * 0.4, baseY + dir * prop.height * t.h * 0.55, cx, tipY);
        ctx.quadraticCurveTo(cx + hw * 0.35, baseY + dir * prop.height * t.h * 0.55, cx + hw, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(214, 198, 185, 0.2)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - hw * 0.45, baseY + dir * 4);
        ctx.lineTo(cx, tipY - dir * 4);
        ctx.stroke();
      }
      break;
    }

    case 'crystal_cluster': {
      const idx = Math.abs(Math.floor(prop.colorVariant ?? 0)) % Math.max(1, worldAssets.crystals.length);
      const stamp = worldAssets.crystals[idx];

      ctx.save();
      if (prop.inverted) {
        ctx.translate(0, prop.y * 2 + prop.height);
        ctx.scale(1, -1);
      }

      if (stamp) {
        ctx.drawImage(stamp, prop.x, prop.y, prop.width, prop.height);
      } else {
        ctx.fillStyle = '#2DD4BF';
        ctx.fillRect(prop.x, prop.y, prop.width, prop.height);
      }

      // Soft star-sparkle glint on crystal apex
      const glint = Math.sin(elapsedTime * 3.8 + prop.seed);
      if (glint > 0.45) {
        const a = (glint - 0.45) * 1.7;
        const gx = prop.x + prop.width * 0.53;
        const gy = prop.y + prop.height * 0.14;
        ctx.globalAlpha = Math.min(0.9, a);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 7, 1.8, 0, 0, Math.PI * 2);
        ctx.ellipse(gx, gy, 1.8, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'glow_mushroom': {
      const idx = Math.abs(Math.floor(prop.colorVariant ?? 0)) % Math.max(1, worldAssets.mushrooms.length);
      const stamp = worldAssets.mushrooms[idx];
      const pulse = 0.58 + 0.42 * Math.sin(elapsedTime * 2.4 + prop.seed);

      const cx = prop.x + prop.width * 0.5;
      const cy = prop.y + prop.height * 0.34;
      const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, prop.width * 0.78);
      halo.addColorStop(
        0,
        idx === 0
          ? `rgba(253, 224, 71, ${(0.22 * pulse).toFixed(3)})`
          : `rgba(103, 232, 249, ${(0.28 * pulse).toFixed(3)})`
      );
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, prop.width * 0.78, 0, Math.PI * 2);
      ctx.fill();

      if (stamp) {
        ctx.drawImage(stamp, prop.x, prop.y, prop.width, prop.height);
      } else {
        ctx.fillStyle = idx === 0 ? '#D97706' : '#6366F1';
        ctx.fillRect(prop.x, prop.y, prop.width, prop.height);
      }
      break;
    }

    case 'luminous_pool': {
      const stamp = worldAssets.luminousPool;
      const pulse = 0.75 + 0.25 * Math.sin(elapsedTime * 2.6 + prop.seed);
      if (stamp) {
        ctx.globalAlpha = pulse;
        ctx.drawImage(stamp, prop.x, prop.y, prop.width, prop.height);
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.beginPath();
        ctx.ellipse(prop.x + prop.width * 0.5, prop.y + prop.height * 0.5, prop.width * 0.45, prop.height * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'stone_rubble': {
      const idx = Math.floor(prop.seed) % Math.max(1, worldAssets.rubble.length);
      const stamp = worldAssets.rubble[idx];
      if (stamp) {
        ctx.drawImage(stamp, prop.x, prop.y, prop.width, prop.height);
      } else {
        ctx.fillStyle = '#4A3B33';
        ctx.fillRect(prop.x, prop.y, prop.width, prop.height);
      }
      break;
    }

    case 'waterfall': {
      const streamGrad = ctx.createLinearGradient(prop.x, 0, prop.x + prop.width, 0);
      streamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      streamGrad.addColorStop(0.25, 'rgba(56, 189, 248, 0.32)');
      streamGrad.addColorStop(0.5, 'rgba(186, 230, 253, 0.54)');
      streamGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.32)');
      streamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = streamGrad;
      ctx.fillRect(prop.x, prop.y, prop.width, prop.height);

      // Smooth falling foam ribbons
      const flowOffset = (elapsedTime * 260) % 64;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (let sx = prop.x + prop.width * 0.22; sx <= prop.x + prop.width * 0.78; sx += 16) {
        for (let sy = prop.y + flowOffset - 32; sy < prop.y + prop.height - 20; sy += 64) {
          ctx.beginPath();
          ctx.moveTo(sx, Math.max(prop.y, sy));
          ctx.lineTo(sx, Math.min(prop.y + prop.height - 6, sy + 28));
          ctx.stroke();
        }
      }

      // Luminous pool ripple & mist splash at waterfall base
      const ripple = 1 + 0.12 * Math.sin(elapsedTime * 6.5);
      const baseX = prop.x + prop.width * 0.5;
      const baseY = prop.y + prop.height - 4;
      const splashGrad = ctx.createRadialGradient(baseX, baseY, 4, baseX, baseY, prop.width * 0.9 * ripple);
      splashGrad.addColorStop(0, 'rgba(224, 242, 254, 0.75)');
      splashGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.32)');
      splashGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = splashGrad;
      ctx.beginPath();
      ctx.ellipse(baseX, baseY, prop.width * 0.85 * ripple, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hanging_vine': {
      ctx.strokeStyle = '#141B0E';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.3, prop.y);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.32 + sway * 0.7,
        prop.y + prop.height * 0.55,
        prop.x + prop.width * 0.36 + sway * 1.4,
        prop.y + prop.height
      );
      ctx.stroke();

      ctx.strokeStyle = '#3E5B2A';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Painted leaves along vine
      ctx.fillStyle = '#5F8242';
      for (let f = 0.22; f < 0.94; f += 0.24) {
        const lx = prop.x + prop.width * 0.32 + sway * f * 1.2;
        const ly = prop.y + prop.height * f;
        ctx.beginPath();
        ctx.ellipse(lx + 5, ly, 7, 3.2, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'wall_crack': {
      const isHot = prop.x > 25000;
      const xA = prop.x + prop.width * 0.5;
      const yA = prop.y;
      const xB = prop.x + prop.width * 0.36;
      const yB = prop.y + prop.height * 0.34;
      const xC = prop.x + prop.width * 0.58;
      const yC = prop.y + prop.height * 0.64;
      const xD = prop.x + prop.width * 0.42;
      const yD = prop.y + prop.height;

      ctx.strokeStyle = 'rgba(10, 6, 5, 0.82)';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(xA, yA);
      ctx.lineTo(xB, yB);
      ctx.lineTo(xC, yC);
      ctx.lineTo(xD, yD);
      ctx.moveTo(xB, yB);
      ctx.lineTo(prop.x + prop.width * 0.14, prop.y + prop.height * 0.52);
      ctx.moveTo(xC, yC);
      ctx.lineTo(prop.x + prop.width * 0.84, prop.y + prop.height * 0.78);
      ctx.stroke();

      if (isHot) {
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xB, yB);
        ctx.lineTo(xC, yC);
        ctx.stroke();
      }
      break;
    }

    case 'fg_rock':
    case 'fg_root':
      break;
  }

  ctx.restore();
}
