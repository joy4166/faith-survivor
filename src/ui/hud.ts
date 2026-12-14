import { STARTER_WEAPONS, type StarterWeaponId } from '../data/config';
import type { HudSnapshot } from '../game/core';

export interface HudCallbacks {
  onSelectStarter: (id: StarterWeaponId) => void;
  onStart: () => void;
  onToggleMute: () => boolean;
  isMuted: () => boolean;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export class HudController {
  private root: HTMLElement;
  private callbacks: HudCallbacks;

  private xpFill!: HTMLElement;
  private hpFill!: HTMLElement;
  private hpText!: HTMLElement;
  private levelText!: HTMLElement;
  private timeText!: HTMLElement;
  private killsText!: HTMLElement;
  private muteBtn!: HTMLButtonElement;
  private overlayEl!: HTMLElement;
  private lastPhase: HudSnapshot['phase'] | null = null;
  private lastStarter: StarterWeaponId | null = null;

  constructor(root: HTMLElement, callbacks: HudCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.mount();
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="xp-bar-track"><div class="xp-bar-fill" data-role="xp-fill"></div></div>
        <div class="hud-row">
          <div class="hud-group">
            <div class="pixel-pill hp-wrap">
              <span>HP</span>
              <div class="hp-track"><div class="hp-fill" data-role="hp-fill"></div></div>
              <span data-role="hp-text">100</span>
            </div>
            <div class="pixel-pill" data-role="level">LV 1</div>
          </div>
          <div class="hud-group">
            <div class="pixel-pill" data-role="time">00:00</div>
            <div class="pixel-pill" data-role="kills">0 처치</div>
            <button type="button" class="pixel-btn pixel-btn--small" data-role="mute">SFX ON</button>
          </div>
        </div>
      </div>
      <div data-role="overlay"></div>
    `;

    this.xpFill = this.root.querySelector('[data-role="xp-fill"]')!;
    this.hpFill = this.root.querySelector('[data-role="hp-fill"]')!;
    this.hpText = this.root.querySelector('[data-role="hp-text"]')!;
    this.levelText = this.root.querySelector('[data-role="level"]')!;
    this.timeText = this.root.querySelector('[data-role="time"]')!;
    this.killsText = this.root.querySelector('[data-role="kills"]')!;
    this.muteBtn = this.root.querySelector('[data-role="mute"]')!;
    this.overlayEl = this.root.querySelector('[data-role="overlay"]')!;

    this.refreshMuteLabel();
    this.muteBtn.addEventListener('click', () => {
      this.callbacks.onToggleMute();
      this.refreshMuteLabel();
    });
  }

  private refreshMuteLabel(): void {
    this.muteBtn.textContent = this.callbacks.isMuted() ? 'SFX OFF' : 'SFX ON';
  }

  public sync(snap: HudSnapshot): void {
    const xpPct = Math.min(100, (snap.xp / Math.max(snap.nextXp, 1)) * 100);
    const hpPct = Math.min(100, (snap.hp / Math.max(snap.maxHp, 1)) * 100);

    this.xpFill.style.width = `${xpPct}%`;
    this.hpFill.style.width = `${hpPct}%`;
    this.hpText.textContent = `${Math.ceil(snap.hp)}`;
    this.levelText.textContent = `LV ${snap.level}`;
    this.timeText.textContent = formatTime(snap.elapsedSec);
    this.killsText.textContent = `${snap.kills} 처치`;

    if (snap.phase !== this.lastPhase || (snap.phase === 'title' && snap.starter !== this.lastStarter)) {
      this.lastPhase = snap.phase;
      this.lastStarter = snap.starter;
      this.renderOverlay(snap);
    }
  }

  private renderOverlay(snap: HudSnapshot): void {
    if (snap.phase === 'playing') {
      this.overlayEl.innerHTML = '';
      return;
    }

    if (snap.phase === 'title') {
      const cardsHtml = STARTER_WEAPONS.map(
        (w) => `
          <button
            type="button"
            class="starter-card ${snap.starter === w.id ? 'is-selected' : ''}"
            data-starter="${w.id}"
          >
            <span class="starter-tag">${w.hero} · ${w.tag}</span>
            <span class="starter-name">${w.name}</span>
            <span class="starter-desc">${w.description}</span>
          </button>
        `
      ).join('');

      this.overlayEl.innerHTML = `
        <div class="overlay-screen">
          <div class="overlay-card">
            <div class="overlay-title">FAITH SURVIVOR</div>
            <div class="overlay-sub">
              시작 기초 무기를 선택하세요 (주인공 '나' 고정 · Chunk 1 코어)
            </div>
            <div class="starter-grid">${cardsHtml}</div>
            <div class="overlay-hint">
              아이패드/터치: 한 손가락 드래그 · PC: WASD / 방향키 (마우스 드래그 지원)<br />
              공격 자동 발동 · 붉은 점선(우는 사자 돌진)을 피하며 싸우세요
            </div>
            <button type="button" class="pixel-btn" data-role="start-btn">전투 시작</button>
          </div>
        </div>
      `;

      this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-starter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.starter as StarterWeaponId;
          this.callbacks.onSelectStarter(id);
        });
      });
    } else {
      this.overlayEl.innerHTML = `
        <div class="overlay-screen">
          <div class="overlay-card">
            <div class="overlay-title">쓰러졌습니다</div>
            <div class="overlay-sub">
              생존 ${formatTime(snap.elapsedSec)} · 처치 ${snap.kills} · 도달 LV ${snap.level}
            </div>
            <button type="button" class="pixel-btn" data-role="start-btn">다시 도전</button>
          </div>
        </div>
      `;
    }

    this.overlayEl
      .querySelector('[data-role="start-btn"]')
      ?.addEventListener('click', () => this.callbacks.onStart());
  }
}
