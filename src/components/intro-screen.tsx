import { useEffect, useEffectEvent, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { PixelSprite } from '@/components/pixel-sprite';
import {
  ARCADE,
  BLACK_CAR,
  CAR,
  REF,
  REF_FIGHT,
  REF_IDLE,
  RED_CAR,
  SHINE,
  VS,
  flip,
  shine,
  textShape,
  textSprite,
  type Sprite,
} from '@/constants/arcade-art';
import { Fonts } from '@/constants/theme';

/*
 * The intro when the app starts (about 6 seconds, tap to skip), styled like
 * the "versus" screen of an old arcade fighting game. All drawings are our own
 * pixel art from src/constants/arcade-art.ts.
 *
 * The story, on a timeline in milliseconds (ms):
 *      0  blue and red halves slide in, health bars drop down
 *    350  the black CAR (left) and red BANGER (right) drive in
 *    900  a giant yellow VS falls into the middle: flash and screen shake
 *   1500  the VS shrinks and sits on the two cars' bonnets; the app name appears above it
 *   2000  "ROUND 1", then "FIGHT!" (the robot referee waves the flag)
 *   3000  both cars charge, crash at 3250: the banger's health drops to zero
 *   3500  "K.O.!", the banger smokes, the VS drops back between the cars
 *   4600  "KEEP THE CAR. SKIP THE BANGER."  and  "TAP TO START"
 *
 * How it works: one number, `t`, counts from 0 to TOTAL ms. Every moving
 * thing works out where it should be from `t` (with `interpolate`: "between
 * these times, move between these places"). Reanimated runs this on every
 * screen frame, so it stays smooth.
 */

const TOTAL = 6200; // ms

// Pixel words, made once.
const ROUND_1 = textSprite('ROUND 1', 'T');
const FIGHT = shine(textShape('FIGHT!'), 4);
const KO = shine(textShape('K.O.!'), 4);
const KEEP = textSprite('KEEP THE CAR.', 'T');
const SKIP = textSprite('SKIP THE BANGER.', 'T');
const TAP = textSprite('TAP TO START', 'T');
const P1_NAME = textSprite('CAR', 'T');
const P2_NAME = textSprite('BANGER', 'T');
const TIMER = textSprite('99', 'T');
const TITLE = shine(textShape('CAR VS BANGER'), 4);
// The name uses the same shiny lettering as the VS, but in white and pale blue.
const TITLE_COLORS = { W: '#FFFFFF', Y: '#FFFFFF', O: '#E3E9FF', D: '#AEBBF2', K: '#0A0820', X: '#000000' };
const WHITE = { T: ARCADE.white };
const YELLOW = { T: ARCADE.yellow };
const CAR_RIGHT = flip(CAR);

// ---------- Small timeline helpers (they run on the animation thread: "worklet") ----------

// How far through the window a..b we are: 0 before, 1 after.
function seg(t: number, a: number, b: number) {
  'worklet';
  return Math.min(1, Math.max(0, (t - a) / (b - a)));
}
// Shake strength: strong right at `at`, fading to 0 over `len` ms.
function shakeAt(t: number, at: number, len: number) {
  'worklet';
  return t >= at && t < at + len ? 1 - (t - at) / len : 0;
}
// A word that slams in big, stays, then fades out (fighting-game banner).
function bannerStyle(t: number, a: number, b: number) {
  'worklet';
  const visible = t >= a && t <= b;
  return {
    opacity: visible ? interpolate(t, [b - 150, b], [1, 0], Extrapolation.CLAMP) : 0,
    transform: [{ scale: interpolate(t, [a, a + 140, a + 220], [2.2, 0.9, 1], Extrapolation.CLAMP) }],
  };
}

type Layout = {
  w: number;
  h: number;
  px: number; // size of one art pixel on this screen
  cx: number; // middle of the screen
  floorY: number; // where the cars' wheels touch the ground
  carW: number;
  carH: number;
  gap: number; // half the space between the cars' noses
  p1X: number; // where the black car stops (left edge)
  p2X: number; // where the red car stops
  carTop: number; // top of the cars' roofs
  vsRestY: number; // top of the VS when it sits on the bonnets
  titlePx: number; // pixel size of the app name
  titleTop: number; // top of the app name, just above the VS
  bannerY: number; // middle of the space for ROUND 1, FIGHT!, K.O.!
};

function makeLayout(w: number, h: number): Layout {
  const px = Math.max(2, Math.min(6, Math.floor(Math.min(w / 100, h / 75))));
  const carW = CAR[0].length * px;
  const carH = CAR.length * px;
  // Cars close together: the VS (about 3 car-lengths of pixels wide) covers both noses.
  const gap = Math.round(VS[0].length * px * 0.3);
  const cx = w / 2;
  const floorY = Math.round(h * 0.6);
  const carTop = floorY - carH + px * 2;
  // The VS sits on the bonnets: its bottom on the bonnet line (row 6 of the car drawing).
  const vsRestY = carTop + px * 6 - VS.length * px;
  // The app name: big, but it must fit the screen width.
  const titlePx = Math.max(2, Math.min(Math.round(px * 1.34), Math.floor((w * 0.92) / TITLE[0].length)));
  const titleTop = vsRestY - px * 2 - TITLE.length * titlePx;
  const hudBottom = px * 20;
  return {
    w, h, px, cx, floorY, carW, carH, gap,
    p1X: cx - gap - carW,
    p2X: cx + gap,
    carTop,
    vsRestY,
    titlePx,
    titleTop,
    bannerY: (hudBottom + titleTop) / 2,
  };
}

type Props = { onDone: () => void };

export function IntroScreen({ onDone }: Props) {
  const [layout, setLayout] = useState<Layout | null>(null);
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);

  // `finish` always calls the latest onDone, without restarting the clock
  // when the screen behind the intro re-renders.
  const finish = useEffectEvent(() => onDone());

  // Start the clock once we know the screen size.
  useEffect(() => {
    if (!layout) return;
    if (reduceMotion) {
      // Phones set to "reduce motion" just see the final picture briefly.
      t.set(TOTAL);
      const done = setTimeout(finish, 1500);
      return () => clearTimeout(done);
    }
    t.set(withTiming(TOTAL, { duration: TOTAL, easing: Easing.linear }));
    const done = setTimeout(finish, TOTAL + 300);
    return () => clearTimeout(done);
  }, [layout, reduceMotion, t]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!layout && width > 0 && height > 0) setLayout(makeLayout(width, height));
  };

  return (
    <View style={styles.screen} onLayout={onLayout}>
      <Pressable
        style={styles.fill}
        onPress={onDone}
        accessibilityRole="button"
        accessibilityLabel="Car vs Banger intro: the black car beats the red banger. Tap to start.">
        {layout && <Scene t={t} L={layout} />}
      </Pressable>
    </View>
  );
}

// ---------- The whole scene ----------

function Scene({ t, L }: { t: SharedValue<number>; L: Layout }) {
  const { px, w, h, cx, floorY } = L;

  // The "world" shakes on big hits. The health bars and words stay still.
  const world = useAnimatedStyle(() => {
    const v = t.get();
    const s = Math.max(shakeAt(v, 1150, 320), shakeAt(v, 3250, 350), shakeAt(v, 3900, 150) * 0.4) * px * 3;
    return { transform: [{ translateX: Math.sin(v * 0.9) * s }, { translateY: Math.cos(v * 1.3) * s }] };
  });
  // Blue half and red half slide in from the sides.
  const blue = useAnimatedStyle(() => ({ transform: [{ translateX: (seg(t.get(), 0, 350) - 1) * w }] }));
  const red = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - seg(t.get(), 0, 350)) * w }] }));
  // White flash on impacts.
  const flash = useAnimatedStyle(() => {
    const v = t.get();
    return { opacity: Math.max(shakeAt(v, 1150, 250), shakeAt(v, 3250, 200), shakeAt(v, 3500, 160) * 0.7) * 0.85 };
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, world]}>
        {/* Background: blue half (P1) and red half (P2), split on a slant with a yellow line */}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: ARCADE.p1 }, blue]} />
        <Animated.View style={[styles.abs, { left: cx, top: -h / 2, width: w, height: h * 2 }, red]}>
          <View style={[StyleSheet.absoluteFill, styles.slant, { backgroundColor: ARCADE.p2 }]}>
            <View style={{ width: px * 2, height: '100%', backgroundColor: ARCADE.yellow }} />
          </View>
        </Animated.View>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <SpeedLine key={i} i={i} t={t} L={L} />
        ))}
        {/* Floor */}
        <View style={[styles.abs, styles.floor, { top: floorY, height: h - floorY }]}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.floorLine, { top: (i * i + 1) * px * 4 }]} />
          ))}
        </View>
        <Referee t={t} L={L} />
        <Cars t={t} L={L} />
        <Smoke t={t} L={L} />
        <BigVs t={t} L={L} />
      </Animated.View>

      <Hud t={t} L={L} />

      {/* Words */}
      <Title t={t} L={L} />
      <Banner t={t} L={L} y={L.bannerY} a={2000} b={2550} sprite={ROUND_1} palette={WHITE} scale={2} />
      <Banner t={t} L={L} y={L.bannerY} a={2600} b={3000} sprite={FIGHT} palette={SHINE} scale={2} />
      <Banner t={t} L={L} y={L.bannerY} a={3500} b={4500} sprite={KO} palette={SHINE} scale={3} />
      <Outro t={t} L={L} />

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ARCADE.white }, flash]} />
    </View>
  );
}

// Fast white streaks behind the fighters.
function SpeedLine({ i, t, L }: { i: number; t: SharedValue<number>; L: Layout }) {
  const y = (L.floorY * (i * 37 + 11)) / 300;
  const len = L.px * (12 + ((i * 29) % 30));
  const speed = 0.6 + ((i * 13) % 7) / 6;
  const style = useAnimatedStyle(() => {
    const travel = L.w + len * 2;
    const x = ((t.get() * speed + i * 211) % travel) - len;
    // Left half streaks go right, right half streaks go left: they rush toward each other.
    return { transform: [{ translateX: i % 2 ? L.w - x - len : x }], opacity: seg(t.get(), 200, 500) * 0.25 };
  });
  return <Animated.View style={[styles.abs, { top: y, width: len, height: Math.max(2, L.px / 2) }, styles.white, style]} />;
}

// The two fighters.
function Cars({ t, L }: { t: SharedValue<number>; L: Layout }) {
  const { px, carW, carH, floorY, p1X, p2X, gap } = L;
  const top = floorY - carH + px * 2;

  const p1 = useAnimatedStyle(() => {
    const v = t.get();
    const enter = 1 - (1 - seg(v, 350, 850)) ** 2; // fast, then slowing down
    const charge = seg(v, 3000, 3250) ** 2; // slow, then fast
    const recoil = 1 - (1 - seg(v, 3250, 3700)) ** 2; // bounces back to its spot
    const x = (enter - 1) * (p1X + carW + 20) + charge * gap - recoil * gap;
    const bob = v > 850 && Math.floor(v / 170) % 2 ? px : 0; // idle bounce, like a fighter ready to go
    return { transform: [{ translateX: x }, { translateY: bob }] };
  });
  const p2 = useAnimatedStyle(() => {
    const v = t.get();
    const enter = 1 - (1 - seg(v, 350, 850)) ** 2;
    const charge = seg(v, 3000, 3250) ** 2;
    const knock = 1 - (1 - seg(v, 3250, 3550)) ** 2;
    const x = (1 - enter) * (L.w - p2X + 20) - charge * gap + knock * carW * 0.45;
    const rattle = v > 3550 ? (Math.floor(v / 90) % 2) * px : 0; // the banger shudders after the K.O.
    const bob = v > 850 && v < 3250 && Math.floor(v / 170 + 1) % 2 ? px : 0;
    const tilt = interpolate(v, [3250, 3350, 3600], [0, -14, -6], Extrapolation.CLAMP);
    return { transform: [{ translateX: x + rattle }, { translateY: bob }, { rotate: `${tilt}deg` }] };
  });

  return (
    <>
      <Animated.View style={[styles.abs, { left: p1X, top }, p1]}>
        <PixelSprite sprite={CAR} palette={BLACK_CAR} px={px} />
      </Animated.View>
      <Animated.View style={[styles.abs, { left: p2X, top }, p2]}>
        <PixelSprite sprite={CAR_RIGHT} palette={RED_CAR} px={px} />
      </Animated.View>
    </>
  );
}

// The giant VS: falls into the middle, then shrinks and sits between the cars.
function BigVs({ t, L }: { t: SharedValue<number>; L: Layout }) {
  const { px, cx, h } = L;
  const vsW = VS[0].length * px;
  const vsH = VS.length * px;
  const restY = L.vsRestY; // on the cars' bonnets
  const upY = L.carTop - vsH * 1.2 - px * 3; // above them, out of the way of the crash
  const midY = h * 0.42 - vsH / 2;
  const style = useAnimatedStyle(() => {
    const v = t.get();
    const fall = seg(v, 900, 1150) ** 2;
    const settle = seg(v, 1500, 1900);
    const hop = seg(v, 2950, 3100); // jumps up out of the way of the crash...
    const back = seg(v, 3700, 3900) ** 2; // ...and drops back between the cars
    const y = interpolate(fall, [0, 1], [-vsH * 4, midY]) + settle * (restY - midY) + (hop - back) * (upY - restY);
    const big = interpolate(settle, [0, 0.8, 1], [3, 1, 1.15]);
    const pulse = v > 1900 ? 1 + Math.sin(v / 120) * 0.04 : 1; // gentle throb
    return { opacity: v < 900 ? 0 : 1, transform: [{ translateY: y }, { scale: big * pulse }] };
  });
  return (
    <Animated.View style={[styles.abs, { left: cx - vsW / 2, top: 0 }, style]}>
      <PixelSprite sprite={VS} palette={SHINE} px={px} />
    </Animated.View>
  );
}

// The robot referee (it stands for the app's automatic search) waves the flag at "FIGHT!".
function Referee({ t, L }: { t: SharedValue<number>; L: Layout }) {
  const { px, cx, floorY } = L;
  const w = REF_IDLE[0].length * px;
  const show = useAnimatedStyle(() => ({ opacity: seg(t.get(), 1900, 2050) }));
  const idle = useAnimatedStyle(() => {
    const v = t.get();
    return { opacity: v >= 2600 && v < 3050 ? 0 : 1 };
  });
  const flag = useAnimatedStyle(() => {
    const v = t.get();
    return { opacity: v >= 2600 && v < 3050 ? 1 : 0 };
  });
  return (
    <Animated.View style={[styles.abs, { left: cx - w / 2, top: floorY + px * 3 }, show]}>
      <Animated.View style={idle}>
        <PixelSprite sprite={REF_IDLE} palette={REF} px={px} />
      </Animated.View>
      <Animated.View style={[styles.abs, { left: 0, top: 0 }, flag]}>
        <PixelSprite sprite={REF_FIGHT} palette={REF} px={px} />
      </Animated.View>
    </Animated.View>
  );
}

// Grey puffs rising from the knocked-out banger.
function Smoke({ t, L }: { t: SharedValue<number>; L: Layout }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <Puff key={i} i={i} t={t} L={L} />
      ))}
    </>
  );
}
function Puff({ i, t, L }: { i: number; t: SharedValue<number>; L: Layout }) {
  const { px, p2X, carW, carH, floorY } = L;
  const size = px * 4;
  const style = useAnimatedStyle(() => {
    const start = 3600 + i * 240;
    const v = t.get();
    if (v < start) return { opacity: 0 };
    const p = ((v - start) % 1200) / 1200;
    return {
      opacity: 0.75 * (1 - p),
      transform: [
        { translateX: Math.sin(p * 6 + i) * px * 3 },
        { translateY: -p * carH * 1.6 },
        { scale: 1 + p * 1.5 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.abs,
        { left: p2X + carW * 0.45 + carW * 0.25 + (i % 2) * px * 4, top: floorY - carH, width: size, height: size },
        styles.puff,
        style,
      ]}
    />
  );
}

// ---------- Health bars, names and timer at the top ----------

function Hud({ t, L }: { t: SharedValue<number>; L: Layout }) {
  const { px, w } = L;
  const margin = px * 4;
  const timerW = TIMER[0].length * px * 2 + px * 6;
  const barW = (w - timerW - margin * 2) / 2;
  const barH = px * 5;
  const drop = useAnimatedStyle(() => ({ transform: [{ translateY: (seg(t.get(), 150, 500) - 1) * barH * 6 }] }));
  // P1 takes a small hit in the crash, P2 loses everything.
  const p1 = useAnimatedStyle(() => ({ width: barW * interpolate(t.get(), [3250, 3400], [1, 0.82], Extrapolation.CLAMP) }));
  const p2 = useAnimatedStyle(() => ({ width: barW * interpolate(t.get(), [3250, 3600], [1, 0], Extrapolation.CLAMP) }));
  // The red "damage" part drains a moment later, like in fighting games.
  const p1Dmg = useAnimatedStyle(() => ({ width: barW * interpolate(t.get(), [3550, 3800], [1, 0.82], Extrapolation.CLAMP) }));
  const p2Dmg = useAnimatedStyle(() => ({ width: barW * interpolate(t.get(), [3600, 4000], [1, 0], Extrapolation.CLAMP) }));

  const bar = (fill: object, dmg: object, side: 'left' | 'right') => (
    <View style={[styles.bar, { width: barW, height: barH, borderWidth: Math.max(2, px / 2), alignItems: side === 'left' ? 'flex-start' : 'flex-end' }]}>
      <Animated.View style={[styles.abs, { top: 0, bottom: 0, [side]: 0, backgroundColor: ARCADE.hpRed }, dmg]} />
      <Animated.View style={[{ height: '100%', backgroundColor: ARCADE.yellow }, fill]} />
    </View>
  );

  return (
    <Animated.View style={[styles.abs, styles.hud, { top: margin * 2, left: margin, right: margin }, drop]}>
      <View style={{ gap: px * 2 }}>
        {bar(p1, p1Dmg, 'left')}
        <PixelSprite sprite={P1_NAME} palette={WHITE} px={Math.max(2, px / 1.5)} />
      </View>
      <PixelSprite sprite={TIMER} palette={YELLOW} px={px * 2} style={{ marginHorizontal: px * 3 }} />
      <View style={{ gap: px * 2, alignItems: 'flex-end' }}>
        {bar(p2, p2Dmg, 'right')}
        <PixelSprite sprite={P2_NAME} palette={WHITE} px={Math.max(2, px / 1.5)} />
      </View>
    </Animated.View>
  );
}

// ---------- Words ----------

type BannerProps = {
  t: SharedValue<number>;
  L: Layout;
  y: number;
  a: number; // appears at
  b: number; // gone by
  sprite: Sprite;
  palette: Record<string, string>;
  scale: number;
};
function Banner({ t, L, y, a, b, sprite, palette, scale }: BannerProps) {
  // Big, but never wider than the screen or taller than a sixth of it.
  const px = Math.max(
    2,
    Math.min(L.px * scale, Math.floor((L.w * 0.85) / sprite[0].length), Math.floor((L.h * 0.16) / sprite.length)),
  );
  const style = useAnimatedStyle(() => bannerStyle(t.get(), a, b));
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, styles.center, { top: y - (sprite.length * px) / 2 }, style]}>
      <PixelSprite sprite={sprite} palette={palette} px={px} />
    </Animated.View>
  );
}

// The app name above the VS. It appears once the VS has landed, steps aside
// for the fight, and comes back for the ending.
function Title({ t, L }: { t: SharedValue<number>; L: Layout }) {
  const style = useAnimatedStyle(() => {
    const v = t.get();
    const show = seg(v, 1800, 2000) - seg(v, 2900, 3000) + seg(v, 4500, 4700);
    const pop = interpolate(v, [1800, 1950, 2050], [1.6, 0.95, 1], Extrapolation.CLAMP);
    return { opacity: show, transform: [{ scale: v < 4500 ? pop : 1 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, styles.center, { top: L.titleTop }, style]}>
      <PixelSprite sprite={TITLE} palette={TITLE_COLORS} px={L.titlePx} />
    </Animated.View>
  );
}

function Outro({ t, L }: { t: SharedValue<number>; L: Layout }) {
  const { px } = L;
  const outroH = KEEP.length * px * 2 + px * 3;
  const words = useAnimatedStyle(() => ({ opacity: seg(t.get(), 4600, 4800) }));
  const skip = useAnimatedStyle(() => ({ opacity: seg(t.get(), 4900, 5100) }));
  // "TAP TO START" blinks from the very beginning, like an arcade machine waiting for a coin.
  const tap = useAnimatedStyle(() => ({ opacity: Math.floor(t.get() / 400) % 2 ? 0 : 1 }));
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.abs, styles.center, { top: L.titleTop - px * 4 - outroH, gap: px * 3 }]}>
        <Animated.View style={words}>
          <PixelSprite sprite={KEEP} palette={{ T: ARCADE.hpGreen }} px={px} />
        </Animated.View>
        <Animated.View style={skip}>
          <PixelSprite sprite={SKIP} palette={{ T: ARCADE.hpRed }} px={px} />
        </Animated.View>
      </Animated.View>
      <View pointerEvents="none" style={[styles.abs, styles.center, { bottom: px * 10, gap: px * 5 }]}>
        <Text style={styles.credit} numberOfLines={1}>
          built with help from Claude
        </Text>
        <Animated.View style={tap}>
          <PixelSprite sprite={TAP} palette={YELLOW} px={px} />
        </Animated.View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: ARCADE.night, overflow: 'hidden' },
  fill: { flex: 1 },
  abs: { position: 'absolute' },
  center: { left: 0, right: 0, alignItems: 'center' },
  slant: { transform: [{ rotate: '12deg' }], transformOrigin: 'left center' },
  floor: { left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  floorLine: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: 'rgba(255,255,255,0.12)' },
  white: { backgroundColor: ARCADE.white },
  puff: { backgroundColor: '#B8B8B8' },
  hud: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  bar: { borderColor: ARCADE.white, backgroundColor: '#1A1030', overflow: 'hidden' },
  credit: { textAlign: 'center', color: '#B9C2D9', fontFamily: Fonts.mono, fontSize: 12 },
});
