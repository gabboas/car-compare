import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

// A small 3D-style car made only from Views (no images, no extra libraries, free).
// It sways slowly left and right in perspective, so it reads as a 3D model.
type Shape = 'small' | 'family' | 'suv';

const PAINT = ['#C0392B', '#2E6FD8', '#2F9E6E', '#D9822B', '#6C5CE7', '#7F8C8D', '#16A085', '#B03A7A'];

function paintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 997;
  return PAINT[h % PAINT.length];
}

// Length, roof height and cabin shape per body size.
const SHAPES: Record<Shape, { body: number; roof: number; cabin: number; cabinLeft: number }> = {
  small: { body: 70, roof: 20, cabin: 40, cabinLeft: 14 },
  family: { body: 84, roof: 18, cabin: 46, cabinLeft: 18 },
  suv: { body: 84, roof: 26, cabin: 56, cabinLeft: 12 },
};

export function Car3D({ name, shape }: { name: string; shape: Shape }) {
  const spin = useSharedValue(-1);
  useEffect(() => {
    spin.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [spin]);
  const style = useAnimatedStyle(() => ({
    transform: [{ perspective: 400 }, { rotateY: `${spin.value * 28}deg` }, { rotateX: '-6deg' }],
  }));

  const paint = paintFor(name);
  const s = SHAPES[shape];

  return (
    <View style={styles.stage} accessibilityLabel={`3D preview of ${name}`}>
      <View style={styles.shadow} />
      <Animated.View style={[{ width: s.body + 20, height: 60 }, style]}>
        <View style={[styles.cabin, { left: s.cabinLeft, width: s.cabin, height: s.roof, backgroundColor: paint, bottom: 29 }]}>
          <View style={[styles.window, { left: 4, width: s.cabin / 2 - 6 }]} />
          <View style={[styles.window, { right: 4, width: s.cabin / 2 - 6 }]} />
        </View>
        <View style={[styles.body, { width: s.body, backgroundColor: paint }]}>
          <View style={styles.stripe} />
          <View style={styles.light} />
        </View>
        <View style={[styles.wheel, { left: 10 }]} />
        <View style={[styles.wheel, { left: s.body - 22 }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { width: 110, height: 64, alignItems: 'center', justifyContent: 'flex-end' },
  shadow: { position: 'absolute', bottom: 2, width: 84, height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.25)' },
  body: { position: 'absolute', bottom: 8, left: 0, height: 22, borderRadius: 8, overflow: 'hidden' },
  stripe: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 7, backgroundColor: 'rgba(0,0,0,0.28)' },
  light: { position: 'absolute', right: 3, top: 5, width: 7, height: 5, borderRadius: 2, backgroundColor: '#FFE8A3' },
  cabin: { position: 'absolute', borderTopLeftRadius: 12, borderTopRightRadius: 10, overflow: 'hidden', filter: 'brightness(1.12)' },
  window: { position: 'absolute', top: 4, bottom: 0, backgroundColor: '#BFE3F5', borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  wheel: { position: 'absolute', bottom: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: '#15191B', borderWidth: 4, borderColor: '#9AA4AA' },
});
