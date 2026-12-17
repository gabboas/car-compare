import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CarSlots } from '@/components/car-slots';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { carName } from '@/data/cars';
import { useCompare } from '@/context/compare-context';
import { useTheme } from '@/hooks/use-theme';

// The rows of the comparison table. Values come later (roadmap steps 3 to 5).
const ROWS = ['Maintenance estimate', 'Reliability', 'Power', 'Comfort'];

export default function CompareScreen() {
  const theme = useTheme();
  const { cars } = useCompare();

  return (
    <Screen title="Compare" subtitle="Your cars side by side">
      <CarSlots />

      {cars.length < 2 ? (
        <Card style={styles.empty}>
          <ThemedText type="heading">Pick at least 2 cars</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            Add cars with the boxes above or from the Search tab.
          </ThemedText>
          <Button label="Add a car" onPress={() => router.push('/pick-car')} />
        </Card>
      ) : (
        <Card style={styles.table}>
          {/* Header row: one column per car */}
          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.labelCell} />
            {cars.map((car) => (
              <ThemedText key={car.id} type="smallBold" style={styles.cell} numberOfLines={2}>
                {carName(car)}
              </ThemedText>
            ))}
          </View>
          {ROWS.map((label) => (
            <View key={label} style={[styles.row, { borderBottomColor: theme.border }]}>
              <ThemedText type="caption" themeColor="textSecondary" style={styles.labelCell}>
                {label}
              </ThemedText>
              {cars.map((car) => (
                <ThemedText key={car.id} type="small" themeColor="textSecondary" style={styles.cell}>
                  Coming soon
                </ThemedText>
              ))}
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
  },
  center: {
    textAlign: 'center',
  },
  table: {
    padding: 0,
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.two,
  },
  labelCell: {
    width: 96,
  },
  cell: {
    flex: 1,
  },
});
