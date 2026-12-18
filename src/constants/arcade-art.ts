/**
 * Pixel art for the arcade look: the two 8-bit cars, the yellow "VS",
 * the robot referee and a tiny pixel font. All original drawings.
 *
 * How a drawing works: each string is one row of pixels, each letter is one
 * pixel, and the letter says which colour to use (see the palettes below).
 * A dot "." is an empty (see-through) pixel. To change a drawing, edit the
 * letters. Every row of one drawing must be the same length.
 *
 * The same drawings make the app icon: `npm run icons`.
 * (This file only uses plain data and functions, so Node can read it too.)
 */

export type Sprite = string[];
export type Palette = Record<string, string>;

// ---------- The car (side view, facing right) ----------
// K outline, B body, b body shadow, H shine on the body, G glass, g glass shine,
// T tyre, R rim, r rim shadow, L headlight, l rear light, S bumper.
// Puts drawing `top` over `base` at column x, row y ("." in `top` lets `base` show through).
export function overlay(base: Sprite, top: Sprite, x: number, y: number): Sprite {
  const height = Math.max(base.length, y + top.length);
  const width = base[0].length;
  return Array.from({ length: height }, (_, r) => {
    const row = (base[r] ?? '.'.repeat(width)).split('');
    const t = top[r - y];
    if (t) t.split('').forEach((ch, i) => ch !== '.' && x + i < width && (row[x + i] = ch));
    return row.join('');
  });
}

const BODY: Sprite = [
  '..........KKKKKKKKKKK.........',
  '.........KHHHHHHHHHHHK........',
  '........KBGGGGGKBGGGGGK.......',
  '.......KBGgGGGGKBGgGGGGK......',
  '......KBBGGGGGGKBGGGGGGGK.....',
  '..KKKKBBBBBBBBBBBBBBBBBBBKKKK.',
  '.KHHHHHHHHHHHHHHHHHHHHHHHHHHHK',
  'KlBBBBBBBBBBBBBBBBBBBBBBBBBBLK',
  'KBBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  'KSbbbbbbbbbbbbbbbbbbbbbbbbbbSK',
  '.KKKKKKKKKKKKKKKKKKKKKKKKKKKK.',
];
const WHEEL: Sprite = ['..TTTT..', '.TTRRTT.', 'TTRrrRTT', 'TTRrrRTT', '.TTRRTT.', '..TTTT..'];

export const CAR: Sprite = overlay(overlay(BODY, WHEEL, 3, 8), WHEEL, 19, 8);

const CAR_SHARED: Palette = {
  K: '#08080C',
  G: '#6FC8F2',
  g: '#E8F8FF',
  T: '#16161A',
  R: '#C9D1D9',
  r: '#6E7883',
  L: '#FFF2A0',
  l: '#FF3B30',
  S: '#9AA4AE',
};

// P1: the black car (the good "car").
export const BLACK_CAR: Palette = { ...CAR_SHARED, B: '#26262E', b: '#121216', H: '#62626F' };
// P2: the red car (the "banger").
export const RED_CAR: Palette = { ...CAR_SHARED, B: '#E0262B', b: '#8E1014', H: '#FF7A6E' };

// Mirror a drawing left to right, so a car can face the other way.
export function flip(sprite: Sprite): Sprite {
  return sprite.map((row) => row.split('').reverse().join(''));
}

// ---------- Big shiny letters (VS, FIGHT!, K.O.!) ----------
// Draw the letter shapes with "#", then `shine()` adds the arcade look:
// a slant, yellow-to-orange colour from top to bottom, a dark outline and a drop shadow.

const V_SHAPE = [
  '###.....###',
  '###.....###',
  '###.....###',
  '.###...###.',
  '.###...###.',
  '..###.###..',
  '..###.###..',
  '...#####...',
  '...#####...',
  '....###....',
];
const S_SHAPE = [
  '.#######.',
  '#########',
  '###....##',
  '###......',
  '.######..',
  '..######.',
  '......###',
  '##....###',
  '#########',
  '.#######.',
];

// Puts letter shapes side by side with `gap` empty columns between them.
export function joinShapes(shapes: Sprite[], gap = 1): Sprite {
  const height = Math.max(...shapes.map((s) => s.length));
  return Array.from({ length: height }, (_, r) =>
    shapes.map((s) => s[r] ?? '.'.repeat(s[0].length)).join('.'.repeat(gap)),
  );
}

// W white shine, Y yellow, O orange, D deep orange, K outline, X shadow.
export const SHINE: Palette = {
  W: '#FFFBD6',
  Y: '#FFE419',
  O: '#FFB300',
  D: '#FF6A00',
  K: '#3A0700',
  X: '#000000',
};

export function shine(shape: Sprite, slant = 4): Sprite {
  const h = shape.length;
  // 1. Slant it: move upper rows to the right, like fast arcade lettering.
  const slanted = shape.map((row, r) => '.'.repeat(Math.floor((h - 1 - r) / slant)) + row);
  const w = Math.max(...slanted.map((row) => row.length));
  // 2. Make room for the outline (1) and shadow (1 more) on every side.
  const W = w + 4;
  const H = h + 4;
  const out = Array.from({ length: H }, () => Array.from({ length: W }, () => '.'));
  const filled = (r: number, c: number) => (slanted[r - 2]?.[c - 2] ?? '.') === '#';
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (filled(r, c)) {
        const u = (r - 2) / Math.max(1, h - 1); // 0 at the top, 1 at the bottom
        out[r][c] = r - 2 === 0 && !filled(r, c - 1) ? 'W' : u < 0.35 ? 'Y' : u < 0.7 ? 'O' : 'D';
      }
    }
  }
  // Outline: any empty pixel touching a filled one.
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (out[r][c] !== '.') continue;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const ch = out[r + dr]?.[c + dc];
        if (ch && 'WYOD'.includes(ch)) {
          out[r][c] = 'K';
          break;
        }
      }
    }
  }
  // Shadow: one pixel down and right of the outline.
  for (let r = H - 1; r > 0; r--) {
    for (let c = W - 1; c > 0; c--) {
      if (out[r][c] === '.' && out[r - 1][c - 1] !== '.' && out[r - 1][c - 1] !== 'X') out[r][c] = 'X';
    }
  }
  return out.map((row) => row.join(''));
}

export const VS: Sprite = shine(joinShapes([V_SHAPE, S_SHAPE], 3));

// ---------- Robot referee (it stands for the app's automatic search) ----------
// K outline, M metal, m metal shadow, E eyes, A antenna light, F flag.
const REF_TOP = [
  '....A....',
  '....K....',
  '..KKKKK..',
  '.KMMMMMK.',
  '.KMEMEMK.',
  '.KMMMMMK.',
  '..KKKKK..',
];
export const REF_IDLE: Sprite = [
  ...REF_TOP.map((r) => '..' + r + '..'),
  '...KKKKKKK...',
  '..KMMMMMMMK..',
  '.KmKMMMMMKmK.',
  '.KmKMMMMMKmK.',
  '..KKmmmmmKK..',
  '....KK.KK....',
  '...KKK.KKK...',
];
export const REF_FIGHT: Sprite = [
  'FFF..A.......',
  'FFF..K.......',
  'K.KKKKK......',
  'K.KMMMMMK....',
  'KmKMEMEMK....',
  'KmKMMMMMK....',
  '.KmKKKKK.....',
  '..KmKKKKKK...',
  '...KMMMMMMK..',
  '...KMMMMMKmK.',
  '...KMMMMMKmK.',
  '...KKmmmmmKK.',
  '....KK.KK....',
  '...KKK.KKK...',
].map((r) => r.padEnd(13, '.'));
export const REF: Palette = {
  K: '#0B0F14',
  M: '#D9E4E0',
  m: '#8A9A96',
  E: '#3DDC6A',
  A: '#FFE419',
  F: '#FF3B30',
};

// ---------- Tiny pixel font (5 x 7), for arcade words ----------
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  '0': ['.###.', '#..##', '#.#.#', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ' ': ['...', '...', '...', '...', '...', '...', '...'],
};

// Turns a word into a pixel shape made of "#", using the font above.
// Letters it doesn't know become a blank space.
export function textShape(text: string): Sprite {
  return joinShapes(text.toUpperCase().split('').map((ch) => FONT[ch] ?? FONT[' ']), 1);
}

// Same, but every pixel uses palette letter `color` (for plain coloured text).
export function textSprite(text: string, color = 'T'): Sprite {
  return textShape(text).map((row) => row.replace(/#/g, color));
}

// ---------- Colours for the whole arcade scene ----------
export const ARCADE = {
  night: '#0A0820', // deep background
  p1: '#1B2C8F', // left half (blue)
  p2: '#7A0E1C', // right half (red)
  yellow: '#FFE419',
  orange: '#FF6A00',
  white: '#FFFFFF',
  hpGreen: '#3DDC6A',
  hpRed: '#FF3B30',
} as const;

// ---------- Logo extras: explosion behind the VS, checkered flags, the app name ----------

// Plain arcade lettering for the app name: yellow on top fading to orange,
// with a 1-pixel dark outline. Letters are 2 columns apart so the outlines
// don't swallow the gaps (the fancy `shine` look is too heavy for small words).
export function flatText(text: string): Sprite {
  const shape = joinShapes(text.toUpperCase().split('').map((ch) => FONT[ch] ?? FONT[' ']), 2);
  const h = shape.length;
  const w = shape[0].length;
  const filled = (r: number, c: number) => shape[r - 1]?.[c - 1] === '#';
  return Array.from({ length: h + 2 }, (_, r) =>
    Array.from({ length: w + 2 }, (_, c) => {
      if (filled(r, c)) return (r - 1) / (h - 1) < 0.45 ? 'Y' : 'O';
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (filled(r + dr, c + dc)) return 'K';
      return '.';
    }).join(''),
  );
}
export const NAME: Sprite = flatText('CAR VS BANGER');
export const NAME_CAR: Sprite = flatText('CAR');
export const NAME_BANGER: Sprite = flatText('BANGER');

// Name colours: the shiny yellow of the VS (SHINE), used as is.
export const NAME_PALETTE: Palette = SHINE;

// A spiky explosion, drawn by a formula: the radius gets bigger and smaller
// as we go round the circle, which makes the points. R red, O orange, Y yellow, K outline.
export function burst(width: number, height: number, points = 12): Sprite {
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  return Array.from({ length: height }, (_, r) =>
    Array.from({ length: width }, (_, c) => {
      const dx = (c - cx) / (width / 2);
      const dy = (r - cy) / (height / 2);
      const d = Math.hypot(dx, dy);
      // Zig-zag between short and long radius: sharp points, like a comic explosion.
      const turn = ((Math.atan2(dy, dx) / (2 * Math.PI)) * points + points) % 1;
      const edge = 0.5 + 0.5 * Math.abs(2 * turn - 1);
      if (d > edge) return '.';
      if (d > edge - 0.1) return 'K';
      return d > edge * 0.8 ? 'R' : d > edge * 0.55 ? 'O' : 'Y';
    }).join(''),
  );
}
export const BURST_PALETTE: Palette = { K: '#3A0700', R: '#E8220F', O: '#FF8A00', Y: '#FFD21A' };
export const BURST: Sprite = burst(33, 27);

// A small checkered flag. K black, W white.
export const FLAG: Sprite = Array.from({ length: 10 }, (_, r) =>
  Array.from({ length: 12 }, (_, c) => (r === 0 || r === 9 || c === 0 || c === 11 ? 'K' : (Math.floor((r - 1) / 2) + Math.floor((c - 1) / 2)) % 2 ? 'K' : 'W')).join(''),
);
export const FLAG_PALETTE: Palette = { K: '#08080C', W: '#FFFFFF' };
