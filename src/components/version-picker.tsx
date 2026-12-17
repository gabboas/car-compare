import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useCompare } from '@/context/compare-context';
import { carName, type Car } from '@/data/cars';
import { useTheme } from '@/hooks/use-theme';

const FUELS: NonNullable<Car['fuel']>[] = ['Petrol', 'Diesel', 'Hybrid', 'Electric'];
const SIZES = [1.0, 1.2, 1.4, 1.5, 1.6, 1.8, 2.0, 2.5, 3.0];

// Optional: tell us the fuel and engine size. Left on "Any", we compare the most common version
// of each car and show power as a range.
export function VersionPicker({ cars }: { cars: Car[] }) {
  const { setVersion } = useCompare();
  const theme = useTheme();

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.chip, { borderColor: active ? theme.tint : theme.border, backgroundColor: active ? theme.tint : 'transparent' }]}>
      <ThemedText type="caption" style={active ? { color: '#fff' } : undefined}>
        {label}
      </ThemedText>
    </Pressable>
  );

  return (
    <Card>
      <ThemedText type="heading">Pick the version (optional)</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        Not sure? Leave it on Any and we compare the most common version. Fuel and engine size mainly change power and fuel use. Reliability, comfort and parts prices barely change.
      </ThemedText>
      {cars.map((car) => (
        <View key={car.id} style={styles.car}>
          <ThemedText type="smallBold">{carName(car)}</ThemedText>
          <View style={styles.chips}>
            {chip('Any fuel', !car.fuel || !car.pickedVersion, () => setVersion(car.id, undefined, car.litres))}
            {FUELS.map((f) => chip(f, !!car.pickedVersion && car.fuel === f, () => setVersion(car.id, f, car.litres)))}
          </View>
          <View style={styles.chips}>
            {chip('Any size', !car.litres || !car.pickedVersion, () => setVersion(car.id, car.pickedVersion ? car.fuel : undefined, undefined))}
            {SIZES.map((l) => chip(`${l.toFixed(1)} L`, !!car.pickedVersion && car.litres === l, () => setVersion(car.id, car.pickedVersion ? car.fuel : undefined, l)))}
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  car: { gap: Spacing.one, paddingTop: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
});
