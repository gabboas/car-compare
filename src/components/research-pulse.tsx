import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand, Spacing } from '@/constants/theme';

// What the AI is doing, shown one after another while it researches.
const STEPS = [
  'Searching reviews',
  'Checking recalls and common faults',
  'Looking up parts prices',
  'Comparing reliability and comfort',
  'Writing up the results',
];

const useNative = Platform.OS !== 'web';
const loop = (v: Animated.Value, duration: number, easing = Easing.inOut(Easing.quad)) =>
  Animated.loop(
    Animated.sequence([
      Animated.timing(v, { toValue: 1, duration, easing, useNativeDriver: useNative }),
      Animated.timing(v, { toValue: 0, duration, easing, useNativeDriver: useNative }),
    ]),
  );

// A small robot reading a book: its eyes scan along the lines, the antenna
// blinks, and a page turns now and then. Shown while the AI researches a car.
export function ResearchPulse({ carName, waitingForKey }: { carName: string; waitingForKey?: boolean }) {
  const [eyes] = useState(() => new Animated.Value(0));
  const [blink] = useState(() => new Animated.Value(0));
  const [page] = useState(() => new Animated.Value(0));
  const [step, setStep] = useState(0);

  useEffect(() => {
    const anims = [
      loop(eyes, 900),
      loop(blink, 600, Easing.linear),
      Animated.loop(
        Animated.sequence([
          Animated.delay(1800),
          Animated.timing(page, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: useNative }),
          Animated.timing(page, { toValue: 0, duration: 0, useNativeDriver: useNative }),
        ]),
      ),
    ];
    anims.forEach((a) => a.start());
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 9000);
    return () => {
      anims.forEach((a) => a.stop());
      clearInterval(timer);
    };
  }, [eyes, blink, page]);

  const eyeShift = eyes.interpolate({ inputRange: [0, 1], outputRange: [-3, 3] });
  const headBob = eyes.interpolate({ inputRange: [0, 1], outputRange: [0, -1.5] });
  const antennaOpacity = blink.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] });
  // The turning page: it swings from the right half of the book over to the left half.
  const pageScale = page.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.05, -1] });

  return (
    <View style={styles.row} accessibilityRole="progressbar" accessibilityLabel={`Researching ${carName}`}>
      <View style={styles.figure}>
        {/* Robot */}
        <Animated.View style={[styles.robot, { transform: [{ translateY: headBob }] }]}>
          <Animated.View style={[styles.antennaBall, { opacity: antennaOpacity }]} />
          <View style={styles.antenna} />
          <View style={styles.head}>
            <View style={styles.eyesBox}>
              <Animated.View style={[styles.eye, { transform: [{ translateX: eyeShift }] }]} />
              <Animated.View style={[styles.eye, { transform: [{ translateX: eyeShift }] }]} />
            </View>
          </View>
        </Animated.View>
        {/* Open book held below the face */}
        <View style={styles.book}>
          <View style={styles.pageLeft}>
            <View style={styles.line} />
            <View style={[styles.line, styles.short]} />
            <View style={styles.line} />
          </View>
          <View style={styles.pageRight}>
            <View style={styles.line} />
            <View style={styles.line} />
            <View style={[styles.line, styles.short]} />
          </View>
          <Animated.View style={[styles.turning, { transform: [{ translateX: -13 }, { scaleX: pageScale }, { translateX: 13 }] }]} />
        </View>
      </View>
      <View style={styles.text}>
        <ThemedText type="smallBold">
          {waitingForKey ? 'Our robot researcher is waiting for an API key' : `AI is researching ${carName}`}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {waitingForKey ? 'Add ANTHROPIC_API_KEY to the .env file and restart.' : `${STEPS[step]}… (up to a minute)`}
        </ThemedText>
      </View>
    </View>
  );
}

const PAGE = '#FFF8E1';
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two },
  text: { flex: 1, gap: 2 },
  figure: { width: 64, height: 68, alignItems: 'center' },
  robot: { alignItems: 'center' },
  antennaBall: { width: 8, height: 8, borderRadius: 4, backgroundColor: Brand.accent },
  antenna: { width: 2, height: 5, backgroundColor: Brand.primary },
  head: {
    width: 40,
    height: 28,
    borderRadius: 9,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyesBox: { flexDirection: 'row', gap: 8 },
  eye: { width: 8, height: 8, borderRadius: 4, backgroundColor: Brand.accent },
  book: {
    position: 'absolute',
    bottom: 0,
    width: 52,
    height: 22,
    flexDirection: 'row',
    borderRadius: 3,
    backgroundColor: Brand.accent,
    padding: 2,
    gap: 2,
  },
  pageLeft: { flex: 1, backgroundColor: PAGE, borderRadius: 2, padding: 3, gap: 3, justifyContent: 'center' },
  pageRight: { flex: 1, backgroundColor: PAGE, borderRadius: 2, padding: 3, gap: 3, justifyContent: 'center' },
  line: { height: 2, borderRadius: 1, backgroundColor: '#B9A877' },
  short: { width: '60%' },
  turning: {
    position: 'absolute',
    right: 2,
    top: 2,
    bottom: 2,
    width: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
});
