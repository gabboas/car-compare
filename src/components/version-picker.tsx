import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { YearPicker } from '@/components/year-picker';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useCompare } from '@/context/compare-context';
import { carName, type Car } from '@/data/cars';
import { useCarVersions } from '@/hooks/use-car-versions';
import { useTheme } from '@/hooks/use-theme';

// Optional: tell us the fuel and engine size. Left on "Any", we compare the most common version
// of each car and show power as a range.
export function VersionPicker({ cars }: { cars: Car[] }) {
  return (
    <Card>
      <ThemedText type="heading">Pick the year and version (optional)</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        Not sure? Leave it on Any. The model year changes the reliability and comfort scores (older cars score lower, see the row details). Fuel and engine size mainly change power and fuel use.
      </ThemedText>
      {cars.map((car) => (
        <CarVersion key={car.id} car={car} />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  car: { gap: Spacing.one, paddingTop: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
});

// Fuel and size chips for one car: only the versions that exist for that model.
function CarVersion({ car }: { car: Car }) {
  const { setVersion, setYear } = useCompare();
  const theme = useTheme();
  const { loading, options } = useCarVersions(car.make, car.model);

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

  const fuelPicked = car.pickedVersion ? car.fuel : undefined;
  const fuels = options?.fuels ?? [];
  // Sizes: those of the chosen fuel, or of every fuel while on "Any fuel". Electric cars have none.
  const sizes = [...new Set((fuelPicked ? fuels.filter((f) => f.fuel === fuelPicked) : fuels).flatMap((f) => f.litres))].sort((a, b) => a - b);

  return (
    <View style={styles.car}>
      <ThemedText type="smallBold">{carName(car)}</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        Model year
      </ThemedText>
      <YearPicker year={car.year} onPick={(y) => setYear(car.id, y)} />
      {loading && (
        <ThemedText type="caption" themeColor="textSecondary">
          Checking versions…
        </ThemedText>
      )}
      {!loading && !options && (
        <ThemedText type="caption" themeColor="textSecondary">
          Versions unavailable, comparing the most common one.
        </ThemedText>
      )}
      {fuels.length > 0 && (
        <View style={styles.chips}>
          {chip('Any fuel', !fuelPicked, () => setVersion(car.id, undefined, car.litres))}
          {fuels.map(({ fuel, litres }) =>
            chip(fuel, fuelPicked === fuel, () => {
              // Drop the chosen size if this fuel does not come in it.
              const keep = car.litres !== undefined && litres.includes(car.litres) ? car.litres : undefined;
              setVersion(car.id, fuel as NonNullable<Car['fuel']>, keep);
            }),
          )}
        </View>
      )}
      {sizes.length > 0 && (
        <View style={styles.chips}>
          {chip('Any size', !car.litres || !car.pickedVersion, () => setVersion(car.id, fuelPicked, undefined))}
          {sizes.map((l) => chip(`${l.toFixed(1)} L`, !!car.pickedVersion && car.litres === l, () => setVersion(car.id, fuelPicked, l)))}
        </View>
      )}
    </View>
  );
}
