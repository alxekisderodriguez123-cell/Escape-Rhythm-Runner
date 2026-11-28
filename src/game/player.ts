import { creatureSprites, type ActionSpriteKey } from './sprites';
import {
  GAME_CONFIG,
  type BeatRingEffect,
  type DustParticle,
  type PlayerState,
} from './types';

export function renderPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: DustParticle[],
  beatRings: BeatRingEffect[],
  elapsedTime: number
): void {
  // 1. Beat-sync visual rings
  for (let i = 0; i < beatRings.length; i++) {
    const ring = beatRings[i];
    const t = ring.age / ring.duration;
    const alpha = Math.max(0, 1 - t);
    const radius = 14 + t * 38;
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 2.5 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Instant vertical switch beam (Spider-mode visual feedback)
  if (player.switchBeam) {
    const beam = player.switchBeam;
    const progress = beam.age / beam.duration;
    const alpha = Math.max(0, 1 - progress);
    const topY = Math.min(beam.fromY, beam.toY);
    const height = Math.abs(beam.toY - beam.fromY);

    ctx.save();
    const grad = ctx.createLinearGradient(beam.x - 16, 0, beam.x + 16, 0);
    const coreColor =
      beam.toGravity === -1
        ? `rgba(245, 194, 92, ${alpha * 0.94})`
        : `rgba(94, 214, 224, ${alpha * 0.94})`;
    const edgeColor =
      beam.toGravity === -1 ? 'rgba(245, 194, 92, 0)' : 'rgba(94, 214, 224, 0)';
    grad.addColorStop(0, edgeColor);
    grad.addColorStop(0.5, coreColor);
    grad.addColorStop(1, edgeColor);

    ctx.fillStyle = grad;
    const beamWidth = 28 * (1 - progress * 0.45);
    ctx.fillRect(beam.x - beamWidth * 0.5, topY, beamWidth, height);

    ctx.fillStyle = `rgba(255, 250, 235, ${alpha * 0.92})`;
    ctx.fillRect(beam.x - 2.5, topY, 5, height);
    ctx.restore();
  }

  // 3. Dust / ember / debris particles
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

  // 4. Sprite-sheet character rendering aligned to exact physics contact plane
  // Sprite cell is 192x156 (ratio 1.2307). Draw size 64x52 keeps the 46x38 hitbox snug on body/paws
  const drawW = 66;
  const drawH = 54;
  const cx = player.x + player.width * 0.5;
  const cy = player.y + player.height * 0.5;

  // Soft ground shadow directly beneath paws when grounded
  if (player.isGrounded && player.animState !== 'sleep' && player.animState !== 'dead') {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    const shadowY = player.gravityDir === 1 ? player.y + player.height - 1 : player.y + 1;
    ctx.beginPath();
    ctx.ellipse(cx - 2, shadowY, 18, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle horizontal speed wind streaks while sprinting
  if (player.animState === 'run' && !player.blockedByWall) {
    ctx.save();
    ctx.strokeStyle = 'rgba(252, 224, 155, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const sy = player.y + 10 + i * 11;
      const offset = ((elapsedTime * 320 + i * 37) % 28);
      ctx.beginPath();
      ctx.moveTo(player.x - 8 - offset, sy);
      ctx.lineTo(player.x - 24 - offset, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(cx, cy);
  if (player.gravityDir === -1) {
    ctx.scale(1, -1);
  }

  if (player.blockedFlashTimer > 0) {
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 12;
  }

  // Align sprite paws (which sit near y = drawH - 3 in each 192x156 cell) to hitbox bottom (player.height / 2)
  const destX = -drawW * 0.54;
  const destY = player.height * 0.5 - drawH + 4;

  let drawn = false;
  if (creatureSprites.isReady()) {
    if (player.animState === 'run') {
      const normalized = (player.strideDistance % GAME_CONFIG.STRIDE_CYCLE_PX) / GAME_CONFIG.STRIDE_CYCLE_PX;
      const frameIndex = Math.floor(normalized * 12) % 12;
      drawn = creatureSprites.drawRunFrame(ctx, frameIndex, destX, destY, drawW, drawH);
    } else {
      const actionMap: Record<Exclude<PlayerState['animState'], 'run'>, ActionSpriteKey> = {
        sleep: 'sleep',
        wake: 'wake',
        alert: 'alert',
        jump_anticipation: 'jump_anticipation',
        jump: 'jump_up',
        fall: 'fall_down',
        land: 'land_squash',
        switch: 'spider_switch',
        dead: 'dead',
      };
      const key = actionMap[player.animState];
      // Slight subtle breathing for sleep, trembling for alert
      if (player.animState === 'sleep') {
        const b = Math.sin(elapsedTime * 2.4) * 0.02;
        ctx.scale(1 + b * 0.5, 1 - b);
      } else if (player.animState === 'alert') {
        ctx.translate(Math.sin(elapsedTime * 36) * 0.9, 0);
      } else if (player.animState === 'dead') {
        ctx.globalAlpha = Math.max(0.25, 1 - player.deathTimer * 0.85);
      }
      drawn = creatureSprites.drawActionFrame(ctx, key, destX, destY, drawW, drawH);
    }
  }

  // Minimal fallback while PNG finishes decoding on initial millisecond
  if (!drawn) {
    ctx.fillStyle = '#F4B64D';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
