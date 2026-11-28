import { GAME_CONFIG } from './types';

export class Camera {
  public x = 0;
  public y = 0;
  public viewWidth = 1280;
  public viewHeight = GAME_CONFIG.WORLD_HEIGHT;
  public scale = 1;

  // Cinematic dynamic offsets
  public zoomPulse = 1;
  private zoomTarget = 1;
  private impulseX = 0;
  private impulseY = 0;
  private verticalOffset = 0;

  public resize(cssWidth: number, cssHeight: number): void {
    const safeWidth = Math.max(1, cssWidth);
    const safeHeight = Math.max(1, cssHeight);
    this.viewHeight = GAME_CONFIG.WORLD_HEIGHT;
    this.scale = safeHeight / this.viewHeight;
    this.viewWidth = safeWidth / this.scale;
  }

  public snapToPlayer(playerX: number, levelLength: number): void {
    // Keep player framed around ~42% of screen width (within 40%-45% target range)
    const frameRatio = 0.42;
    const leadOffset = this.viewWidth * frameRatio;
    const maxCamX = Math.max(0, levelLength - this.viewWidth);
    this.x = Math.max(0, Math.min(maxCamX, playerX - leadOffset));
    this.y = 0;
    this.verticalOffset = 0;
    this.impulseX = 0;
    this.impulseY = 0;
    this.zoomPulse = 1;
    this.zoomTarget = 1;
  }

  public triggerImpulse(ix: number, iy: number, zoom = 1): void {
    this.impulseX = Math.max(-18, Math.min(18, this.impulseX + ix));
    this.impulseY = Math.max(-22, Math.min(22, this.impulseY + iy));
    if (zoom > this.zoomTarget) {
      this.zoomTarget = Math.min(1.045, zoom);
    }
  }

  public update(playerX: number, playerY: number, levelLength: number, dt: number): void {
    const frameRatio = 0.42;
    const leadOffset = this.viewWidth * frameRatio;
    const targetX = playerX - leadOffset;
    const maxCamX = Math.max(0, levelLength - this.viewWidth);
    const clampedTargetX = Math.max(0, Math.min(maxCamX, targetX));

    // Snappy horizontal follow
    const followX = 1 - Math.exp(-16 * dt);
    this.x += (clampedTargetX - this.x) * followX;

    // Gentle damped vertical tracking bounded so jumps feel expressive without motion sickness
    const neutralPlayerY = 340;
    const desiredVert = Math.max(-36, Math.min(26, (playerY - neutralPlayerY) * 0.14));
    const followY = 1 - Math.exp(-5.5 * dt);
    this.verticalOffset += (desiredVert - this.verticalOffset) * followY;

    // Decay cinematic camera impulses & zoom pulses
    const decay = Math.exp(-9 * dt);
    this.impulseX *= decay;
    this.impulseY *= decay;

    this.zoomTarget += (1 - this.zoomTarget) * (1 - Math.exp(-5 * dt));
    this.zoomPulse += (this.zoomTarget - this.zoomPulse) * (1 - Math.exp(-11 * dt));

    this.y = this.verticalOffset;
  }

  public getEffectiveOffset(): { dx: number; dy: number } {
    return {
      dx: this.impulseX,
      dy: this.verticalOffset + this.impulseY,
    };
  }

  public screenToWorld(clientX: number, clientY: number, rect: DOMRect): { x: number; y: number } {
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    return {
      x: this.x + localX / this.scale,
      y: this.y + localY / this.scale,
    };
  }
}
