import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { YearPicker } from '@/components/year-picker';
import { ThemedText } from '@/components/themed-text';
import { Brand, Pop, Radius, Spacing } from '@/constants/theme';
import { useCompare } from '@/context/compare-context';
import { useBudget, checkBudget } from '@/context/budget-context';
import { carName, type Car } from '@/data/cars';
import { useCountry } from '@/hooks/use-country';
import { useTheme } from '@/hooks/use-theme';

// One car in a list: name and details on the left, an add/tick button on the right.
export function CarRow({ car, onAdded }: { car: Car; onAdded?: () => void }) {
  const theme = useTheme();
  const { cars, addCar, removeCar, setYear, hasCar, isFull } = useCompare();
  const picked = hasCar(car.id);
  // The year belongs to the picked car, so the year chips only appear once the car is picked.
  const year = cars.find((c) => c.id === car.id)?.year;
  const { budget } = useBudget();
  const { country } = useCountry();
  const fit = checkBudget(car.make, car.model, budget, country);
  const disabled = !picked && isFull;
  const details = [car.engine, car.fuel].filter(Boolean).join(' · ');

  function toggle() {
    if (picked) {
      removeCar(car.id);
    } else {
      addCar(car);
      onAdded?.();
    }
  }

  return (
    <View style={styles.wrap}>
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
        <ThemedText type="smallBold">{carName(car)}</ThemedText>
        {details ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {details}
          </ThemedText>
        ) : null}
        <ThemedText type="caption" themeColor="textSecondary">
          {fit.label}
        </ThemedText>
        {car.sources && car.sources.length > 0 ? (
          <ThemedText type="caption" style={{ color: car.sources.length >= 3 ? theme.tint : theme.textSecondary }}>
            {car.sources.length >= 3 ? '✓ ' : ''}
            {car.sources.length === 1 ? 'Found in 1 source' : `Confirmed by ${car.sources.length} sources`}:{' '}
            {car.sources.join(', ')}
          </ThemedText>
        ) : null}
      </View>
      <View style={[styles.addBtn, { backgroundColor: picked ? theme.tint : Brand.accent }]}>
        <Icon
          ios={picked ? 'checkmark' : 'plus'}
          material={picked ? 'check' : 'add'}
          size={22}
          color={picked ? '#fff' : Brand.onAccent}
        />
      </View>
    </Pressable>
    {picked ? (
      <>
        <ThemedText type="caption" themeColor="textSecondary">
          Model year (changes reliability and comfort scores)
        </ThemedText>
        <YearPicker year={year} onPick={(y) => setYear(car.id, y)} />
      </>
    ) : (
      <ThemedText type="caption" themeColor="textSecondary">
        Pick the car first, then choose its model year.
      </ThemedText>
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.half },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Pop },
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
