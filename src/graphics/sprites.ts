import { PALETTE } from '../data/config';

export interface SpriteVariant {
  normal: HTMLCanvasElement;
  flipped: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  flashFlipped: HTMLCanvasElement;
  width: number;
  height: number;
}

function buildSprite(
  rows: string[],
  colorMap: Record<string, string>
): SpriteVariant {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;

  const make = (flipX: boolean, whiteOnly: boolean): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < height; y++) {
      const row = rows[y];
      for (let x = 0; x < width; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const color = colorMap[ch];
        if (!color) continue;
        ctx.fillStyle = whiteOnly ? PALETTE.hitWhite : color;
        ctx.fillRect(flipX ? width - 1 - x : x, y, 1, 1);
      }
    }
    return c;
  };

  return {
    normal: make(false, false),
    flipped: make(true, false),
    flash: make(false, true),
    flashFlipped: make(true, true),
    width,
    height,
  };
}

// 주인공 '나' (16x16, 따뜻한 황금 스카프 + 푸른 외투)
const PLAYER_COLORS: Record<string, string> = {
  o: '#110b19',
  h: PALETTE.playerHair,
  s: PALETTE.playerSkin,
  t: PALETTE.playerTunic,
  c: PALETTE.playerCloak,
  g: PALETTE.playerGold,
  b: PALETTE.goldBright,
};

const PLAYER_F0 = [
  '.....ooooo......',
  '....ohhhhho.....',
  '...ohhhhhhho....',
  '...ohsoshsho....',
  '...ossssssso....',
  '....oogggoo.....',
  '...ocggbggco....',
  '..occttttcco....',
  '..occttttcco....',
  '..occttttcco....',
  '...occcccco.....',
  '...ootttto......',
  '...oo...oo......',
  '..oo.....oo.....',
  '..oo.....oo.....',
  '................',
];

const PLAYER_F1 = [
  '.....ooooo......',
  '....ohhhhho.....',
  '...ohhhhhhho....',
  '...ohsoshsho....',
  '...ossssssso....',
  '....oogggoo.....',
  '...ocggbggco....',
  '..occttttcco....',
  '..occttttcco....',
  '..occttttcco....',
  '...occcccco.....',
  '...ootttto......',
  '....oo.oo.......',
  '...oo...oo......',
  '....oo.oo.......',
  '................',
];

// 메뚜기/어둠 떼 (14x14, 날개 달린 검보라 영체)
const LOCUST_COLORS: Record<string, string> = {
  o: PALETTE.locustDark,
  b: PALETTE.locustBody,
  w: PALETTE.locustWing,
  r: PALETTE.locustEye,
};

const LOCUST_F0 = [
  '.oo........oo.',
  'owwo..oo..owwo',
  'owwwoobbboowwo',
  '.owwobbbbowwo.',
  '..oobbrrbbbo..',
  '..obbrbbrbbo..',
  '..obbbbbbbbo..',
  '...obbbbbbo...',
  '...obobbobo...',
  '....oo..oo....',
  '..............',
  '..............',
];

const LOCUST_F1 = [
  '..............',
  '.....oooo.....',
  '..ooobbbbooo..',
  '.owwobbbbowwo.',
  'owwobbrrbbowwo',
  'owwobbbbbbowwo',
  '.ooobbbbbbooo.',
  '...obbbbbbo...',
  '...obobbobo...',
  '....oo..oo....',
  '..............',
  '..............',
];

// 우는 사자 (18x14, 검붉은 갈기 + 붉은 눈 + 송곳니)
const LION_COLORS: Record<string, string> = {
  o: PALETTE.lionDark,
  b: PALETTE.lionBody,
  m: PALETTE.lionMane,
  r: PALETTE.lionEye,
  f: PALETTE.lionFang,
};

const LION_F0 = [
  '.........ooooo....',
  '........ommmmmo...',
  '...oo..ommmmmmmmo.',
  '..obbboommmbbbmmmo',
  '.obbbbbbmmbbrbbmmo',
  'obbbbbbbmmbbbbbbmo',
  'obbbbbbbmmmbbbffmo',
  'obbbbbbbbmmmmbbmo.',
  '.obbbbbbbbmmmmmo..',
  '..oobbbbbbboooo...',
  '..oo..ooo..oo.....',
  '.oo.........oo....',
  '..................',
  '..................',
];

const LION_F1 = [
  '........ooooo.....',
  '.......ommmmmo....',
  '..oo..ommmmmmmmo..',
  '.obbboommmbbbmmmo.',
  'obbbbbbbmmbbrbbmmo',
  'obbbbbbbmmbbbbbbmo',
  'obbbbbbbmmmbbbffmo',
  '.obbbbbbbmmmmbbmo.',
  '..obbbbbbbmmmmmo..',
  '..oobbbbbbboooo...',
  '...oo.ooo.oo......',
  '....oo...oo.......',
  '..................',
  '..................',
];

// 경험치 보석 (6x8)
const GEM_COLORS: Record<string, string> = {
  o: '#2b1810',
  e: PALETTE.xpEdge,
  m: PALETTE.xpMid,
  c: PALETTE.xpCore,
};

const GEM_FRAME = [
  '..oo..',
  '.omme.',
  'omccme',
  'omcmme',
  'oemmme',
  '.oeme.',
  '..oo..',
  '......',
];

export interface SpriteBank {
  player: [SpriteVariant, SpriteVariant];
  locust: [SpriteVariant, SpriteVariant];
  lion: [SpriteVariant, SpriteVariant];
  xpGem: SpriteVariant;
}

export function createSpriteBank(): SpriteBank {
  return {
    player: [buildSprite(PLAYER_F0, PLAYER_COLORS), buildSprite(PLAYER_F1, PLAYER_COLORS)],
    locust: [buildSprite(LOCUST_F0, LOCUST_COLORS), buildSprite(LOCUST_F1, LOCUST_COLORS)],
    lion: [buildSprite(LION_F0, LION_COLORS), buildSprite(LION_F1, LION_COLORS)],
    xpGem: buildSprite(GEM_FRAME, GEM_COLORS),
  };
}
