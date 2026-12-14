import { PALETTE, PLAYER_CONFIG, type StarterWeaponId } from '../data/config';
import type { RetroAudio } from '../engine/audio';
import type { InputManager, JoystickVisual } from '../engine/input';
import { EffectsManager } from '../graphics/effects';
import type {
  RenderProjectile,
  RenderSnapshot,
  RenderableEntity,
  TelegraphLine,
} from '../graphics/renderer';
import type { SpriteBank } from '../graphics/sprites';

export type EnemyKind = 'locust' | 'lion';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  isGiant: boolean;
  x: number;
  y: number;
  kx: number;
  ky: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  damage: number;
  xpValue: number;
  flashTimer: number;
  stunTimer: number;
  animTimer: number;
  flipX: boolean;
  aiState: 'chase' | 'windup' | 'charge';
  aiTimer: number;
  chargeDirX: number;
  chargeDirY: number;
}

interface SlingProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  bouncesLeft: number;
  life: number;
  hitIds: Set<number>;
}

export interface XpGem {
  x: number;
  y: number;
  value: number;
  magnetized: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  xp: number;
  nextXp: number;
  level: number;
  elapsedSec: number;
  kills: number;
  starter: StarterWeaponId;
  phase: 'title' | 'playing' | 'gameover';
}

export class FaithGame {
  public phase: 'title' | 'playing' | 'gameover' = 'title';
  public selectedStarter: StarterWeaponId = 'david';
  public elapsedSec = 0;
  public kills = 0;

  public player = {
    x: 0,
    y: 0,
    hp: PLAYER_CONFIG.maxHp as number,
    maxHp: PLAYER_CONFIG.maxHp as number,
    level: 1,
    xp: 0,
    nextXp: 24,
    flipX: false,
    animTimer: 0,
    invulnTimer: 0,
    weaponTimer: 0.2,
    weaponLevel: 1,
  };

  public enemies: Enemy[] = [];
  public gems: XpGem[] = [];
  public effects = new EffectsManager();

  private projectiles: SlingProjectile[] = [];
  private nextEnemyId = 1;
  private spawnTimer = 0.4;
  private sprites: SpriteBank;
  private audio: RetroAudio;
  private onHitstop: (sec: number) => void;

  constructor(
    sprites: SpriteBank,
    audio: RetroAudio,
    onHitstop: (sec: number) => void
  ) {
    this.sprites = sprites;
    this.audio = audio;
    this.onHitstop = onHitstop;
  }

  public setStarter(id: StarterWeaponId): void {
    this.selectedStarter = id;
  }

  public startRun(): void {
    this.phase = 'playing';
    this.elapsedSec = 0;
    this.kills = 0;
    this.enemies.length = 0;
    this.gems.length = 0;
    this.projectiles.length = 0;
    this.effects.clear();
    this.spawnTimer = 0.3;

    this.player = {
      x: 0,
      y: 0,
      hp: PLAYER_CONFIG.maxHp,
      maxHp: PLAYER_CONFIG.maxHp,
      level: 1,
      xp: 0,
      nextXp: 24,
      flipX: false,
      animTimer: 0,
      invulnTimer: 0,
      weaponTimer: 0.2,
      weaponLevel: 1,
    };
  }

  public update(
    dt: number,
    input: InputManager,
    viewWidth: number,
    viewHeight: number
  ): void {
    this.effects.update(dt);
    if (this.phase !== 'playing') return;

    this.elapsedSec += dt;
    this.updatePlayer(dt, input);
    this.updateProjectiles(dt);
    this.updateSpawning(dt, viewWidth, viewHeight);
    this.updateEnemies(dt);
    this.updateGems(dt);
  }

  private updatePlayer(dt: number, input: InputManager): void {
    const p = this.player;
    const moving = Math.hypot(input.moveX, input.moveY) > 0.05;

    if (moving) {
      p.x += input.moveX * PLAYER_CONFIG.speed * dt;
      p.y += input.moveY * PLAYER_CONFIG.speed * dt;
      if (Math.abs(input.moveX) > 0.08) p.flipX = input.moveX < 0;
      p.animTimer += dt * 7;
    } else {
      p.animTimer = 0;
    }

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

    p.weaponTimer -= dt;
    if (p.weaponTimer <= 0) {
      this.fireStarterWeapon(input);
    }
  }

  private fireStarterWeapon(input: InputManager): void {
    const lv = this.player.weaponLevel;
    if (this.selectedStarter === 'david') {
      this.player.weaponTimer = Math.max(0.32, 0.66 - lv * 0.04);
      this.fireDavidSling(input, lv);
    } else if (this.selectedStarter === 'moses') {
      this.player.weaponTimer = Math.max(0.55, 1.05 - lv * 0.06);
      this.fireMosesWave(input, lv);
    } else {
      this.player.weaponTimer = Math.max(0.62, 1.12 - lv * 0.06);
      this.fireSamsonSlam(lv);
    }
  }

  private fireDavidSling(input: InputManager, lv: number): void {
    const p = this.player;
    let angle = Math.atan2(input.lastFacingY, input.lastFacingX);
    let nearest: Enemy | null = null;
    let bestDistSq = 180 * 180;

    for (const e of this.enemies) {
      const dSq = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = e;
      }
    }
    if (nearest) angle = Math.atan2(nearest.y - p.y, nearest.x - p.x);

    const speed = 255;
    const count = lv >= 4 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const spread = count === 2 ? (i === 0 ? -0.1 : 0.1) : 0;
      const a = angle + spread;
      this.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        damage: 14 + lv * 3,
        bouncesLeft: 2 + Math.floor(lv / 2),
        life: 1.4,
        hitIds: new Set<number>(),
      });
    }
    this.audio.playSling();
  }

  private fireMosesWave(input: InputManager, lv: number): void {
    const p = this.player;
    const dirX = input.lastFacingX;
    const dirY = input.lastFacingY;
    const angle = Math.atan2(dirY, dirX);
    const length = 86 + lv * 8;
    const halfWidth = 24 + lv * 2;
    const damage = 15 + lv * 4;

    // 좌우 법선 벡터 (홍해처럼 앞길의 적을 양옆으로 쩍 가름)
    const perpX = -dirY;
    const perpY = dirX;

    this.effects.spawnWaveBeam(p.x, p.y, angle, length, halfWidth, 0.24, PALETTE.skyWave);
    this.audio.playWave();

    let hits = 0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const rx = e.x - p.x;
      const ry = e.y - p.y;
      const along = rx * dirX + ry * dirY;
      const across = rx * perpX + ry * perpY;

      if (along < -6 || along > length + e.radius) continue;
      if (Math.abs(across) > halfWidth + e.radius) continue;

      hits++;
      const sideSign = across >= 0 ? 1 : -1;
      e.kx += (perpX * sideSign * 145) + dirX * 35;
      e.ky += (perpY * sideSign * 145) + dirY * 35;
      this.damageEnemy(i, damage, PALETTE.skyBright, false);
    }

    if (hits > 0) {
      this.audio.playHit();
      this.effects.addShake(hits >= 3 ? 2.4 : 1.2, 0.08);
    }
  }

  private fireSamsonSlam(lv: number): void {
    const p = this.player;
    const radius = 50 + lv * 5;
    const damage = 20 + lv * 5;

    this.effects.spawnRing(p.x, p.y, 10, radius, 0.22, PALETTE.amberSmash, 4);
    this.effects.spawnRing(p.x, p.y, 6, radius * 0.72, 0.16, PALETTE.goldBright, 2);
    this.audio.playSlam();
    this.effects.addShake(3.2, 0.11);

    let hits = 0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > radius + e.radius) continue;

      hits++;
      const nx = dist > 0.01 ? dx / dist : 1;
      const ny = dist > 0.01 ? dy / dist : 0;
      e.kx += nx * 135;
      e.ky += ny * 135;
      e.stunTimer = Math.max(e.stunTimer, 0.7);
      this.damageEnemy(i, damage, PALETTE.amberSmash, false);
    }

    if (hits >= 2) {
      this.onHitstop(0.026);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;
      if (proj.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (proj.hitIds.has(e.id)) continue;
        const hitR = e.radius + 4;
        if ((e.x - proj.x) ** 2 + (e.y - proj.y) ** 2 > hitR * hitR) continue;

        proj.hitIds.add(e.id);
        const finalDmg = e.isGiant ? proj.damage * 2 : proj.damage;
        const killed = this.damageEnemy(
          j,
          finalDmg,
          e.isGiant ? PALETTE.playerGold : PALETTE.goldBright,
          e.isGiant
        );
        this.audio.playHit();

        // 연쇄 도탄: 반경 100px 내 아직 맞지 않은 가장 가까운 적으로 튕김
        if (proj.bouncesLeft > 0) {
          proj.bouncesLeft--;
          let nextTarget: Enemy | null = null;
          let bestSq = 105 * 105;
          for (const cand of this.enemies) {
            if (proj.hitIds.has(cand.id)) continue;
            const dSq = (cand.x - proj.x) ** 2 + (cand.y - proj.y) ** 2;
            if (dSq < bestSq) {
              bestSq = dSq;
              nextTarget = cand;
            }
          }
          if (nextTarget) {
            const spd = Math.hypot(proj.vx, proj.vy);
            const a = Math.atan2(nextTarget.y - proj.y, nextTarget.x - proj.x);
            proj.vx = Math.cos(a) * spd;
            proj.vy = Math.sin(a) * spd;
            this.audio.playBounce();
          } else {
            this.projectiles.splice(i, 1);
          }
        } else {
          this.projectiles.splice(i, 1);
        }

        if (killed) this.onHitstop(0.012);
        break;
      }
    }
  }

  private damageEnemy(
    index: number,
    damage: number,
    popupColor: string,
    bigPopup: boolean
  ): boolean {
    const e = this.enemies[index];
    e.hp -= damage;
    e.flashTimer = 0.08;
    this.effects.spawnSparks(e.x, e.y, popupColor, 5);
    this.effects.spawnDamagePopup(e.x, e.y, damage, popupColor, bigPopup);

    if (e.hp <= 0) {
      this.enemies.splice(index, 1);
      this.kills++;
      this.audio.playKill();
      this.effects.spawnSparks(
        e.x,
        e.y,
        e.kind === 'lion' ? PALETTE.dangerRed : PALETTE.locustWing,
        8
      );
      this.gems.push({ x: e.x, y: e.y, value: e.xpValue, magnetized: false });
      return true;
    }
    return false;
  }

  private updateSpawning(dt: number, viewWidth: number, viewHeight: number): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const maxEnemies = Math.min(80, 20 + Math.floor(this.elapsedSec * 0.65));
    this.spawnTimer = Math.max(0.26, 0.8 - this.elapsedSec * 0.006);
    if (this.enemies.length >= maxEnemies) return;

    const batch = this.elapsedSec > 30 ? 2 : 1;
    for (let i = 0; i < batch; i++) {
      const kind: EnemyKind =
        this.elapsedSec >= 10 && Math.random() < 0.25 ? 'lion' : 'locust';
      this.spawnEnemyOutsideView(kind, viewWidth, viewHeight);
    }
  }

  private spawnEnemyOutsideView(
    kind: EnemyKind,
    viewWidth: number,
    viewHeight: number
  ): void {
    const margin = 22;
    const halfW = viewWidth / 2 + margin;
    const halfH = viewHeight / 2 + margin;
    const side = Math.floor(Math.random() * 4);
    let ox = 0;
    let oy = 0;
    if (side === 0) {
      ox = (Math.random() * 2 - 1) * halfW;
      oy = -halfH;
    } else if (side === 1) {
      ox = (Math.random() * 2 - 1) * halfW;
      oy = halfH;
    } else if (side === 2) {
      ox = -halfW;
      oy = (Math.random() * 2 - 1) * halfH;
    } else {
      ox = halfW;
      oy = (Math.random() * 2 - 1) * halfH;
    }

    const hpScale = 1 + this.elapsedSec * 0.012;
    const isLion = kind === 'lion';
    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      isGiant: isLion,
      x: this.player.x + ox,
      y: this.player.y + oy,
      kx: 0,
      ky: 0,
      hp: Math.round((isLion ? 38 : 19) * hpScale),
      maxHp: Math.round((isLion ? 38 : 19) * hpScale),
      speed: isLion ? 40 : 35 + Math.random() * 8,
      radius: isLion ? 7 : 6,
      damage: isLion ? 14 : 9,
      xpValue: isLion ? 13 : 6,
      flashTimer: 0,
      stunTimer: 0,
      animTimer: Math.random() * 4,
      flipX: false,
      aiState: 'chase',
      aiTimer: 0,
      chargeDirX: 0,
      chargeDirY: 0,
    });
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);

      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
      } else {
        e.animTimer += dt * (e.aiState === 'charge' ? 12 : 6);
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (e.kind === 'lion') {
          this.updateLionAi(e, dx, dy, dist, dt);
        } else {
          e.x += (dx / dist) * e.speed * dt;
          e.y += (dy / dist) * e.speed * dt;
          e.flipX = dx < 0;
        }
      }

      e.x += e.kx * dt;
      e.y += e.ky * dt;
      e.kx *= Math.pow(0.05, dt);
      e.ky *= Math.pow(0.05, dt);

      for (let j = i + 1; j < this.enemies.length; j++) {
        const o = this.enemies[j];
        const sdx = e.x - o.x;
        const sdy = e.y - o.y;
        const minDist = e.radius + o.radius;
        const dSq = sdx * sdx + sdy * sdy;
        if (dSq > 0.01 && dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          const push = (minDist - d) * 0.5;
          const nx = sdx / d;
          const ny = sdy / d;
          e.x += nx * push;
          e.y += ny * push;
          o.x -= nx * push;
          o.y -= ny * push;
        }
      }

      const hitDist = PLAYER_CONFIG.radius + e.radius;
      if (p.invulnTimer <= 0 && (p.x - e.x) ** 2 + (p.y - e.y) ** 2 < hitDist * hitDist) {
        p.hp = Math.max(0, p.hp - e.damage);
        p.invulnTimer = PLAYER_CONFIG.invulnDuration;
        this.audio.playHurt();
        this.effects.addShake(4, 0.16);
        this.effects.spawnSparks(p.x, p.y, PALETTE.dangerRed, 8);
        if (p.hp <= 0) {
          this.phase = 'gameover';
          return;
        }
      }
    }
  }

  private updateLionAi(e: Enemy, dx: number, dy: number, dist: number, dt: number): void {
    if (e.aiState === 'chase') {
      e.x += (dx / dist) * e.speed * dt;
      e.y += (dy / dist) * e.speed * dt;
      e.flipX = dx < 0;
      if (dist < 105) {
        e.aiState = 'windup';
        e.aiTimer = 0.62;
        e.chargeDirX = dx / dist;
        e.chargeDirY = dy / dist;
      }
    } else if (e.aiState === 'windup') {
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'charge';
        e.aiTimer = 0.46;
      }
    } else {
      e.x += e.chargeDirX * 168 * dt;
      e.y += e.chargeDirY * 168 * dt;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) e.aiState = 'chase';
    }
  }

  private updateGems(dt: number): void {
    const p = this.player;
    const magSq = PLAYER_CONFIG.pickupRadius * PLAYER_CONFIG.pickupRadius;
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < magSq) g.magnetized = true;
      if (g.magnetized) {
        const d = Math.sqrt(dSq) || 1;
        g.x += (dx / d) * 215 * dt;
        g.y += (dy / d) * 215 * dt;
      }
      if (dSq < 64) {
        this.gems.splice(i, 1);
        this.audio.playPickup();
        p.xp += g.value;
        if (p.xp >= p.nextXp) {
          p.xp -= p.nextXp;
          p.level++;
          p.weaponLevel++;
          p.nextXp = Math.round(p.nextXp * 1.3 + 8);
          p.hp = Math.min(p.maxHp, p.hp + 10);
          this.audio.playLevelUp();
          this.effects.spawnSparks(p.x, p.y, PALETTE.playerGold, 14);
        }
      }
    }
  }

  public getHudSnapshot(): HudSnapshot {
    return {
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      xp: this.player.xp,
      nextXp: this.player.nextXp,
      level: this.player.level,
      elapsedSec: this.elapsedSec,
      kills: this.kills,
      starter: this.selectedStarter,
      phase: this.phase,
    };
  }

  public buildRenderSnapshot(joystick: JoystickVisual): RenderSnapshot {
    const p = this.player;
    const entities: RenderableEntity[] = [];
    const telegraphs: TelegraphLine[] = [];

    const blinkSkip = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 24) % 2 === 0;
    if (!blinkSkip) {
      entities.push({
        x: p.x,
        y: p.y,
        sprite: this.sprites.player[Math.floor(p.animTimer) % 2],
        flipX: p.flipX,
        flash: false,
        shadowRadius: 5,
      });
    }

    for (const e of this.enemies) {
      const frame = Math.floor(e.animTimer) % 2;
      entities.push({
        x: e.x,
        y: e.y,
        sprite: e.kind === 'lion' ? this.sprites.lion[frame] : this.sprites.locust[frame],
        flipX: e.flipX,
        flash: e.flashTimer > 0,
        stunned: e.stunTimer > 0,
        shadowRadius: e.kind === 'lion' ? 7 : 5,
      });

      if (e.kind === 'lion' && e.aiState === 'windup' && e.stunTimer <= 0) {
        telegraphs.push({
          x1: e.x,
          y1: e.y,
          x2: e.x + e.chargeDirX * 88,
          y2: e.y + e.chargeDirY * 88,
          progress: 1 - e.aiTimer / 0.62,
        });
      }
    }

    const projectiles: RenderProjectile[] = this.projectiles.map((pr) => ({
      x: pr.x,
      y: pr.y,
      radius: 3,
      color: PALETTE.playerGold,
      coreColor: PALETTE.goldBright,
    }));

    return {
      cameraX: p.x,
      cameraY: p.y,
      playerX: p.x,
      playerY: p.y,
      entities,
      projectiles,
      gems: this.gems,
      telegraphs,
      effects: this.effects,
      joystick,
    };
  }
}
