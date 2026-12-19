import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { YearPicker } from '@/components/year-picker';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useCompare } from '@/context/compare-context';
import { carName, type Car } from '@/data/cars';
import { allSizesToShow, fuelsFor, sizesFor, useCarVersions } from '@/hooks/use-car-versions';
import { useTheme } from '@/hooks/use-theme';

const ALL_FUELS = ['Petrol', 'Diesel', 'Hybrid', 'Electric'];

// Engine size is required (fuel and year are optional). It changes power, fuel use and parts.
export function VersionPicker({ cars, title = 'Pick year and engine size' }: { cars: Car[]; title?: string }) {
  return (
    <Card>
      <ThemedText type="heading">{title}</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        Pick the model year and the engine size you have in mind. The year changes the reliability and comfort scores (older cars score lower, see the row details). Fuel is optional.
      </ThemedText>
      {cars.map((car) => (
        <CarVersion key={car.id} car={car} />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  car: { gap: Spacing.one, paddingTop: Spacing.two },
  checking: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
});

// Fuel and size chips for one car: only the versions that exist for that model.
export function CarVersion({ car }: { car: Car }) {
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

  // A fuel or size this model never came with (for the chosen fuel and year): red, struck through, not tappable.
  const unavailable = (label: string) => (
    <View key={label} style={[styles.chip, { borderColor: theme.border, opacity: 0.55 }]} accessibilityState={{ disabled: true }}>
      <ThemedText type="caption" style={{ color: '#E5484D', textDecorationLine: 'line-through' }}>
        {label}
      </ThemedText>
    </View>
  );

  const fuelPicked = car.pickedVersion ? car.fuel : undefined;
  const fuels = loading ? [] : fuelsFor(options);
  // Sizes: those of the chosen fuel, or of every fuel while on "Any fuel". Electric cars have none.
  // Sizes: real ones for this fuel and year are normal chips; common sizes that do not exist for this model are greyed out.
  const available = loading ? [] : sizesFor(options, fuelPicked, car.year);
  const sizes = loading ? [] : allSizesToShow(options, fuelPicked);

  return (
    <View style={styles.car}>
      <ThemedText type="smallBold">{carName(car)}</ThemedText>
      <ThemedText type="caption" style={car.year ? { opacity: 0.7 } : { color: theme.tint, fontWeight: '600' }}>
        {car.year ? 'Model year' : 'Choose the model year:'}
      </ThemedText>
      <YearPicker year={car.year} onPick={(y) => setYear(car.id, y)} />
      {loading && (
        <View style={styles.checking}>
          <ActivityIndicator color={theme.tint} />
          <ThemedText type="caption" style={{ color: theme.tint, fontWeight: '600', flex: 1 }}>
            Checking which engine sizes exist for this model (can take up to 20 seconds). Then pick one to compare.
          </ThemedText>
        </View>
      )}
      {!loading && !options && (
        <ThemedText type="caption" themeColor="textSecondary">
          Could not check the exact versions for this model, so these are common choices. Pick the closest one.
        </ThemedText>
      )}
      {!loading && options && sizes.length > available.length && (
        <ThemedText type="caption" themeColor="textSecondary">
          Red fuels and sizes were not sold for this model{car.year ? ` around ${car.year}` : ''} (RDW registry data, Netherlands, so close to the Irish range but not Ireland-only).
        </ThemedText>
      )}
      {fuels.length > 0 && (
        <View style={styles.chips}>
          {chip('Any fuel', !fuelPicked, () => setVersion(car.id, undefined, car.litres))}
          {/* All four fuels are always listed: the ones this model never came with are red and struck through. */}
          {ALL_FUELS.map((fuel) => {
            const found = fuels.find((f) => f.fuel === fuel);
            if (!found) return unavailable(fuel);
            return chip(fuel, fuelPicked === fuel, () => {
              // Drop the chosen size if this fuel does not come in it.
              const keep = car.litres !== undefined && found.litres.includes(car.litres) ? car.litres : undefined;
              setVersion(car.id, fuel as NonNullable<Car['fuel']>, keep);
            });
          })}
        </View>
      )}
      {sizes.length > 0 && (
        <View style={styles.chips}>
          {!(car.pickedVersion && car.litres && available.includes(car.litres)) && (
            <ThemedText type="caption" style={{ color: theme.tint, fontWeight: '600' }}>
              Choose the engine size:
            </ThemedText>
          )}
          {sizes.map((l) =>
            available.includes(l)
              ? chip(`${l.toFixed(1)} L`, !!car.pickedVersion && car.litres === l, () => setVersion(car.id, fuelPicked, l))
              : unavailable(`${l.toFixed(1)} L`),
          )}
        </View>
      )}
    </View>
  );
}
