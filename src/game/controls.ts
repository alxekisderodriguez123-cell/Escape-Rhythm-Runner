import type { GestureEvent, GestureType } from './types';

export interface GestureThresholds {
  swipeMinDistancePx: number;
  swipeMaxDurationMs: number;
  swipeDirectionRatio: number;
  tapMaxDistancePx: number;
  tapMaxDurationMs: number;
}

const DEFAULT_THRESHOLDS: GestureThresholds = {
  swipeMinDistancePx: 26,
  swipeMaxDurationMs: 450,
  swipeDirectionRatio: 1.15,
  tapMaxDistancePx: 16,
  tapMaxDurationMs: 260,
};

interface ActivePointer {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startTime: number;
  resolved: boolean;
}

export type GestureHandler = (gesture: GestureEvent) => void;

export class TouchGestureController {
  private readonly element: HTMLElement;
  private readonly onGesture: GestureHandler;
  private readonly onAnyInteraction?: () => void;
  private readonly thresholds: GestureThresholds;
  private activePointer: ActivePointer | null = null;

  constructor(
    element: HTMLElement,
    onGesture: GestureHandler,
    onAnyInteraction?: () => void,
    thresholds: Partial<GestureThresholds> = {}
  ) {
    this.element = element;
    this.onGesture = onGesture;
    this.onAnyInteraction = onAnyInteraction;
    this.thresholds = { ...DEFAULT_THRESHOLDS, ...thresholds };

    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerCancel = this.handlePointerCancel.bind(this);

    this.attach();
  }

  private attach(): void {
    this.element.addEventListener('pointerdown', this.handlePointerDown, { passive: false });
    this.element.addEventListener('pointermove', this.handlePointerMove, { passive: false });
    this.element.addEventListener('pointerup', this.handlePointerUp, { passive: false });
    this.element.addEventListener('pointercancel', this.handlePointerCancel);
    this.element.addEventListener('lostpointercapture', this.handlePointerCancel);
  }

  public dispose(): void {
    this.element.removeEventListener('pointerdown', this.handlePointerDown);
    this.element.removeEventListener('pointermove', this.handlePointerMove);
    this.element.removeEventListener('pointerup', this.handlePointerUp);
    this.element.removeEventListener('pointercancel', this.handlePointerCancel);
    this.element.removeEventListener('lostpointercapture', this.handlePointerCancel);
    this.activePointer = null;
  }

  private handlePointerDown(e: PointerEvent): void {
    // Only track one primary pointer at a time so multi-finger rests cannot trigger duplicate gestures
    if (this.activePointer !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    this.onAnyInteraction?.();

    this.activePointer = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      startTime: performance.now(),
      resolved: false,
    };

    try {
      this.element.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable in synthetic environments
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.activePointer || e.pointerId !== this.activePointer.pointerId) return;
    if (this.activePointer.resolved) return;

    e.preventDefault();
    this.activePointer.lastX = e.clientX;
    this.activePointer.lastY = e.clientY;

    const dx = e.clientX - this.activePointer.startX;
    const dy = e.clientY - this.activePointer.startY;
    const dt = performance.now() - this.activePointer.startTime;

    if (dt > this.thresholds.swipeMaxDurationMs) return;

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (
      absY >= this.thresholds.swipeMinDistancePx &&
      absY >= absX * this.thresholds.swipeDirectionRatio
    ) {
      const type: GestureType = dy < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN';
      this.activePointer.resolved = true;
      this.emit(type, dx, dy, dt, e.clientX, e.clientY);
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.activePointer || e.pointerId !== this.activePointer.pointerId) return;

    e.preventDefault();
    const pointer = this.activePointer;
    this.activePointer = null;

    try {
      if (this.element.hasPointerCapture(e.pointerId)) {
        this.element.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    if (pointer.resolved) return;

    const dx = e.clientX - pointer.startX;
    const dy = e.clientY - pointer.startY;
    const dt = performance.now() - pointer.startTime;
    const distance = Math.hypot(dx, dy);

    if (distance <= this.thresholds.tapMaxDistancePx && dt <= this.thresholds.tapMaxDurationMs) {
      this.emit('TAP', dx, dy, dt, e.clientX, e.clientY);
    } else if (
      dt <= this.thresholds.swipeMaxDurationMs &&
      Math.abs(dy) >= this.thresholds.swipeMinDistancePx &&
      Math.abs(dy) >= Math.abs(dx) * this.thresholds.swipeDirectionRatio
    ) {
      const type: GestureType = dy < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN';
      this.emit(type, dx, dy, dt, e.clientX, e.clientY);
    }
  }

  private handlePointerCancel(e: PointerEvent): void {
    if (!this.activePointer || e.pointerId !== this.activePointer.pointerId) return;
    this.activePointer = null;
  }

  private emit(
    type: GestureType,
    dx: number,
    dy: number,
    durationMs: number,
    clientX: number,
    clientY: number
  ): void {
    this.onGesture({
      type,
      timestamp: performance.now(),
      dx,
      dy,
      durationMs,
      clientX,
      clientY,
    });
  }
}
