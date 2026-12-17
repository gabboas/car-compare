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

// A small animation for the AI agent: a pulsing ring, three bouncing dots,
// and a status line that moves through the steps.
export function ResearchPulse({ carName }: { carName: string }) {
  const [pulse] = useState(() => new Animated.Value(0));
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));
  const [step, setStep] = useState(0);

  useEffect(() => {
    const ring = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: useNative }),
    );
    const bounce = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(d, { toValue: 1, duration: 320, useNativeDriver: useNative }),
          Animated.timing(d, { toValue: 0, duration: 320, useNativeDriver: useNative }),
          Animated.delay((2 - i) * 160),
        ]),
      ),
    );
    ring.start();
    bounce.forEach((b) => b.start());
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 9000);
    return () => {
      ring.stop();
      bounce.forEach((b) => b.stop());
      clearInterval(timer);
    };
  }, [pulse, dots]);

  const ringStyle = {
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }],
  };

  return (
    <View style={styles.row} accessibilityRole="progressbar" accessibilityLabel={`Researching ${carName}`}>
      <View style={styles.badge}>
        <Animated.View style={[styles.ring, ringStyle]} />
        <View style={styles.core}>
          {dots.map((d, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                { transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }] },
              ]}
            />
          ))}
        </View>
      </View>
      <View style={styles.text}>
        <ThemedText type="smallBold">AI is researching {carName}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {STEPS[step]}… (up to a minute)
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two },
  badge: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: Brand.accent },
  core: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Brand.onPrimary },
  text: { flex: 1, gap: 2 },
});
