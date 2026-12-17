import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Fonts } from '@/constants/theme';

/*
 * The intro shown when the app starts (about 4 seconds, tap to skip), drawn
 * entirely with text characters (ASCII art), like an old computer terminal.
 *
 * The story: three cars queue up the road to a crossroads. The robot referee
 * (it stands for the app's automatic search) checks each one:
 *   1. White car: RED CARD, sent off to the left.
 *   2. Red car:   RED CARD, sent off to the right.
 *   3. Blue car:  GREEN CARD, it keeps going straight. That's the one to buy.
 *
 * How it works: the screen is a grid of letters, COLS wide. About 15 times a
 * second we work out the time `t` since the start, draw every character for
 * that moment into the grid (road, cars, referee, text), and show it.
 * The slightly jumpy frame rate is part of the retro look.
 */

const COLS = 36;
const FPS = 15;
const TOTAL = 4000; // ms

// Colours used in the drawing.
const C = {
  bg: '#07100C',
  grass: '#1F4D2B',
  road: '#7A8580',
  text: '#E8F0EC',
  dim: '#7E8C86',
  amber: '#F2B705',
  red: '#FF4D3D',
  green: '#3DDC6A',
  white: '#F5F7F6',
  blue: '#4C8DFF',
  redCar: '#FF5A4A',
  ref: '#D9E4E0',
};

// ---------- Little ASCII pictures ("sprites") ----------

const CAR_UP = ['/^\\', '|#|', '[_]'];
const CAR_LEFT = '<=#=]';
const CAR_RIGHT = '[=#=>';

const REF_IDLE = ['   *   ', ' [o_o] ', ' /|#|\\ ', '  / \\  '];
const REF_CARD = ['   *   ', ' [O_O]/', ' /|#|  ', '  / \\  '];
const REF_LEFT = ['   *   ', ' [o_o] ', '<=|#|\\ ', '  / \\  '];
const REF_RIGHT = ['   *   ', ' [o_o] ', ' /|#|=>', '  / \\  '];
const REF_CHEER = ['   *   ', '\\[^_^]/', '  |#|  ', '  / \\  '];

// ---------- The timeline ----------
// Each car drives up to the crossroads, waits while the referee shows a card, then leaves.
type Plan = { color: string; arrive: number; card: number; leave: number; gone: number; exit: 'left' | 'right' | 'straight' };
const DRIVE = 650; // ms to drive from the bottom to the crossroads
const PLANS: Plan[] = [
  { color: C.white, arrive: 900, card: 950, leave: 1450, gone: 1850, exit: 'left' },
  { color: C.redCar, arrive: 1550, card: 1600, leave: 2100, gone: 2500, exit: 'right' },
  { color: C.blue, arrive: 2200, card: 2250, leave: 2750, gone: 3150, exit: 'straight' },
];

type Cell = { ch: string; color: string };
type Grid = Cell[][];

// Writes `text` into the grid starting at (row, col), cutting off anything outside it.
function put(g: Grid, row: number, col: number, text: string, color: string, skipSpaces = false) {
  if (row < 0 || row >= g.length) return;
  for (let i = 0; i < text.length; i++) {
    const c = col + i;
    if (c < 0 || c >= COLS) continue;
    if (skipSpaces && text[i] === ' ') continue;
    g[row][c] = { ch: text[i], color };
  }
}
const center = (text: string) => Math.floor((COLS - text.length) / 2);
const lerp = (a: number, b: number, u: number) => a + (b - a) * Math.min(1, Math.max(0, u));

// Draws one moment of the intro into a fresh grid.
function drawFrame(t: number, rows: number): Grid {
  const g: Grid = Array.from({ length: rows }, () => Array.from({ length: COLS }, () => ({ ch: ' ', color: C.text })));
  const cx = Math.floor(COLS / 2); // middle column of the main road
  const roadL = cx - 6; // left edge of the main road
  const roadR = cx + 6; // right edge
  const jr = Math.max(14, Math.round(rows * 0.58)); // the crossroads row

  // Grass: a few scattered tufts, always in the same places.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      if ((r * 7 + c * 13) % 17 === 0) put(g, r, c, (r + c) % 2 ? ',' : '"', C.grass);
    }
  }
  // The cross road: three empty rows with edges above and below.
  for (let r = jr - 1; r <= jr + 1; r++) put(g, r, 0, ' '.repeat(COLS), C.road);
  put(g, jr - 2, 0, '='.repeat(roadL + 1), C.road);
  put(g, jr + 2, 0, '='.repeat(roadL + 1), C.road);
  put(g, jr - 2, roadR, '='.repeat(COLS - roadR), C.road);
  put(g, jr + 2, roadR, '='.repeat(COLS - roadR), C.road);
  for (let c = 1; c < COLS; c += 4) {
    if (c < roadL - 1 || c > roadR + 1) put(g, jr, c, '-', C.dim);
  }
  // The main road: edges and two dashed lane lines, broken at the crossroads.
  for (let r = 0; r < rows; r++) {
    if (r >= jr - 2 && r <= jr + 2) continue;
    put(g, r, roadL, '|' + ' '.repeat(roadR - roadL - 1) + '|', C.road);
    if (r % 3 !== 0) {
      put(g, r, cx - 3, ':', C.dim);
      put(g, r, cx + 3, ':', C.dim);
    }
  }

  // ---- Cars, and what the referee is doing because of them ----
  const startRow = rows + 2; // just below the screen
  let card: { color: string; label: string } | null = null;
  let refPose = REF_IDLE;
  for (const p of PLANS) {
    if (t < p.arrive - DRIVE) continue;
    if (t < p.arrive) {
      const row = Math.round(lerp(startRow, jr, (t - (p.arrive - DRIVE)) / DRIVE));
      CAR_UP.forEach((line, i) => put(g, row - 1 + i, cx - 1, line, p.color));
    } else if (t < p.leave) {
      CAR_UP.forEach((line, i) => put(g, jr - 1 + i, cx - 1, line, p.color));
      if (t >= p.card) {
        card = p.exit === 'straight' ? { color: C.green, label: 'GREEN CARD!' } : { color: C.red, label: 'RED CARD!' };
        refPose = REF_CARD;
      }
    } else if (t < p.gone) {
      const u = (t - p.leave) / (p.gone - p.leave);
      if (p.exit === 'left') {
        put(g, jr, Math.round(lerp(cx - 2, -6, u)), CAR_LEFT, p.color);
        refPose = REF_LEFT;
      } else if (p.exit === 'right') {
        put(g, jr, Math.round(lerp(cx - 2, COLS + 1, u)), CAR_RIGHT, p.color);
        refPose = REF_RIGHT;
      } else {
        const row = Math.round(lerp(jr, -3, u * u)); // speeds up as it goes
        CAR_UP.forEach((line, i) => put(g, row - 1 + i, cx - 1, line, p.color));
        refPose = REF_CHEER;
      }
    } else if (p.exit === 'straight') {
      refPose = REF_CHEER;
    }
  }

  // ---- Referee, on the grass just above the cross road, right of the main road ----
  const refCol = roadR + 1;
  const refRow = jr - 6;
  const blink = Math.floor(t / 250) % 2 === 0;
  refPose.forEach((line, i) =>
    put(g, refRow + i, refCol, i === 0 && !blink ? line.replace('*', ' ') : line, i === 0 ? C.amber : C.ref, true),
  );
  if (card) {
    // A big card held up next to the referee, with what it means above it.
    for (let i = 0; i < 3; i++) put(g, refRow - 1 + i, refCol + 7, '\u2588\u2588\u2588', card.color);
    put(g, refRow - 3, COLS - card.label.length, card.label, card.color);
  }

  // ---- Title box, typed out letter by letter ----
  const inner = ' CAR  >> VS <<  BANGER ';
  const shown = Math.floor(lerp(0, inner.length, t / 500));
  const boxCol = center(inner) - 1;
  put(g, 1, boxCol, '+' + '-'.repeat(inner.length) + '+', C.dim);
  put(g, 2, boxCol, '|' + ' '.repeat(inner.length) + '|', C.dim);
  put(g, 3, boxCol, '+' + '-'.repeat(inner.length) + '+', C.dim);
  const titleColor = (i: number) => (i < 5 ? C.green : i < 16 ? C.amber : C.red);
  for (let i = 0; i < shown; i++) put(g, 2, boxCol + 1 + i, inner[i], titleColor(i));
  if (shown < inner.length && Math.floor(t / 80) % 2 === 0) put(g, 2, boxCol + 1 + shown, '_', C.text);

  // ---- Ending text ----
  if (t > 3100) {
    put(g, 5, center('KEEP THE CAR.'), 'KEEP THE CAR.', C.text);
    put(g, 6, center('SKIP THE BANGER.'), 'SKIP THE BANGER.', C.text);
    put(g, 8, center('built with help from Claude'), 'built with help from Claude', C.dim);
  }

  // ---- "Tap to skip", blinking like an old arcade machine ----
  if (Math.floor(t / 400) % 2 === 0) put(g, rows - 2, center('[ TAP TO SKIP ]'), '[ TAP TO SKIP ]', C.amber);
  return g;
}

// Shows one grid row as a few coloured text pieces (one per run of the same colour).
function Row({ cells, style }: { cells: Cell[]; style: object }) {
  const runs: { text: string; color: string }[] = [];
  for (const cell of cells) {
    const last = runs[runs.length - 1];
    if (last && (last.color === cell.color || cell.ch === ' ')) last.text += cell.ch;
    else runs.push({ text: cell.ch, color: cell.color });
  }
  return (
    <Text style={style} numberOfLines={1}>
      {runs.map((r, i) => (
        <Text key={i} style={{ color: r.color }}>
          {/* Non-breaking spaces, so the web doesn't squash runs of spaces and break the columns. */}
          {r.text.replace(/ /g, '\u00A0')}
        </Text>
      ))}
    </Text>
  );
}

type Props = { onDone: () => void };

export function IntroScreen({ onDone }: Props) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [t, setT] = useState(0);
  const reduceMotion = useReducedMotion();

  // The clock: about 15 times a second, note how long we've been running.
  useEffect(() => {
    if (!size) return;
    if (reduceMotion) {
      // Phones set to "reduce motion" just see the final picture briefly.
      const show = setTimeout(() => setT(TOTAL - 1), 0);
      const done = setTimeout(onDone, 1500);
      return () => {
        clearTimeout(show);
        clearTimeout(done);
      };
    }
    const start = Date.now();
    const timer = setInterval(() => {
      const now = Date.now() - start;
      if (now >= TOTAL) {
        clearInterval(timer);
        onDone();
      } else {
        setT(now);
      }
    }, 1000 / FPS);
    return () => clearInterval(timer);
  }, [size, reduceMotion, onDone]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size && width > 0 && height > 0) setSize({ w: width, h: height });
  };

  // Pick a letter size so COLS characters fit across the screen.
  // Monospace letters are about 0.6 times as wide as they are tall.
  const fontSize = size ? Math.min(20, Math.floor((size.w - 12) / (COLS * 0.62))) : 14;
  const lineHeight = Math.round(fontSize * 1.2);
  const rows = size ? Math.floor(size.h / lineHeight) : 0;
  const grid = size ? drawFrame(t, rows) : [];
  const rowStyle = { fontFamily: Fonts.mono, fontSize, lineHeight, height: lineHeight, color: C.text };

  return (
    <View style={styles.screen} onLayout={onLayout}>
      <Pressable style={styles.fill} onPress={onDone} accessibilityRole="button" accessibilityLabel="Car vs Banger intro. Tap to skip.">
        <View style={styles.grid}>
          {grid.map((cells, i) => (
            <Row key={i} cells={cells} style={rowStyle} />
          ))}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: C.bg, overflow: 'hidden' },
  fill: { flex: 1 },
  grid: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
