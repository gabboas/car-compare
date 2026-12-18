/*
 * Makes the app icons from the pixel art in src/constants/arcade-art.ts:
 * two 8-bit cars nose to nose with the yellow VS between them.
 *
 * Run it after changing the drawings (needs Node 22.18 or newer):
 *   npm run icons
 *
 * It writes PNG files into assets/images. No extra packages needed: Node's
 * built-in zlib does the PNG compression.
 */
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

import { ARCADE, BLACK_CAR, BURST, BURST_PALETTE, CAR, NAME_BANGER, NAME_CAR, RED_CAR, SHINE, VS, flip } from '../src/constants/arcade-art.ts';

const OUT = new URL('../assets/images/', import.meta.url);

// ---- A tiny canvas: a grid of pixels, each an [r, g, b, a] colour ----
function canvas(size, fill = [0, 0, 0, 0]) {
  return { size, px: Array.from({ length: size * size }, () => [...fill]) };
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
function stamp(cv, sprite, palette, x, y, override) {
  sprite.forEach((row, r) =>
    row.split('').forEach((ch, c) => {
      if (ch === '.' || !palette[ch]) return;
      const X = x + c;
      const Y = y + r;
      if (X >= 0 && Y >= 0 && X < cv.size && Y < cv.size) cv.px[Y * cv.size + X] = override ?? hex(palette[ch]);
    }),
  );
}

// ---- The picture: background, cars, VS. `bg` false leaves it see-through. ----
// The art is 64 x 64 pixels. A bigger `grid` leaves an empty border around it (for Android's safe zone).
function scene({ grid = 64, bg = true, mono = null }) {
  const cv = canvas(grid, bg ? hex(ARCADE.night) : [0, 0, 0, 0]);
  if (bg) background(cv);
  const ox = Math.floor((grid - 64) / 2); // offset so the 64-wide art sits in the middle
  const mid = (w) => ox + Math.floor((64 - w) / 2); // left edge that centres a drawing 64 wide
  // Explosion with the VS in its middle, the two cars under it, then the name on two lines.
  stamp(cv, BURST, BURST_PALETTE, mid(BURST[0].length), ox, mono);
  const carY = ox + 21;
  stamp(cv, CAR, BLACK_CAR, ox + 2, carY, mono); // P1 faces right
  stamp(cv, flip(CAR), RED_CAR, ox + 32, carY, mono); // P2 faces left
  stamp(cv, VS, SHINE, mid(VS[0].length), ox + Math.floor((BURST.length - VS.length) / 2), mono);
  stamp(cv, NAME_CAR, SHINE, mid(NAME_CAR[0].length), ox + 39, mono);
  stamp(cv, NAME_BANGER, SHINE, mid(NAME_BANGER[0].length), ox + 50, mono);
  return cv;
}

// Split background like a fighting game's versus screen: blue left, red right,
// cut on a slant, with a yellow flash line along the cut.
function background(cv) {
  const n = cv.size;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const cut = n / 2 + (n / 2 - y) * 0.35; // slanted split
      const d = x - cut;
      let c = d < 0 ? hex(ARCADE.p1) : hex(ARCADE.p2);
      if (Math.abs(d) < n / 64) c = hex(ARCADE.yellow);
      // Darker toward the bottom, like a floor.
      if (y >= n * 0.75) c = c.map((v, i) => (i < 3 ? Math.round(v * 0.55) : v));
      cv.px[y * n + x] = c;
    }
  }
}

// ---- PNG writing ----
function png(cv, scale) {
  const n = cv.size * scale;
  const raw = Buffer.alloc((n * 4 + 1) * n);
  for (let y = 0; y < n; y++) {
    raw[y * (n * 4 + 1)] = 0; // filter: none
    for (let x = 0; x < n; x++) {
      const p = cv.px[Math.floor(y / scale) * cv.size + Math.floor(x / scale)];
      raw.set(p, y * (n * 4 + 1) + 1 + x * 4);
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(n, 0);
  ihdr.writeUInt32BE(n, 4);
  ihdr[8] = 8; // bits per channel
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const save = (name, cv, scale) => {
  writeFileSync(new URL(name, OUT), png(cv, scale));
  console.log('wrote', name, cv.size * scale + 'px');
};

// Main icon (web, Android fallback): 64 x 16 = 1024 px.
save('icon.png', scene({}), 16);

// Android adaptive icon: the art must fit the middle two thirds,
// so draw it in the middle of a bigger 96 grid (96 x 6 = 576 px).
save('android-icon-foreground.png', scene({ grid: 96, bg: false }), 6);
const back = canvas(96);
background(back);
save('android-icon-background.png', back, 6);
save('android-icon-monochrome.png', scene({ grid: 96, bg: false, mono: [255, 255, 255, 255] }), 6);

// Splash screen picture: the art on a see-through background.
save('splash-icon.png', scene({ bg: false }), 16);

// Browser tab icon (favicon): at 48 px the cars are too small, so just the VS.
const fav = canvas(VS[0].length + 4, hex(ARCADE.night));
stamp(fav, VS, SHINE, 2, Math.floor((fav.size - VS.length) / 2));
save('favicon.png', fav, 2);
