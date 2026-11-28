import { GAME_CONFIG } from './types';

export class Camera {
  public x = 0;
  public y = 0;
  public viewWidth = 1280;
  public viewHeight = GAME_CONFIG.WORLD_HEIGHT;
  public scale = 1;

  public resize(cssWidth: number, cssHeight: number): void {
    const safeWidth = Math.max(1, cssWidth);
    const safeHeight = Math.max(1, cssHeight);
    this.viewHeight = GAME_CONFIG.WORLD_HEIGHT;
    this.scale = safeHeight / this.viewHeight;
    this.viewWidth = safeWidth / this.scale;
  }

  public snapToPlayer(playerX: number, levelLength: number): void {
    const leadOffset = this.viewWidth * 0.24;
    const maxCamX = Math.max(0, levelLength - this.viewWidth);
    this.x = Math.max(0, Math.min(maxCamX, playerX - leadOffset));
    this.y = 0;
  }

  public update(playerX: number, levelLength: number, dt: number): void {
    const leadOffset = Math.min(this.viewWidth * 0.26, 320);
    const targetX = playerX - leadOffset;
    const maxCamX = Math.max(0, levelLength - this.viewWidth);
    const clampedTargetX = Math.max(0, Math.min(maxCamX, targetX));

    // Smooth horizontal follow with fast convergence so auto-runner never drifts off-frame
    const followFactor = 1 - Math.exp(-14 * dt);
    this.x += (clampedTargetX - this.x) * followFactor;
    this.y = 0;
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
