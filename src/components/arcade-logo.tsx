import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { PixelSprite } from '@/components/pixel-sprite';
import { BLACK_CAR, CAR, RED_CAR, SHINE, VS, flip } from '@/constants/arcade-art';

const CAR_LEFT = CAR; // black car, facing right
const CAR_RIGHT = flip(CAR); // red car, facing left

// The VS only drops in once per app start, not every time a tab opens.
let alreadyPlayed = false;

type Props = {
  px?: number; // size of one pixel
  play?: boolean; // run the drop-in animation now (once per app start)
};

/*
 * The logo: black car and red car facing each other, with a yellow VS.
 * Animation (like a fighting game's versus screen):
 *   1. The VS falls from above, big, and slams into the middle.
 *   2. It shrinks and settles between the two cars, and the cars jolt.
 * Tap the logo to play it again.
 */
export function ArcadeLogo({ px = 2, play = true }: Props) {
  const reduceMotion = useReducedMotion();
  const drop = useSharedValue(alreadyPlayed ? 1 : 0); // 0 = above, 1 = landed
  const size = useSharedValue(1); // VS scale
  const jolt = useSharedValue(0); // cars shaking from the impact

  const run = () => {
    if (reduceMotion) return;
    drop.set(0);
    size.set(2.2);
    drop.set(withTiming(1, { duration: 380, easing: Easing.in(Easing.quad) }));
    size.set(withDelay(500, withSpring(1, { damping: 9, stiffness: 180 })));
    jolt.set(withDelay(
      380,
      withSequence(
        withTiming(1, { duration: 50 }),
        withTiming(-1, { duration: 50 }),
        withTiming(0.5, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      ),
    ));
  };

  useEffect(() => {
    if (play && !alreadyPlayed) {
      alreadyPlayed = true;
      run();
    }
    // `run` only uses shared values, which never change identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play]);

  const vsH = VS.length * px;
  const vsStyle = useAnimatedStyle(() => ({
    opacity: drop.get() === 0 ? 0 : 1,
    transform: [{ translateY: (drop.get() - 1) * vsH * 4 }, { scale: size.get() }],
  }));
  const leftStyle = useAnimatedStyle(() => ({ transform: [{ translateX: jolt.get() * -px * 2 }] }));
  const rightStyle = useAnimatedStyle(() => ({ transform: [{ translateX: jolt.get() * px * 2 }] }));

  return (
    <Pressable
      onPress={run}
      accessibilityRole="image"
      accessibilityLabel="Car vs Banger logo: a black car and a red car facing each other with VS between them"
      style={styles.row}>
      <Animated.View style={leftStyle}>
        <PixelSprite sprite={CAR_LEFT} palette={BLACK_CAR} px={px} />
      </Animated.View>
      <Animated.View style={[styles.vs, { marginHorizontal: px, marginBottom: px * 3 }, vsStyle]}>
        <PixelSprite sprite={VS} palette={SHINE} px={px} />
      </Animated.View>
      <Animated.View style={rightStyle}>
        <PixelSprite sprite={CAR_RIGHT} palette={RED_CAR} px={px} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'center' },
  vs: { zIndex: 2 },
});
