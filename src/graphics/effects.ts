export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface DamagePopup {
  x: number;
  y: number;
  vy: number;
  value: number;
  life: number;
  maxLife: number;
  color: string;
  big?: boolean;
}

export interface RingEffect {
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface WaveBeamEffect {
  x: number;
  y: number;
  angle: number;
  length: number;
  halfWidth: number;
  life: number;
  maxLife: number;
  color: string;
}

export class EffectsManager {
  public particles: Particle[] = [];
  public popups: DamagePopup[] = [];
  public rings: RingEffect[] = [];
  public waveBeams: WaveBeamEffect[] = [];
  public shakeTimer = 0;
  public shakeIntensity = 0;

  public clear(): void {
    this.particles.length = 0;
    this.popups.length = 0;
    this.rings.length = 0;
    this.waveBeams.length = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
  }

  public addShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  public spawnSparks(x: number, y: number, color: string, count = 6): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 28 + Math.random() * 62;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.16 + Math.random() * 0.15,
        maxLife: 0.31,
        size: Math.random() < 0.5 ? 2 : 1,
        color,
      });
    }
  }

  public spawnDamagePopup(
    x: number,
    y: number,
    value: number,
    color = '#fff4d6',
    big = false
  ): void {
    this.popups.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y - 8,
      vy: big ? -36 : -28,
      value: Math.round(value),
      life: 0.52,
      maxLife: 0.52,
      color,
      big,
    });
  }

  public spawnRing(
    x: number,
    y: number,
    startRadius: number,
    endRadius: number,
    duration: number,
    color: string,
    lineWidth = 3
  ): void {
    this.rings.push({
      x,
      y,
      startRadius,
      endRadius,
      life: duration,
      maxLife: duration,
      color,
      lineWidth,
    });
  }

  public spawnWaveBeam(
    x: number,
    y: number,
    angle: number,
    length: number,
    halfWidth: number,
    duration: number,
    color: string
  ): void {
    this.waveBeams.push({
      x,
      y,
      angle,
      length,
      halfWidth,
      life: duration,
      maxLife: duration,
      color,
    });
  }

  public update(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.91;
      p.vy *= 0.91;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const d = this.popups[i];
      d.y += d.vy * dt;
      d.vy *= 0.9;
      d.life -= dt;
      if (d.life <= 0) this.popups.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.waveBeams.length - 1; i >= 0; i--) {
      this.waveBeams[i].life -= dt;
      if (this.waveBeams[i].life <= 0) this.waveBeams.splice(i, 1);
    }
  }

  public getShakeOffset(): { x: number; y: number } {
    if (this.shakeTimer <= 0 || this.shakeIntensity <= 0) return { x: 0, y: 0 };
    return {
      x: Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity),
      y: Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity),
    };
  }
}
