import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BudgetCard } from '@/components/budget-card';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CarRow } from '@/components/car-row';
import { CarSlots } from '@/components/car-slots';
import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { checkBudget, useBudget } from '@/context/budget-context';
import { useCompare } from '@/context/compare-context';
import { useCountry } from '@/hooks/use-country';
import { CARS, POPULAR_IDS } from '@/data/cars';
import { useTheme } from '@/hooks/use-theme';

// The first screen: a search box in the header, the 3 comparison slots,
// popular cars to add with one tap, and what the app compares.
export default function SearchScreen() {
  const theme = useTheme();
  const { cars } = useCompare();
  const { budget } = useBudget();
  const { country } = useCountry();
  const popular = CARS.filter(
    (car) => POPULAR_IDS.includes(car.id) && checkBudget(car.make, car.model, budget, country).fits !== 'no',
  );

  return (
    <Screen
      title="Car vs Banger"
      subtitle="Real cost of owning a used car"
      header={
        // Looks like a search box, but opens the car picker when tapped.
        <Pressable
          onPress={() => router.push('/pick-car')}
          style={({ pressed }) => [
            styles.searchBox,
            { backgroundColor: theme.card },
            pressed && styles.pressed,
          ]}>
          <Icon ios="magnifyingglass" material="search" color={theme.textSecondary} />
          <ThemedText themeColor="textSecondary">Search make or model</ThemedText>
        </Pressable>
      }>
      <BudgetCard />

      <Card>
        <ThemedText type="heading">Your comparison</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Pick 2 or 3 cars.
        </ThemedText>
        <CarSlots />
        <Button
          label={cars.length < 2 ? `Add ${2 - cars.length} more to compare` : 'Compare now'}
          disabled={cars.length < 2}
          onPress={() => router.navigate('/compare')}
        />
      </Card>

      <View style={styles.section}>
        <ThemedText type="heading">Popular in Ireland</ThemedText>
        {popular.length === 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            None fit. Raise the budget.
          </ThemedText>
        )}
        {popular.map((car) => (
          <CarRow key={car.id} car={car} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - Spacing.one,
    borderRadius: Radius.pill,
  },
  pressed: {
    opacity: 0.85,
  },
  section: {
    gap: Spacing.two,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
  },
});
