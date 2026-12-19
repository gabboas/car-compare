import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { YEARS } from '@/data/year-effect';
import { useTheme } from '@/hooks/use-theme';

// A sideways scroll of model years (newest first). Tap a year to pick it.
export function YearPicker({ year, onPick }: { year: number | undefined; onPick: (year: number | undefined) => void }) {
  const theme = useTheme();
  const chip = (label: string, value: number | undefined) => {
    const active = year === value;
    return (
      <Pressable
        key={label}
        onPress={() => onPick(value)}
        accessibilityRole="button"
        accessibilityLabel={`Model year ${value}`}
        style={[styles.chip, { borderColor: active ? theme.tint : theme.border, backgroundColor: active ? theme.tint : 'transparent' }]}>
        <ThemedText type="caption" style={active ? { color: '#fff' } : undefined}>
          {label}
        </ThemedText>
      </Pressable>
    );
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
      {YEARS.map((y) => chip(String(y), y))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: Spacing.two, paddingVertical: Spacing.half },
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
});
