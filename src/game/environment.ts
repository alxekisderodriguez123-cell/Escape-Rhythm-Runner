import type { AmbientProp, BiomePalette } from './types';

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

export function renderAmbientProp(
  ctx: CanvasRenderingContext2D,
  prop: AmbientProp,
  elapsedTime: number,
  tremorStrength: number,
  fireIntensityBoost: number
): void {
  const sway = Math.sin(elapsedTime * 1.8 + prop.seed) * (1.8 + tremorStrength * 5.5);

  ctx.save();
  if (prop.flipX) {
    ctx.translate(prop.x + prop.width * 0.5, 0);
    ctx.scale(-1, 1);
    ctx.translate(-(prop.x + prop.width * 0.5), 0);
  }

  switch (prop.kind) {
    case 'sunbeam': {
      const grad = ctx.createLinearGradient(
        prop.x,
        prop.y,
        prop.x + prop.width * 0.65,
        prop.y + prop.height
      );
      grad.addColorStop(0, 'rgba(255, 224, 145, 0.34)');
      grad.addColorStop(0.55, 'rgba(245, 194, 92, 0.14)');
      grad.addColorStop(1, 'rgba(245, 194, 92, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y);
      ctx.lineTo(prop.x + prop.width * 0.55, prop.y);
      ctx.lineTo(prop.x + prop.width, prop.y + prop.height);
      ctx.lineTo(prop.x + prop.width * 0.2, prop.y + prop.height);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'home_hollow': {
      const cx = prop.x + prop.width * 0.5;
      const baseY = prop.y + prop.height;

      // Massive intertwined trunk & root arch
      ctx.fillStyle = '#4A311F';
      ctx.beginPath();
      ctx.moveTo(prop.x - 16, baseY);
      ctx.quadraticCurveTo(prop.x + 25, prop.y + 38, cx, prop.y - 10);
      ctx.quadraticCurveTo(prop.x + prop.width - 25, prop.y + 38, prop.x + prop.width + 16, baseY);
      ctx.closePath();
      ctx.fill();

      // Inner warm den cavity
      ctx.fillStyle = '#1B110B';
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 48, 66, 56, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(cx + 66, baseY);
      ctx.lineTo(cx - 66, baseY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(244, 182, 77, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 48, 66, 56, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();

      // Cozy moss beds
      ctx.fillStyle = '#4E6B38';
      ctx.beginPath();
      ctx.ellipse(prop.x + 34, baseY - 12, 28, 10, -0.2, 0, Math.PI * 2);
      ctx.ellipse(prop.x + prop.width - 34, baseY - 12, 28, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'giant_root': {
      ctx.fillStyle = '#3E291B';
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.25, prop.y);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.65 + sway,
        prop.y + prop.height * 0.45,
        prop.x + prop.width * 0.15 + sway * 0.5,
        prop.y + prop.height
      );
      ctx.lineTo(prop.x + prop.width * 0.36 + sway * 0.5, prop.y + prop.height);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.85 + sway,
        prop.y + prop.height * 0.45,
        prop.x + prop.width * 0.58,
        prop.y
      );
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(130, 88, 56, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.36, prop.y + 8);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.7 + sway,
        prop.y + prop.height * 0.45,
        prop.x + prop.width * 0.24 + sway * 0.5,
        prop.y + prop.height - 8
      );
      ctx.stroke();
      break;
    }

    case 'burning_root': {
      ctx.fillStyle = '#241410';
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.22, prop.y);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.68 + sway,
        prop.y + prop.height * 0.5,
        prop.x + prop.width * 0.25,
        prop.y + prop.height
      );
      ctx.lineTo(prop.x + prop.width * 0.48, prop.y + prop.height);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.88 + sway,
        prop.y + prop.height * 0.5,
        prop.x + prop.width * 0.55,
        prop.y
      );
      ctx.closePath();
      ctx.fill();

      const pulse = 0.6 + 0.4 * Math.sin(elapsedTime * 5 + prop.seed) + fireIntensityBoost * 0.35;
      ctx.strokeStyle = `rgba(249, 115, 22, ${Math.min(1, 0.78 * pulse)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.34, prop.y + 16);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.74 + sway,
        prop.y + prop.height * 0.48,
        prop.x + prop.width * 0.36,
        prop.y + prop.height - 14
      );
      ctx.stroke();
      break;
    }

    case 'ruin_pillar': {
      ctx.fillStyle = 'rgba(48, 42, 46, 0.62)';
      ctx.fillRect(prop.x, prop.y, prop.width, prop.height);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1.5;
      for (let by = prop.y + 42; by < prop.y + prop.height - 20; by += 48) {
        ctx.beginPath();
        ctx.moveTo(prop.x, by);
        ctx.lineTo(prop.x + prop.width, by);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(72, 64, 68, 0.7)';
      ctx.fillRect(prop.x - 6, prop.y, prop.width + 12, 16);
      break;
    }

    case 'cavern_arch': {
      ctx.fillStyle = 'rgba(30, 26, 32, 0.55)';
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y);
      ctx.lineTo(prop.x + prop.width, prop.y);
      ctx.lineTo(prop.x + prop.width, prop.y + prop.height);
      ctx.lineTo(prop.x + prop.width * 0.78, prop.y + prop.height);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.5,
        prop.y + prop.height * 0.2,
        prop.x + prop.width * 0.22,
        prop.y + prop.height
      );
      ctx.lineTo(prop.x, prop.y + prop.height);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'stalactite_cluster': {
      ctx.fillStyle = '#2B242B';
      const baseY = prop.inverted ? prop.y + prop.height : prop.y;
      const dir = prop.inverted ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(prop.x, baseY);
      ctx.lineTo(prop.x + prop.width * 0.2, baseY + dir * prop.height * 0.65);
      ctx.lineTo(prop.x + prop.width * 0.38, baseY + dir * prop.height * 0.35);
      ctx.lineTo(prop.x + prop.width * 0.55, baseY + dir * prop.height);
      ctx.lineTo(prop.x + prop.width * 0.76, baseY + dir * prop.height * 0.45);
      ctx.lineTo(prop.x + prop.width * 0.9, baseY + dir * prop.height * 0.72);
      ctx.lineTo(prop.x + prop.width, baseY);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'crystal_cluster': {
      // Geologically embedded crystals rooted into stone with radial rock reflection glow
      const palettes = [
        ['#2DD4BF', '#99F6E4', 'rgba(45, 212, 191, 0.22)'],
        ['#A855F7', '#E9D5FF', 'rgba(168, 85, 247, 0.20)'],
        ['#38BDF8', '#BAE6FD', 'rgba(56, 189, 248, 0.22)'],
        ['#F59E0B', '#FDE68A', 'rgba(245, 158, 11, 0.18)'], // warm amber cave crystal
      ];
      const variantIndex = Math.abs(Math.floor(prop.colorVariant ?? 0)) % palettes.length;
      const [mainCol, highlightCol, glowCol] = palettes[variantIndex];
      const shimmer = 0.74 + 0.26 * Math.sin(elapsedTime * 3.1 + prop.seed);

      ctx.save();
      if (prop.inverted) {
        ctx.translate(prop.x + prop.width * 0.5, prop.y + prop.height * 0.5);
        ctx.scale(1, -1);
        ctx.translate(-(prop.x + prop.width * 0.5), -(prop.y + prop.height * 0.5));
      }

      const baseY = prop.y + prop.height;

      // Radial ambient reflection onto surrounding cave rock
      const glow = ctx.createRadialGradient(
        prop.x + prop.width * 0.5,
        baseY - prop.height * 0.35,
        8,
        prop.x + prop.width * 0.5,
        baseY - prop.height * 0.35,
        prop.width * 1.1
      );
      glow.addColorStop(0, glowCol);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(
        prop.x - prop.width * 0.6,
        prop.y - 30,
        prop.width * 2.2,
        prop.height + 60
      );

      // Rock socket bed anchoring crystal into geology
      ctx.fillStyle = '#1E1B24';
      ctx.beginPath();
      ctx.ellipse(prop.x + prop.width * 0.5, baseY - 2, prop.width * 0.54, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const shards = [
        { ox: 0.18, w: 0.24, h: 0.62, tilt: -0.25 },
        { ox: 0.45, w: 0.32, h: 0.96, tilt: 0.04 },
        { ox: 0.74, w: 0.24, h: 0.58, tilt: 0.27 },
      ];

      for (const s of shards) {
        const sx = prop.x + prop.width * s.ox;
        const sw = prop.width * s.w;
        const sh = prop.height * s.h;

        ctx.save();
        ctx.translate(sx, baseY);
        ctx.rotate(s.tilt);
        ctx.globalAlpha = 0.82 * shimmer;
        ctx.fillStyle = mainCol;
        ctx.beginPath();
        ctx.moveTo(-sw * 0.5, 0);
        ctx.lineTo(-sw * 0.34, -sh * 0.76);
        ctx.lineTo(0, -sh);
        ctx.lineTo(sw * 0.38, -sh * 0.72);
        ctx.lineTo(sw * 0.5, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = highlightCol;
        ctx.globalAlpha = 0.52 * shimmer;
        ctx.beginPath();
        ctx.moveTo(-sw * 0.34, -sh * 0.76);
        ctx.lineTo(0, -sh);
        ctx.lineTo(0, 0);
        ctx.lineTo(-sw * 0.15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case 'glow_mushroom': {
      const glowPulse = 0.65 + 0.35 * Math.sin(elapsedTime * 2.5 + prop.seed);
      const variants = [
        { cap: '#D97706', gill: '#FDE68A' },
        { cap: '#6366F1', gill: '#67E8F9' },
        { cap: '#8B5CF6', gill: '#7DD3FC' },
      ];
      const variantIndex = Math.abs(Math.floor(prop.colorVariant ?? 0)) % variants.length;
      const pal = variants[variantIndex];
      const stemX = prop.x + prop.width * 0.5 + sway * 0.35;
      const baseY = prop.y + prop.height;
      const capY = prop.y + prop.height * 0.32;

      ctx.save();
      ctx.globalAlpha = 0.25 * glowPulse;
      ctx.fillStyle = pal.gill;
      ctx.beginPath();
      ctx.arc(stemX, capY, prop.width * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(stemX - prop.width * 0.1, baseY);
      ctx.quadraticCurveTo(stemX - prop.width * 0.06, capY + 10, stemX - prop.width * 0.08, capY);
      ctx.lineTo(stemX + prop.width * 0.08, capY);
      ctx.quadraticCurveTo(stemX + prop.width * 0.06, capY + 10, stemX + prop.width * 0.12, baseY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.gill;
      ctx.globalAlpha = 0.85 * glowPulse;
      ctx.beginPath();
      ctx.ellipse(stemX, capY + 4, prop.width * 0.44, prop.height * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = pal.cap;
      ctx.beginPath();
      ctx.ellipse(stemX, capY, prop.width * 0.48, prop.height * 0.28, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(stemX - prop.width * 0.16, capY - prop.height * 0.11, Math.max(2.5, prop.width * 0.06), 0, Math.PI * 2);
      ctx.arc(stemX + prop.width * 0.14, capY - prop.height * 0.14, Math.max(2, prop.width * 0.05), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'waterfall': {
      const flowOffset = (elapsedTime * 210) % 48;
      const grad = ctx.createLinearGradient(prop.x, prop.y, prop.x + prop.width, prop.y);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.5, 'rgba(125, 211, 252, 0.34)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(prop.x, prop.y, prop.width, prop.height);

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = 2;
      for (let sx = prop.x + prop.width * 0.25; sx < prop.x + prop.width * 0.8; sx += 18) {
        for (let sy = prop.y + flowOffset; sy < prop.y + prop.height - 20; sy += 48) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + 24);
          ctx.stroke();
        }
      }

      ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
      ctx.beginPath();
      ctx.ellipse(prop.x + prop.width * 0.5, prop.y + prop.height - 4, prop.width * 0.72, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hanging_vine': {
      ctx.strokeStyle = '#4B6B3C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.3, prop.y);
      ctx.quadraticCurveTo(
        prop.x + prop.width * 0.3 + sway * 1.4,
        prop.y + prop.height * 0.55,
        prop.x + prop.width * 0.35 + sway * 2,
        prop.y + prop.height
      );
      ctx.stroke();
      break;
    }

    case 'wall_crack': {
      ctx.strokeStyle = 'rgba(12, 8, 6, 0.78)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.5, prop.y);
      ctx.lineTo(prop.x + prop.width * 0.36, prop.y + prop.height * 0.34);
      ctx.lineTo(prop.x + prop.width * 0.58, prop.y + prop.height * 0.62);
      ctx.lineTo(prop.x + prop.width * 0.42, prop.y + prop.height);
      ctx.stroke();

      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(prop.x + prop.width * 0.36, prop.y + prop.height * 0.34);
      ctx.lineTo(prop.x + prop.width * 0.12, prop.y + prop.height * 0.52);
      ctx.moveTo(prop.x + prop.width * 0.58, prop.y + prop.height * 0.62);
      ctx.lineTo(prop.x + prop.width * 0.85, prop.y + prop.height * 0.78);
      ctx.stroke();
      break;
    }

    case 'fg_rock':
    case 'fg_root':
      break;
  }

  ctx.restore();
}
