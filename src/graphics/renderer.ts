import { PALETTE, VIEW_HEIGHT } from '../data/config';
import type { JoystickVisual } from '../engine/input';
import type { EffectsManager } from './effects';
import type { SpriteBank, SpriteVariant } from './sprites';

export interface RenderableEntity {
  x: number;
  y: number;
  sprite: SpriteVariant;
  flipX: boolean;
  flash: boolean;
  stunned?: boolean;
  shadowRadius: number;
}

export interface RenderProjectile {
  x: number;
  y: number;
  radius: number;
  color: string;
  coreColor: string;
}

export interface TelegraphLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number;
}

export interface RenderSnapshot {
  cameraX: number;
  cameraY: number;
  playerX: number;
  playerY: number;
  entities: RenderableEntity[];
  projectiles: RenderProjectile[];
  gems: Array<{ x: number; y: number }>;
  telegraphs: TelegraphLine[];
  effects: EffectsManager;
  joystick: JoystickVisual;
}

function tileHash(tx: number, ty: number): number {
  let h = Math.imul(tx, 374761393) ^ Math.imul(ty, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 100;
}

export class PixelRenderer {
  private displayCanvas: HTMLCanvasElement;
  private displayCtx: CanvasRenderingContext2D;
  private bufferCanvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprites: SpriteBank;

  public viewWidth = 480;
  public viewHeight = VIEW_HEIGHT;

  constructor(displayCanvas: HTMLCanvasElement, sprites: SpriteBank) {
    this.displayCanvas = displayCanvas;
    this.displayCtx = displayCanvas.getContext('2d')!;
    this.sprites = sprites;

    this.bufferCanvas = document.createElement('canvas');
    this.ctx = this.bufferCanvas.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  public resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(window.innerWidth, 1);
    const cssH = Math.max(window.innerHeight, 1);
    this.displayCanvas.width = Math.floor(cssW * dpr);
    this.displayCanvas.height = Math.floor(cssH * dpr);

    const aspect = cssW / cssH;
    this.viewHeight = VIEW_HEIGHT;
    this.viewWidth = Math.max(320, Math.min(560, Math.round(VIEW_HEIGHT * aspect)));

    this.bufferCanvas.width = this.viewWidth;
    this.bufferCanvas.height = this.viewHeight;
    this.ctx.imageSmoothingEnabled = false;
    this.displayCtx.imageSmoothingEnabled = false;
  };

  public render(snap: RenderSnapshot): void {
    const ctx = this.ctx;
    const shake = snap.effects.getShakeOffset();
    const camX = Math.round(snap.cameraX - this.viewWidth / 2) + shake.x;
    const camY = Math.round(snap.cameraY - this.viewHeight / 2) + shake.y;

    this.drawGround(ctx, camX, camY);
    this.drawFaithAura(ctx, snap.playerX - camX, snap.playerY - camY);
    this.drawWaveBeams(ctx, snap.effects, camX, camY);
    this.drawRings(ctx, snap.effects, camX, camY);
    this.drawGems(ctx, snap.gems, camX, camY);
    this.drawEntities(ctx, snap.entities, camX, camY);
    this.drawProjectiles(ctx, snap.projectiles, camX, camY);
    this.drawParticles(ctx, snap.effects, camX, camY);
    // 최상단 고대비 예고 레이어 (Soulstone Survivors 원칙: 내 무기 이펙트 위에 표시)
    this.drawTelegraphs(ctx, snap.telegraphs, camX, camY);
    this.drawPopups(ctx, snap.effects, camX, camY);
    this.drawJoystick(ctx, snap.joystick);

    this.displayCtx.imageSmoothingEnabled = false;
    this.displayCtx.clearRect(0, 0, this.displayCanvas.width, this.displayCanvas.height);
    this.displayCtx.drawImage(
      this.bufferCanvas,
      0,
      0,
      this.viewWidth,
      this.viewHeight,
      0,
      0,
      this.displayCanvas.width,
      this.displayCanvas.height
    );
  }

  private drawGround(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    const tileSize = 24;
    const startX = Math.floor(camX / tileSize) - 1;
    const startY = Math.floor(camY / tileSize) - 1;
    const endX = startX + Math.ceil(this.viewWidth / tileSize) + 3;
    const endY = startY + Math.ceil(this.viewHeight / tileSize) + 3;

    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const sx = tx * tileSize - camX;
        const sy = ty * tileSize - camY;
        const hash = tileHash(tx, ty);

        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.groundBase : PALETTE.groundAlt;
        ctx.fillRect(sx, sy, tileSize, tileSize);

        if (hash < 16) {
          ctx.fillStyle = PALETTE.groundDirt;
          ctx.fillRect(sx + 4, sy + 6, 12, 8);
        }
        if (hash >= 22 && hash < 32) {
          ctx.fillStyle = PALETTE.groundStone;
          ctx.fillRect(sx + (hash % 12) + 3, sy + ((hash * 3) % 12) + 4, 3, 2);
        }
        if (hash >= 50 && hash < 60) {
          ctx.fillStyle = PALETTE.groundCrack;
          ctx.fillRect(sx + 6, sy + 12, 6, 1);
          ctx.fillRect(sx + 11, sy + 13, 3, 1);
        }
      }
    }
  }

  private drawFaithAura(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    const grad = ctx.createRadialGradient(px, py, 6, px, py, 68);
    grad.addColorStop(0, 'rgba(255, 209, 102, 0.16)');
    grad.addColorStop(0.55, 'rgba(244, 162, 97, 0.06)');
    grad.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(Math.round(px), Math.round(py), 68, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawWaveBeams(
    ctx: CanvasRenderingContext2D,
    effects: EffectsManager,
    camX: number,
    camY: number
  ): void {
    for (const w of effects.waveBeams) {
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.save();
      ctx.translate(Math.round(w.x - camX), Math.round(w.y - camY));
      ctx.rotate(w.angle);
      // 중앙 갈라진 길 + 양옆 푸른 물벽
      ctx.globalAlpha = alpha * 0.35;
      ctx.fillStyle = w.color;
      ctx.fillRect(0, -w.halfWidth, w.length, w.halfWidth * 2);
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = PALETTE.skyBright;
      ctx.fillRect(0, -w.halfWidth, w.length, 3);
      ctx.fillRect(0, w.halfWidth - 3, w.length, 3);
      ctx.restore();
    }
  }

  private drawRings(
    ctx: CanvasRenderingContext2D,
    effects: EffectsManager,
    camX: number,
    camY: number
  ): void {
    for (const r of effects.rings) {
      const t = 1 - r.life / r.maxLife;
      const radius = r.startRadius + (r.endRadius - r.startRadius) * t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(Math.round(r.x - camX), Math.round(r.y - camY), radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawGems(
    ctx: CanvasRenderingContext2D,
    gems: Array<{ x: number; y: number }>,
    camX: number,
    camY: number
  ): void {
    const img = this.sprites.xpGem.normal;
    for (const g of gems) {
      ctx.drawImage(
        img,
        Math.round(g.x - camX - img.width / 2),
        Math.round(g.y - camY - img.height / 2)
      );
    }
  }

  private drawEntities(
    ctx: CanvasRenderingContext2D,
    entities: RenderableEntity[],
    camX: number,
    camY: number
  ): void {
    const sorted = [...entities].sort((a, b) => a.y - b.y);
    for (const e of sorted) {
      const sx = Math.round(e.x - camX);
      const sy = Math.round(e.y - camY);

      ctx.fillStyle = 'rgba(7, 4, 12, 0.48)';
      ctx.fillRect(sx - e.shadowRadius, sy + 4, e.shadowRadius * 2, 3);

      const img = e.flash
        ? e.flipX
          ? e.sprite.flashFlipped
          : e.sprite.flash
        : e.flipX
          ? e.sprite.flipped
          : e.sprite.normal;

      ctx.drawImage(
        img,
        Math.round(sx - e.sprite.width / 2),
        Math.round(sy - e.sprite.height / 2 - 2)
      );

      if (e.stunned) {
        ctx.fillStyle = PALETTE.playerGold;
        ctx.fillRect(sx - 4, sy - 11, 2, 2);
        ctx.fillRect(sx + 2, sy - 12, 2, 2);
      }
    }
  }

  private drawProjectiles(
    ctx: CanvasRenderingContext2D,
    projectiles: RenderProjectile[],
    camX: number,
    camY: number
  ): void {
    for (const p of projectiles) {
      const sx = Math.round(p.x - camX);
      const sy = Math.round(p.y - camY);
      ctx.fillStyle = p.color;
      ctx.fillRect(sx - p.radius, sy - p.radius, p.radius * 2, p.radius * 2);
      ctx.fillStyle = p.coreColor;
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    effects: EffectsManager,
    camX: number,
    camY: number
  ): void {
    for (const p of effects.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawTelegraphs(
    ctx: CanvasRenderingContext2D,
    telegraphs: TelegraphLine[],
    camX: number,
    camY: number
  ): void {
    for (const t of telegraphs) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 59, 92, ${0.45 + t.progress * 0.5})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(Math.round(t.x1 - camX), Math.round(t.y1 - camY));
      ctx.lineTo(Math.round(t.x2 - camX), Math.round(t.y2 - camY));
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawPopups(
    ctx: CanvasRenderingContext2D,
    effects: EffectsManager,
    camX: number,
    camY: number
  ): void {
    ctx.textAlign = 'center';
    for (const d of effects.popups) {
      ctx.font = d.big ? 'bold 10px monospace' : 'bold 8px monospace';
      const alpha = Math.min(1, (d.life / d.maxLife) * 1.4);
      const sx = Math.round(d.x - camX);
      const sy = Math.round(d.y - camY);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#110b19';
      ctx.fillText(String(d.value), sx + 1, sy + 1);
      ctx.fillStyle = d.color;
      ctx.fillText(String(d.value), sx, sy);
    }
    ctx.globalAlpha = 1;
  }

  private drawJoystick(ctx: CanvasRenderingContext2D, joy: JoystickVisual): void {
    if (!joy.active) return;
    const ox = Math.round(joy.originX * this.viewWidth);
    const oy = Math.round(joy.originY * this.viewHeight);
    const kx = Math.round(joy.knobX * this.viewWidth);
    const ky = Math.round(joy.knobY * this.viewHeight);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    ctx.fillStyle = 'rgba(19, 13, 28, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.beginPath();
    ctx.arc(kx, ky, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  public destroy(): void {
    window.removeEventListener('resize', this.resize);
  }
}
