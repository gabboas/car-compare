import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Pop, Radius, Spacing } from '@/constants/theme';
import { MAX_CARS, useCompare } from '@/context/compare-context';
import { carName } from '@/data/cars';
import { useTheme } from '@/hooks/use-theme';

// Three boxes side by side: a picked car fills a box, an empty box says "Add car".
export function CarSlots() {
  const theme = useTheme();
  const { cars, removeCar } = useCompare();

  // Build a list of exactly 3 items: the picked cars, then empty spaces (null).
  const slots = [...cars, ...Array(MAX_CARS - cars.length).fill(null)];

  return (
    <View style={styles.row}>
      {slots.map((car, index) =>
        car ? (
          <View
            key={car.id}
            style={[styles.slot, { backgroundColor: theme.card, borderColor: theme.tint }]}>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
              {car.make}
            </ThemedText>
            <ThemedText type="smallBold" numberOfLines={2}>
              {car.model}
            </ThemedText>
            {car.litres || car.engine ? (
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                {car.litres ? `${car.litres.toFixed(1)} L${car.fuel ? ` ${car.fuel}` : ''}` : car.engine}
              </ThemedText>
            ) : null}
            <Pressable
              onPress={() => removeCar(car.id)}
              hitSlop={14}
              style={styles.remove}
              accessibilityLabel={`Remove ${carName(car)}`}>
              <Icon ios="xmark.circle.fill" material="cancel" size={22} color={theme.textSecondary} />
            </Pressable>
          </View>
        ) : (
          <Pressable
            key={`empty-${index}`}
            onPress={() => router.push('/pick-car')}
            style={({ pressed }) => [
              styles.slot,
              styles.empty,
              { borderColor: theme.tint, backgroundColor: theme.card },
              Pop,
              pressed && styles.pressed,
            ]}>
            <Icon ios="plus" material="add" size={22} color={theme.tint} />
            <ThemedText type="caption" style={{ color: theme.tint }}>
              Add car
            </ThemedText>
          </Pressable>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  slot: {
    flex: 1,
    minHeight: 84,
    borderRadius: Radius.medium,
    borderWidth: 1.5,
    padding: Spacing.two,
    justifyContent: 'center',
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  remove: {
    position: 'absolute',
    top: Spacing.one,
    right: Spacing.one,
  },
  pressed: {
    opacity: 0.6,
  },
});
