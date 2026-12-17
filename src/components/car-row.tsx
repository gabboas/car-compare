import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useCompare } from '@/context/compare-context';
import type { Car } from '@/data/cars';
import { useTheme } from '@/hooks/use-theme';

// One car in a list: name and details on the left, an add/tick button on the right.
export function CarRow({ car, onAdded }: { car: Car; onAdded?: () => void }) {
  const theme = useTheme();
  const { addCar, removeCar, hasCar, isFull } = useCompare();
  const picked = hasCar(car.id);
  const disabled = !picked && isFull;

  function toggle() {
    if (picked) {
      removeCar(car.id);
    } else {
      addCar(car);
      onAdded?.();
    }
  }

  return (
    <Pressable
      onPress={toggle}
      disabled={disabled}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: theme.card, borderColor: picked ? theme.tint : theme.border },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <View style={styles.text}>
        <ThemedText type="smallBold">
          {car.make} {car.model}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {car.engine} · {car.fuel} · {car.body} · {car.years}
        </ThemedText>
      </View>
      <Icon
        ios={picked ? 'checkmark.circle.fill' : 'plus.circle'}
        material={picked ? 'check_circle' : 'add_circle'}
        size={26}
        color={picked ? theme.tint : theme.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  text: {
    flex: 1,
    gap: Spacing.half,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.4,
  },
});
