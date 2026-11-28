import type { DustParticle, PlayerState } from './types';

/**
 * Provisional Canvas 2D renderer for the main character:
 * Small adorable creature with rounded body, 4 legs, small upright ears,
 * and a large bushy tail in golden ochre and warm brown.
 */
export function renderPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: DustParticle[]
): void {
  // 1. Render instant vertical switch beam (Spider-mode visual feedback)
  if (player.switchBeam) {
    const beam = player.switchBeam;
    const progress = beam.age / beam.duration;
    const alpha = Math.max(0, 1 - progress);
    const topY = Math.min(beam.fromY, beam.toY);
    const height = Math.abs(beam.toY - beam.fromY);

    ctx.save();
    const grad = ctx.createLinearGradient(beam.x - 10, 0, beam.x + 10, 0);
    const coreColor =
      beam.toGravity === -1 ? `rgba(245, 194, 92, ${alpha * 0.9})` : `rgba(94, 214, 224, ${alpha * 0.9})`;
    const edgeColor =
      beam.toGravity === -1 ? `rgba(245, 194, 92, 0)` : `rgba(94, 214, 224, 0)`;
    grad.addColorStop(0, edgeColor);
    grad.addColorStop(0.5, coreColor);
    grad.addColorStop(1, edgeColor);

    ctx.fillStyle = grad;
    const beamWidth = 22 * (1 - progress * 0.5);
    ctx.fillRect(beam.x - beamWidth * 0.5, topY, beamWidth, height);

    // Crisp inner flash core
    ctx.fillStyle = `rgba(255, 250, 235, ${alpha * 0.85})`;
    ctx.fillRect(beam.x - 2, topY, 4, height);
    ctx.restore();
  }

  // 2. Render dust particles
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const alpha = Math.max(0, 1 - p.age / p.duration);
    ctx.save();
    ctx.globalAlpha = alpha * 0.8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * (1 - (p.age / p.duration) * 0.4), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Render creature sprite in Canvas 2D
  const cx = player.x + player.width * 0.5;
  const cy = player.y + player.height * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  if (player.gravityDir === -1) {
    ctx.scale(1, -1);
  }

  // Subtle squash/stretch when airborne
  const airStretch = player.isGrounded
    ? 0
    : Math.max(-0.08, Math.min(0.1, (player.vy * player.gravityDir) / 5500));
  ctx.scale(1 - airStretch * 0.5, 1 + airStretch);

  const ochreMain = '#E8A849';
  const ochreLight = '#F6C978';
  const brownDark = '#5C3317';
  const brownMid = '#7D4722';

  const stride = player.isGrounded ? Math.sin(player.runCycle) : 0.65;
  const oppStride = player.isGrounded ? Math.sin(player.runCycle + Math.PI) : -0.45;
  const bodyBob = player.isGrounded ? Math.abs(Math.cos(player.runCycle)) * -1.8 : 0;

  // Blocked flash outline tint if gesture was rejected
  if (player.blockedFlashTimer > 0) {
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 12;
  }

  // --- Large bushy tail (behind body) ---
  ctx.save();
  ctx.translate(-14, 1 + bodyBob);
  const tailWag = player.isGrounded ? Math.sin(player.runCycle * 0.9) * 0.14 : -0.18;
  ctx.rotate(-0.45 + tailWag);

  // Tail base (warm brown collar)
  ctx.fillStyle = brownMid;
  ctx.beginPath();
  ctx.ellipse(-6, -4, 9, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy ochre tail plume
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(-22, -6, -21, -20);
  ctx.quadraticCurveTo(-13, -24, -7, -17);
  ctx.quadraticCurveTo(-2, -23, 3, -15);
  ctx.quadraticCurveTo(6, -4, -4, 2);
  ctx.closePath();
  ctx.fill();

  // Cream/light ochre tip highlight
  ctx.fillStyle = ochreLight;
  ctx.beginPath();
  ctx.ellipse(-14, -15, 5, 3.5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- Back pair of legs (far side, slightly darker) ---
  ctx.fillStyle = brownMid;
  drawLeg(ctx, -10 + oppStride * 4, 10 + bodyBob * 0.4, 5, 9, oppStride * 0.35);
  drawLeg(ctx, 8 + stride * 4, 10 + bodyBob * 0.4, 5, 9, stride * 0.35);

  // --- Rounded body ---
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.ellipse(-1, 4 + bodyBob, 14.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft belly highlight
  ctx.fillStyle = ochreLight;
  ctx.beginPath();
  ctx.ellipse(2, 7 + bodyBob, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Front pair of legs (near side, 4 legs total) ---
  ctx.fillStyle = ochreMain;
  drawLeg(ctx, -8 + stride * 4.5, 10 + bodyBob * 0.4, 5.2, 9.5, stride * 0.4);
  drawLeg(ctx, 9 + oppStride * 4.5, 10 + bodyBob * 0.4, 5.2, 9.5, oppStride * 0.4);

  // Brown paw tips on front legs
  ctx.fillStyle = brownDark;
  ctx.beginPath();
  ctx.ellipse(-8 + stride * 6, 17.5, 3, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(9 + oppStride * 6, 17.5, 3, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Head ---
  ctx.save();
  ctx.translate(9, -4 + bodyBob);

  // Far small ear
  ctx.fillStyle = brownDark;
  ctx.beginPath();
  ctx.moveTo(1, -8);
  ctx.lineTo(5, -18);
  ctx.lineTo(8, -7);
  ctx.closePath();
  ctx.fill();

  // Head base (rounded)
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cheek highlight
  ctx.fillStyle = ochreLight;
  ctx.beginPath();
  ctx.ellipse(2, 2.5, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Near small pointed ear with brown tip
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.moveTo(-5, -6);
  ctx.lineTo(-7, -18);
  ctx.lineTo(1, -9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = brownDark;
  ctx.beginPath();
  ctx.moveTo(-5.8, -11);
  ctx.lineTo(-7, -18);
  ctx.lineTo(-1.8, -12.2);
  ctx.closePath();
  ctx.fill();

  // Cute eye (facing right)
  ctx.fillStyle = '#1E140E';
  ctx.beginPath();
  ctx.ellipse(4.5, -1, 2.3, 2.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(5.2, -2, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Small brown nose
  ctx.fillStyle = brownDark;
  ctx.beginPath();
  ctx.ellipse(9.5, 0.5, 1.6, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -1, w, h, 2.5);
  ctx.fill();
  ctx.restore();
}
