export class GameLoop {
  private rafId: number | null = null;
  private lastTime = 0;
  private running = false;
  private hitstopTimer = 0;
  private onUpdate: (dt: number) => void;
  private onRender: () => void;

  constructor(onUpdate: (dt: number) => void, onRender: () => void) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;
  }

  public triggerHitstop(durationSec: number): void {
    this.hitstopTimer = Math.max(this.hitstopTimer, durationSec);
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (now: number): void => {
    if (!this.running) return;
    const rawDt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
    } else {
      this.onUpdate(rawDt);
    }

    this.onRender();
    this.rafId = requestAnimationFrame(this.tick);
  };
}
