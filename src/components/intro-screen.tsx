import { PressStart2P_400Regular, useFonts } from '@expo-google-fonts/press-start-2p';
import { useEffect, useState } from 'react';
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

import { Brand } from '@/constants/theme';

/*
 * The intro shown once when the app starts (about 3.4 seconds, tap to skip).
 * Arcade style, because comparing cars is like a match: one against the other.
 *
 * The story: "CAR" and "BANGER" slide in from each side and "VS" slams down.
 * Then three cars race up a road. At the crossroads our robot referee
 * (it stands for the app's automatic search) waves two of them off, the
 * "bangers", one left and one right. Only the amber car keeps going straight:
 * that's the one worth buying.
 *
 * How the animation works: one number, `t`, counts from 0 to TOTAL
 * milliseconds. Every moving part (cars, robot arms, text) works out where it
 * should be from `t`. That keeps everything in sync, and it runs on the UI
 * thread (Reanimated), so it stays smooth on phones.
 */

const TOTAL = 3400; // whole intro, in ms
const DRIVE_START = 500; // cars start once the title has landed
const ARRIVE = 900; // when the cars reach the crossroads
const TURN = 350; // how long a turn takes
const EXIT = 700; // driving off the screen after the turn
const FADE_OUT = 300; // fade at the very end

type Props = { onDone: () => void };

export function IntroScreen({ onDone }: Props) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [fontsLoaded] = useFonts({ PressStart2P_400Regular });
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);

  // Start the clock once we know the screen size.
  useEffect(() => {
    if (!size) return;
    if (reduceMotion) {
      // People who turned off animations in their phone settings just see the final picture.
      t.set(2000);
      const timer = setTimeout(onDone, 1500);
      return () => clearTimeout(timer);
    }
    t.set(withTiming(TOTAL, { duration: TOTAL, easing: Easing.linear }));
    const timer = setTimeout(onDone, TOTAL);
    return () => clearTimeout(timer);
  }, [size, reduceMotion, onDone, t]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size && width > 0 && height > 0) setSize({ w: width, h: height });
  };

  const fadeOut = useAnimatedStyle(() => ({
    opacity: interpolate(t.get(), [TOTAL - FADE_OUT, TOTAL], [1, 0], Extrapolation.CLAMP),
  }));
  // "CAR" slides in from the left, "BANGER" from the right, then "VS" slams down.
  const slideW = size ? size.w : 400;
  const carWord = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(t.get(), [0, 300], [-slideW, 0], Extrapolation.CLAMP) }],
  }));
  const bangerWord = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(t.get(), [0, 300], [slideW, 0], Extrapolation.CLAMP) }],
  }));
  const vsWord = useAnimatedStyle(() => ({
    opacity: interpolate(t.get(), [300, 360], [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(t.get(), [300, 450, 520], [3, 0.9, 1], Extrapolation.CLAMP) }],
  }));
  // A quick screen shake when "VS" lands.
  const shake = useAnimatedStyle(() => {
    const now = t.get();
    const s = now > 450 && now < 650 ? Math.sin(now / 12) * 4 * (1 - (now - 450) / 200) : 0;
    return { transform: [{ translateX: s }] };
  });
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(t.get(), [1900, 2200], [0, 1], Extrapolation.CLAMP),
  }));
  // Blinks like an old arcade "press start".
  const blink = useAnimatedStyle(() => ({ opacity: Math.sin(t.get() / 160) > -0.2 ? 1 : 0 }));

  const word = size ? Math.min(34, size.w * 0.065) : 22;
  const pixel = fontsLoaded ? { fontFamily: 'PressStart2P_400Regular' } : { fontWeight: '900' as const };

  return (
    <Animated.View style={[styles.screen, fadeOut]} onLayout={onLayout}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onDone} accessibilityRole="button" accessibilityLabel="Skip intro">
        <Animated.View style={[StyleSheet.absoluteFill, shake]} pointerEvents="none">
          {size && <Scene w={size.w} h={size.h} t={t} />}

          <View style={[styles.titleBox, { top: size ? size.h * 0.09 : 60 }]}>
            <View style={styles.titleRow} accessibilityRole="header" accessibilityLabel="Car vs Banger">
              <Animated.Text style={[styles.word, pixel, { fontSize: word, color: Brand.accent }, carWord]}>CAR</Animated.Text>
              <Animated.Text style={[styles.vs, pixel, { fontSize: word * 1.9 }, vsWord]}>VS</Animated.Text>
              <Animated.Text style={[styles.word, pixel, { fontSize: word }, bangerWord]}>BANGER</Animated.Text>
            </View>
            <Animated.View style={[styles.taglineBox, taglineStyle]}>
              <Text style={[styles.tagline, pixel]}>KEEP THE CAR.</Text>
              <Text style={[styles.tagline, pixel]}>SKIP THE BANGER.</Text>
              <Text style={styles.credit}>Robot referee built with help from Claude</Text>
            </Animated.View>
          </View>
        </Animated.View>

        <Animated.View style={[styles.skip, blink]} pointerEvents="none">
          <Text style={[styles.skipText, pixel]}>TAP TO SKIP</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

// ---------- The road, cars and robot ----------

function Scene({ w, h, t }: { w: number; h: number; t: SharedValue<number> }) {
  // Sizes scale with the screen so it fits small phones and big monitors.
  const lane = Math.min(72, Math.max(50, w / 6));
  const cx = w / 2; // middle of the main road
  const roadW = lane * 3 + 16;
  const yTurn = h * 0.66; // where the side cars start turning
  const radius = lane; // how wide the turns are
  const crossY = yTurn - radius; // middle of the cross road
  const crossH = lane * 1.6;
  const carW = lane * 0.56;
  const carL = carW * 1.8;

  const dashes = [];
  // Lane lines on the main road (skipping the crossroads).
  for (let y = 0; y < h; y += 36) {
    if (y + 18 > crossY - crossH / 2 && y < crossY + crossH / 2) continue;
    for (const x of [cx - lane / 2, cx + lane / 2]) {
      dashes.push(<View key={`v${x}-${y}`} style={[styles.dash, { left: x - 1.5, top: y, width: 3, height: 18 }]} />);
    }
  }
  // Middle line on the cross road (skipping the main road).
  for (let x = 0; x < w; x += 36) {
    if (x + 18 > cx - roadW / 2 && x < cx + roadW / 2) continue;
    dashes.push(<View key={`h${x}`} style={[styles.dash, { left: x, top: crossY - 1.5, width: 18, height: 3 }]} />);
  }

  const geo = { cx, lane, h, w, yTurn, radius, carW, carL };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Roads */}
      <View style={[styles.road, { left: cx - roadW / 2, width: roadW, top: 0, bottom: 0 }]} />
      <View style={[styles.road, { left: 0, right: 0, top: crossY - crossH / 2, height: crossH }]} />
      {dashes}

      {/* Robot referee on the corner, just below the cross road on the right */}
      <Robot t={t} left={cx + roadW / 2 + Math.max(20, (w / 2 - roadW / 2 - 50) / 2)} top={crossY + crossH / 2 + 34} />

      {/* Two bangers that turn off, and the winner that goes straight */}
      <MovingCar t={t} geo={geo} kind="left" colors={BANGER_GREY} rusty />
      <MovingCar t={t} geo={geo} kind="right" colors={BANGER_RED} rusty />
      <MovingCar t={t} geo={geo} kind="middle" colors={WINNER} />
    </View>
  );
}

type Geo = { cx: number; lane: number; h: number; w: number; yTurn: number; radius: number; carW: number; carL: number };
type CarColors = { body: string; roof: string };

const WINNER: CarColors = { body: Brand.accent, roof: '#FFD45A' };
const BANGER_GREY: CarColors = { body: '#8A8377', roof: '#A39C90' };
const BANGER_RED: CarColors = { body: '#9A4A30', roof: '#B5664B' };

function MovingCar({ t, geo, kind, colors, rusty }: { t: SharedValue<number>; geo: Geo; kind: 'left' | 'middle' | 'right'; colors: CarColors; rusty?: boolean }) {
  const { cx, lane, h, w, yTurn, radius, carW, carL } = geo;
  // Each car starts just below the screen, slightly staggered so they don't look robotic.
  const startY = h + carL + (kind === 'middle' ? 0 : kind === 'left' ? 40 : 70);
  const arrive = ARRIVE + (kind === 'right' ? 120 : 0);
  const x0 = kind === 'left' ? cx - lane : kind === 'right' ? cx + lane : cx;
  const side = kind === 'left' ? -1 : 1; // which way to turn

  const style = useAnimatedStyle(() => {
    const now = t.get() - DRIVE_START;
    let x = x0;
    let y: number;
    let angle = 0; // degrees, 0 = pointing up the screen

    if (now < 0) {
      y = startY;
    } else if (now < arrive) {
      // Drive up to the crossroads.
      y = startY + (yTurn - startY) * (now / arrive);
    } else if (kind === 'middle') {
      // Keep going straight and speed up until it leaves the top of the screen.
      const u = Math.min(1, (now - arrive) / 900);
      const cruise = ((startY - yTurn) / arrive) * 900 * u;
      const extra = Math.max(0, yTurn + carL - (startY - yTurn) / arrive * 900) * u * u;
      y = yTurn - cruise - extra;
    } else if (now < arrive + TURN) {
      // Turn along a quarter circle.
      const theta = ((now - arrive) / TURN) * (Math.PI / 2);
      x = x0 + side * radius * (1 - Math.cos(theta));
      y = yTurn - radius * Math.sin(theta);
      angle = side * (theta * 180) / Math.PI;
    } else {
      // Drive off the side of the screen.
      const u = Math.min(1, (now - arrive - TURN) / EXIT);
      const turnEndX = x0 + side * radius;
      const offX = side < 0 ? -carL * 2 : w + carL * 2;
      x = turnEndX + (offX - turnEndX) * u;
      y = yTurn - radius;
      angle = side * 90;
    }
    return {
      transform: [{ translateX: x - carW / 2 }, { translateY: y - carL / 2 }, { rotate: `${angle}deg` }],
    };
  });

  return (
    <Animated.View style={[styles.car, { width: carW, height: carL }, style]}>
      <TopDownCar w={carW} l={carL} colors={colors} rusty={rusty} />
    </Animated.View>
  );
}

// A car seen from above, nose pointing up, drawn from plain boxes.
function TopDownCar({ w, l, colors, rusty }: { w: number; l: number; colors: CarColors; rusty?: boolean }) {
  const wheel = { width: w * 0.18, height: l * 0.2, backgroundColor: '#111' };
  return (
    <>
      <View style={[styles.abs, wheel, { left: -w * 0.07, top: l * 0.14 }]} />
      <View style={[styles.abs, wheel, { right: -w * 0.07, top: l * 0.14 }]} />
      <View style={[styles.abs, wheel, { left: -w * 0.07, bottom: l * 0.12 }]} />
      <View style={[styles.abs, wheel, { right: -w * 0.07, bottom: l * 0.12 }]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.body, borderRadius: 3 }]} />
      {/* Headlights */}
      <View style={[styles.abs, styles.light, { left: w * 0.12, top: 2, width: w * 0.22 }]} />
      <View style={[styles.abs, styles.light, { right: w * 0.12, top: 2, width: w * 0.22 }]} />
      {/* Windscreen, roof, rear window */}
      <View style={[styles.abs, styles.glass, { left: w * 0.14, right: w * 0.14, top: l * 0.24, height: l * 0.16, }]} />
      <View style={[styles.abs, { left: w * 0.16, right: w * 0.16, top: l * 0.41, height: l * 0.27, backgroundColor: colors.roof }]} />
      <View style={[styles.abs, styles.glass, { left: w * 0.16, right: w * 0.16, top: l * 0.69, height: l * 0.1 }]} />
      {/* Rust patches on the bangers */}
      {rusty && (
        <>
          <View style={[styles.abs, styles.rust, { left: w * 0.55, top: l * 0.08, width: w * 0.28, height: w * 0.22 }]} />
          <View style={[styles.abs, styles.rust, { left: w * 0.1, top: l * 0.84, width: w * 0.24, height: w * 0.16 }]} />
        </>
      )}
    </>
  );
}

// ---------- The robot referee ----------

const ROBOT = '#E6EEEC';
const ROBOT_SHADE = '#C9D6D3';

function Robot({ t, left, top }: { t: SharedValue<number>; left: number; top: number }) {
  // Left arm points left as the first banger turns, right arm points right
  // for the second, then both go up to cheer the winner on.
  const leftArm = useAnimatedStyle(() => {
    const now = t.get() - DRIVE_START;
    let deg = interpolate(now, [550, 800, 1250, 1450], [0, 80, 80, 155], Extrapolation.CLAMP);
    if (now > 800 && now < 1250) deg += 12 * Math.sin((now - 800) / 45); // waving
    return { transform: [{ rotate: `${deg}deg` }] };
  });
  const rightArm = useAnimatedStyle(() => {
    const now = t.get() - DRIVE_START;
    let deg = interpolate(now, [700, 950, 1250, 1450], [0, -80, -80, -155], Extrapolation.CLAMP);
    if (now > 950 && now < 1250) deg -= 12 * Math.sin((now - 950) / 45);
    return { transform: [{ rotate: `${deg}deg` }] };
  });
  const hop = useAnimatedStyle(() => {
    const now = t.get() - DRIVE_START;
    const jump = now > 1450 && now < 2050 ? Math.abs(Math.sin(((now - 1450) / 300) * Math.PI)) * 6 : 0;
    return { transform: [{ translateY: -jump }, { scale: 1.4 }] };
  });
  const antenna = useAnimatedStyle(() => ({ opacity: Math.sin(t.get() / 110) > 0 ? 1 : 0.35 }));

  return (
    <Animated.View style={[styles.robot, { left, top }, hop]}>
      <Animated.View style={[styles.antennaBall, antenna]} />
      <View style={styles.antennaStick} />
      <View style={styles.head}>
        <View style={styles.visor}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </View>
      </View>
      <View style={styles.bodyRow}>
        <Animated.View style={[styles.arm, leftArm]}>
          <View style={styles.hand} />
        </Animated.View>
        {/* Striped referee shirt */}
        <View style={styles.body}>
          <View style={styles.stripe} />
          <View style={styles.stripe} />
          <View style={styles.stripe} />
        </View>
        <Animated.View style={[styles.arm, rightArm]}>
          <View style={styles.hand} />
        </Animated.View>
      </View>
      <View style={styles.legs}>
        <View style={styles.leg} />
        <View style={styles.leg} />
      </View>
    </Animated.View>
  );
}

const PIXEL_SHADOW = { textShadowColor: '#000', textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0 } as const;

const styles = StyleSheet.create({
  screen: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: '#0B2B27', overflow: 'hidden' },
  abs: { position: 'absolute' },
  road: { position: 'absolute', backgroundColor: '#1D2427' },
  dash: { position: 'absolute', backgroundColor: '#F2F4F5' },
  car: { position: 'absolute', left: 0, top: 0 },
  light: { height: 3, backgroundColor: '#FFF6C8' },
  glass: { backgroundColor: '#1C2A30' },
  rust: { backgroundColor: 'rgba(80,35,10,0.6)' },

  titleBox: { position: 'absolute', left: 8, right: 8, alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  word: { color: Brand.onPrimary, ...PIXEL_SHADOW },
  vs: { color: '#FF4D3D', ...PIXEL_SHADOW, textShadowOffset: { width: 4, height: 4 } },
  taglineBox: { alignItems: 'center', marginTop: 18, gap: 8, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: 'rgba(0,0,0,0.6)' },
  tagline: { color: Brand.onPrimary, fontSize: 11, lineHeight: 16, textAlign: 'center', ...PIXEL_SHADOW, textShadowOffset: { width: 2, height: 2 } },
  credit: { color: 'rgba(255,255,255,0.7)', fontSize: 12, textAlign: 'center', marginTop: 4 },

  skip: { position: 'absolute', bottom: 28, left: 0, right: 0, alignItems: 'center' },
  skipText: { color: Brand.accent, fontSize: 11, ...PIXEL_SHADOW, textShadowOffset: { width: 2, height: 2 } },

  robot: { position: 'absolute', width: 50, alignItems: 'center' },
  antennaBall: { width: 8, height: 8, backgroundColor: Brand.accent },
  antennaStick: { width: 2, height: 6, backgroundColor: ROBOT },
  head: { width: 36, height: 26, backgroundColor: ROBOT, alignItems: 'center', justifyContent: 'center' },
  visor: {
    width: 28,
    height: 12,
    backgroundColor: Brand.primaryDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  eye: { width: 6, height: 6, backgroundColor: Brand.accent },
  bodyRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 2 },
  body: { width: 28, height: 24, backgroundColor: ROBOT, flexDirection: 'row', justifyContent: 'space-evenly' },
  stripe: { width: 4, height: '100%', backgroundColor: '#1B1B1B' },
  arm: {
    width: 6,
    height: 20,
    marginHorizontal: 1,
    marginTop: 2,
    backgroundColor: ROBOT_SHADE,
    alignItems: 'center',
    justifyContent: 'flex-end',
    transformOrigin: 'top',
  },
  hand: { width: 8, height: 8, marginBottom: -4, backgroundColor: Brand.accent },
  legs: { flexDirection: 'row', gap: 8 },
  leg: { width: 6, height: 10, backgroundColor: ROBOT_SHADE },
});
