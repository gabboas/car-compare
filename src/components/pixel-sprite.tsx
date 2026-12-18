import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import type { Palette, Sprite } from '@/constants/arcade-art';

type Props = {
  sprite: Sprite; // the drawing: one string per row, one letter per pixel
  palette: Palette; // which colour each letter means
  px: number; // how big one pixel is on screen
  style?: StyleProp<ViewStyle>;
};

/*
 * Draws pixel art from src/constants/arcade-art.ts with plain Views.
 * To keep it fast, pixels of the same colour next to each other in a row
 * are joined into one wide rectangle (a "run"), so a car is about 100
 * rectangles instead of 400 squares. Works the same on web and Android.
 */
export function PixelSprite({ sprite, palette, px, style }: Props) {
  const runs = useMemo(() => toRuns(sprite, palette), [sprite, palette]);
  const width = (sprite[0]?.length ?? 0) * px;
  const height = sprite.length * px;
  return (
    <View style={[{ width, height }, style]} pointerEvents="none">
      {runs.map((r, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: r.col * px,
            top: r.row * px,
            width: r.len * px,
            height: px,
            backgroundColor: r.color,
          }}
        />
      ))}
    </View>
  );
}

type Run = { row: number; col: number; len: number; color: string };

function toRuns(sprite: Sprite, palette: Palette): Run[] {
  const runs: Run[] = [];
  sprite.forEach((line, row) => {
    let start = 0;
    for (let col = 1; col <= line.length; col++) {
      if (col === line.length || line[col] !== line[start]) {
        const color = palette[line[start]];
        if (line[start] !== '.' && color) runs.push({ row, col: start, len: col - start, color });
        start = col;
      }
    }
  });
  return runs;
}
