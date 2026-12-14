export const VIEW_HEIGHT = 270;

export type StarterWeaponId = 'david' | 'moses' | 'samson';

export interface StarterWeaponMeta {
  id: StarterWeaponId;
  hero: string;
  name: string;
  tag: string;
  description: string;
  accentColor: string;
}

export const STARTER_WEAPONS: StarterWeaponMeta[] = [
  {
    id: 'david',
    hero: '다윗',
    name: '물맷돌',
    tag: '원거리 · 도탄',
    description: '고속 관통 후 적 사이를 연쇄 도탄. 대형 적(거인)에게 2배 피해.',
    accentColor: '#ffd166',
  },
  {
    id: 'moses',
    hero: '모세',
    name: '홍해의 지팡이',
    tag: '길 뚫기 · 제어',
    description: '이동 방향 앞길의 적을 양옆으로 쩍 갈라 포위 탈출로를 생성.',
    accentColor: '#64dfdf',
  },
  {
    id: 'samson',
    hero: '삼손',
    name: '삼손의 힘',
    tag: '근접 · 대지 분쇄',
    description: '주변을 묵직하게 내려찍어 적을 날려버리고 잠시 기절시킴.',
    accentColor: '#f4a261',
  },
];

export const PALETTE = {
  // 고대비 어두운 황혼 배경
  groundBase: '#1d1527',
  groundAlt: '#231a30',
  groundDirt: '#2f233e',
  groundStone: '#433354',
  groundCrack: '#150f1d',

  // 아군: 따뜻한 황금·하늘빛
  playerSkin: '#f2c6a0',
  playerHair: '#33201a',
  playerTunic: '#d9c5a0',
  playerCloak: '#3d5a80',
  playerGold: '#ffd166',
  goldBright: '#fff4d6',
  skyWave: '#64dfdf',
  skyBright: '#c8ffff',
  amberSmash: '#f4a261',

  // 적: 차갑고 날카로운 검붉은·보라 성경 도상
  locustDark: '#120b1b',
  locustBody: '#3d2452',
  locustWing: '#6d3f91',
  locustEye: '#ff4d6d',

  lionDark: '#1c0f16',
  lionBody: '#59202c',
  lionMane: '#36131d',
  lionEye: '#ff3b5c',
  lionFang: '#f7e7ce',

  // 보석 & 이펙트
  xpCore: '#fff4d6',
  xpMid: '#ffd166',
  xpEdge: '#d9822b',
  hitWhite: '#ffffff',
  dangerRed: '#ff3b5c',
} as const;

export const PLAYER_CONFIG = {
  maxHp: 100,
  speed: 84,
  radius: 6,
  pickupRadius: 38,
  invulnDuration: 0.45,
} as const;
