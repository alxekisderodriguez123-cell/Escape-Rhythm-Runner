import type { DustParticle, PlayerState } from './types';

/**
 * Canvas 2D renderer for the protagonist creature matching the reference sheets:
 * Golden ochre rounded body, cream chest fluff, 4 paws, small brown-tipped ears,
 * expressive dark eyes, rosy cheeks, and large bushy tail with jagged brown band.
 */
export function renderPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: DustParticle[],
  elapsedTime: number
): void {
  // 1. Instant vertical switch beam (Spider-mode visual feedback)
  if (player.switchBeam) {
    const beam = player.switchBeam;
    const progress = beam.age / beam.duration;
    const alpha = Math.max(0, 1 - progress);
    const topY = Math.min(beam.fromY, beam.toY);
    const height = Math.abs(beam.toY - beam.fromY);

    ctx.save();
    const grad = ctx.createLinearGradient(beam.x - 14, 0, beam.x + 14, 0);
    const coreColor =
      beam.toGravity === -1
        ? `rgba(245, 194, 92, ${alpha * 0.92})`
        : `rgba(94, 214, 224, ${alpha * 0.92})`;
    const edgeColor =
      beam.toGravity === -1 ? 'rgba(245, 194, 92, 0)' : 'rgba(94, 214, 224, 0)';
    grad.addColorStop(0, edgeColor);
    grad.addColorStop(0.5, coreColor);
    grad.addColorStop(1, edgeColor);

    ctx.fillStyle = grad;
    const beamWidth = 26 * (1 - progress * 0.45);
    ctx.fillRect(beam.x - beamWidth * 0.5, topY, beamWidth, height);

    ctx.fillStyle = `rgba(255, 250, 235, ${alpha * 0.9})`;
    ctx.fillRect(beam.x - 2.5, topY, 5, height);
    ctx.restore();
  }

  // 2. Dust / ember / debris particles
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const alpha = Math.max(0, 1 - p.age / p.duration);
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * (1 - (p.age / p.duration) * 0.35), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Creature sprite
  const cx = player.x + player.width * 0.5;
  const cy = player.y + player.height * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  if (player.gravityDir === -1) {
    ctx.scale(1, -1);
  }

  if (player.animState === 'sleep') {
    drawSleepingCreature(ctx, elapsedTime);
    ctx.restore();
    return;
  }

  if (player.animState === 'dead') {
    drawDeadCreature(ctx, player.deathTimer);
    ctx.restore();
    return;
  }

  const isAlert = player.animState === 'alert';
  const isAirborne = !player.isGrounded && !isAlert;
  const isJump = player.animState === 'jump';

  const airStretch = isAirborne
    ? Math.max(-0.08, Math.min(0.11, (player.vy * player.gravityDir) / 5200))
    : 0;
  ctx.scale(1 - airStretch * 0.45, 1 + airStretch);

  if (isAirborne) {
    const tilt = isJump ? -0.14 : 0.12;
    ctx.rotate(tilt);
  }

  const ochreMain = '#F4B64D';
  const ochreLight = '#FCE09B';
  const brownDark = '#4D2B18';
  const brownMid = '#733F20';
  const blushColor = 'rgba(234, 114, 62, 0.55)';

  const stride = isAlert
    ? 0
    : player.isGrounded
      ? Math.sin(player.runCycle)
      : isJump
        ? 0.78
        : -0.5;
  const oppStride = isAlert
    ? 0
    : player.isGrounded
      ? Math.sin(player.runCycle + Math.PI)
      : isJump
        ? -0.62
        : 0.4;
  const bodyBob = isAlert
    ? Math.sin(elapsedTime * 34) * 0.9
    : player.isGrounded
      ? Math.abs(Math.cos(player.runCycle)) * -2.0
      : 0;

  if (player.blockedFlashTimer > 0) {
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 12;
  } else {
    // Subtle warm silhouette rim glow from character sheet
    ctx.shadowColor = 'rgba(252, 224, 155, 0.35)';
    ctx.shadowBlur = 8;
  }

  // --- Large bushy tail with zig-zag brown band (behind body) ---
  ctx.save();
  ctx.translate(-14, 1 + bodyBob);
  const tailWag = isAlert
    ? Math.sin(elapsedTime * 18) * 0.16
    : Math.sin(player.tailPhase) * 0.15;
  ctx.rotate((isAirborne ? -0.25 : -0.45) + tailWag);

  // Tail base (warm ochre)
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.moveTo(-2, 3);
  ctx.quadraticCurveTo(-24, -4, -22, -22);
  ctx.quadraticCurveTo(-13, -30, -3, -24);
  ctx.quadraticCurveTo(8, -14, -2, 3);
  ctx.closePath();
  ctx.fill();

  // Zig-zag brown middle band on tail
  ctx.fillStyle = brownMid;
  ctx.beginPath();
  ctx.moveTo(-17, -7);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, -6);
  ctx.lineTo(-1, -10);
  ctx.lineTo(1, -16);
  ctx.lineTo(-5, -13);
  ctx.lineTo(-10, -18);
  ctx.lineTo(-15, -13);
  ctx.lineTo(-20, -16);
  ctx.closePath();
  ctx.fill();

  // Cream tail tip highlight
  ctx.fillStyle = ochreLight;
  ctx.beginPath();
  ctx.ellipse(-12, -22, 5.5, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = brownDark;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-2, 3);
  ctx.quadraticCurveTo(-24, -4, -22, -22);
  ctx.quadraticCurveTo(-13, -30, -3, -24);
  ctx.quadraticCurveTo(8, -14, -2, 3);
  ctx.stroke();
  ctx.restore();

  // --- Far legs (2 back/far paws) ---
  ctx.fillStyle = brownMid;
  drawLeg(ctx, -10 + oppStride * 4.2, 10 + bodyBob * 0.4, 5, 9.5, oppStride * 0.4);
  drawLeg(ctx, 8 + stride * 4.2, 10 + bodyBob * 0.4, 5, 9.5, stride * 0.4);

  // --- Rounded body ---
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.ellipse(-1, 4 + bodyBob, 14.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cream chest & belly fluff
  ctx.fillStyle = ochreLight;
  ctx.beginPath();
  ctx.ellipse(5, 6 + bodyBob, 8.5, 6.2, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // --- Near legs (2 front/near paws, 4 legs total) ---
  ctx.fillStyle = ochreMain;
  drawLeg(ctx, -8 + stride * 4.8, 10 + bodyBob * 0.4, 5.4, 10, stride * 0.44);
  drawLeg(ctx, 9 + oppStride * 4.8, 10 + bodyBob * 0.4, 5.4, 10, oppStride * 0.44);

  ctx.fillStyle = brownDark;
  ctx.beginPath();
  ctx.ellipse(-8 + stride * 6.5, 18, 3.1, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(9 + oppStride * 6.5, 18, 3.1, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Head ---
  ctx.save();
  ctx.translate(9.5, -4.5 + bodyBob);
  if (isAlert) {
    ctx.rotate(-0.08);
  }

  // Far ear (with dark chocolate tip)
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.moveTo(1, -8);
  ctx.lineTo(5.5, -20);
  ctx.lineTo(8.5, -7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = brownDark;
  ctx.beginPath();
  ctx.moveTo(3.4, -14);
  ctx.lineTo(5.5, -20);
  ctx.lineTo(7.2, -13);
  ctx.closePath();
  ctx.fill();

  // Head base
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 9.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cheek highlight + rosy blush
  ctx.fillStyle = ochreLight;
  ctx.beginPath();
  ctx.ellipse(2.5, 2.8, 6.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blushColor;
  ctx.beginPath();
  ctx.ellipse(1.5, 2.2, 3, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Near pointed ear with dark brown tip
  ctx.fillStyle = ochreMain;
  ctx.beginPath();
  ctx.moveTo(-5.5, -6);
  ctx.lineTo(-8, -20);
  ctx.lineTo(1, -9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = brownDark;
  ctx.beginPath();
  ctx.moveTo(-6.6, -12.5);
  ctx.lineTo(-8, -20);
  ctx.lineTo(-2.6, -13.5);
  ctx.closePath();
  ctx.fill();

  // Expressive eye
  ctx.fillStyle = '#1E120C';
  ctx.beginPath();
  ctx.ellipse(4.8, -1, isAlert ? 2.8 : 2.4, isAlert ? 3.4 : 3.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(5.5, -2.1, 1.05, 0, Math.PI * 2);
  ctx.fill();

  // Tiny nose
  ctx.fillStyle = brownDark;
  ctx.beginPath();
  ctx.ellipse(10, 0.5, 1.6, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Alert exclamation mark during earthquake reaction
  if (isAlert) {
    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('!', 1, -22);
  }

  ctx.restore();
  ctx.restore();
}

function drawSleepingCreature(ctx: CanvasRenderingContext2D, elapsedTime: number): void {
  const breathe = Math.sin(elapsedTime * 2.4) * 1.1;

  // Curled tail hugging body
  ctx.fillStyle = '#F4B64D';
  ctx.beginPath();
  ctx.ellipse(-10, 6, 12, 8.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#733F20';
  ctx.beginPath();
  ctx.ellipse(-12, 5, 6.5, 5.5, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Curled torso
  ctx.fillStyle = '#F4B64D';
  ctx.beginPath();
  ctx.ellipse(0, 8 + breathe * 0.4, 14, 9.5 + breathe * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Resting head tucked onto front paws
  ctx.save();
  ctx.translate(8, 3 + breathe * 0.5);
  ctx.fillStyle = '#F4B64D';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.8, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Relaxed ears
  ctx.fillStyle = '#4D2B18';
  ctx.beginPath();
  ctx.moveTo(-5, -5);
  ctx.lineTo(-10, -14);
  ctx.lineTo(-1, -7);
  ctx.closePath();
  ctx.fill();

  // Closed peaceful sleeping eye
  ctx.strokeStyle = '#3B2012';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(3.5, -0.5, 2.5, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.restore();
}

function drawDeadCreature(ctx: CanvasRenderingContext2D, deathTimer: number): void {
  ctx.save();
  ctx.rotate(Math.min(0.45, deathTimer * 2.5));
  ctx.globalAlpha = Math.max(0.25, 1 - deathTimer * 0.9);

  // Body
  ctx.fillStyle = '#F4B64D';
  ctx.beginPath();
  ctx.ellipse(0, 6, 14, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#F4B64D';
  ctx.beginPath();
  ctx.ellipse(9, -2, 10, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dizzy X eye
  ctx.strokeStyle = '#3B2012';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(11, -5);
  ctx.lineTo(15, -1);
  ctx.moveTo(15, -5);
  ctx.lineTo(11, -1);
  ctx.stroke();

  // Spinning stars
  for (let i = 0; i < 2; i++) {
    const a = deathTimer * 8 + i * Math.PI;
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(8 + Math.cos(a) * 12, -16 + Math.sin(a) * 4, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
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
