export interface JoystickVisual {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

export class InputManager {
  private keys = new Set<string>();
  private pointerId: number | null = null;
  private originClientX = 0;
  private originClientY = 0;
  private currentClientX = 0;
  private currentClientY = 0;
  private readonly maxRadiusPx = 52;
  private readonly deadZonePx = 6;
  private canvas: HTMLCanvasElement;
  private onFirstInteract?: () => void;

  public moveX = 0;
  public moveY = 0;
  public lastFacingX = 1;
  public lastFacingY = 0;

  constructor(canvas: HTMLCanvasElement, onFirstInteract?: () => void) {
    this.canvas = canvas;
    this.onFirstInteract = onFirstInteract;
    this.bindEvents();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: false });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: false });
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.onFirstInteract?.();
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    this.recompute();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    this.recompute();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.pointerId = null;
    this.recompute();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    e.preventDefault();
    this.onFirstInteract?.();
    if (this.pointerId !== null) return;
    this.pointerId = e.pointerId;
    this.originClientX = e.clientX;
    this.originClientY = e.clientY;
    this.currentClientX = e.clientX;
    this.currentClientY = e.clientY;
    this.recompute();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.pointerId !== e.pointerId) return;
    e.preventDefault();
    this.currentClientX = e.clientX;
    this.currentClientY = e.clientY;
    this.recompute();
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.pointerId !== e.pointerId) return;
    this.pointerId = null;
    this.recompute();
  };

  private recompute(): void {
    let x = 0;
    let y = 0;

    if (this.pointerId !== null) {
      const dx = this.currentClientX - this.originClientX;
      const dy = this.currentClientY - this.originClientY;
      const dist = Math.hypot(dx, dy);
      if (dist > this.deadZonePx) {
        const clamped = Math.min(dist, this.maxRadiusPx);
        const ratio = clamped / this.maxRadiusPx;
        x = (dx / dist) * ratio;
        y = (dy / dist) * ratio;
      }
    } else {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
      const len = Math.hypot(x, y);
      if (len > 0) {
        x /= len;
        y /= len;
      }
    }

    this.moveX = x;
    this.moveY = y;

    const len = Math.hypot(x, y);
    if (len > 0.15) {
      this.lastFacingX = x / len;
      this.lastFacingY = y / len;
    }
  }

  public getJoystickVisual(): JoystickVisual {
    if (this.pointerId === null) {
      return { active: false, originX: 0, originY: 0, knobX: 0, knobY: 0 };
    }
    const rect = this.canvas.getBoundingClientRect();
    const dx = this.currentClientX - this.originClientX;
    const dy = this.currentClientY - this.originClientY;
    const dist = Math.hypot(dx, dy);
    const scale = dist > this.maxRadiusPx ? this.maxRadiusPx / dist : 1;
    const knobClientX = this.originClientX + dx * scale;
    const knobClientY = this.originClientY + dy * scale;

    return {
      active: true,
      originX: (this.originClientX - rect.left) / Math.max(rect.width, 1),
      originY: (this.originClientY - rect.top) / Math.max(rect.height, 1),
      knobX: (knobClientX - rect.left) / Math.max(rect.width, 1),
      knobY: (knobClientY - rect.top) / Math.max(rect.height, 1),
    };
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }
}
