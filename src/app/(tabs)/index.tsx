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

const FEATURES = [
  {
    ios: 'wrench.and.screwdriver',
    material: 'build',
    title: 'Running costs',
    text: 'Prices for brake pads, discs, tyres, battery and clutch or timing belt.',
  },
  {
    ios: 'checkmark.shield',
    material: 'verified_user',
    title: 'Reliability',
    text: 'How often those parts fail, plus owner review signals.',
  },
  {
    ios: 'gauge.with.dots.needle.67percent',
    material: 'speed',
    title: 'Power and comfort',
    text: 'Official power figures and a clear comfort score.',
  },
];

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
      subtitle="See the real cost of owning a used car in Ireland"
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
          Pick 2 or 3 cars to compare side by side.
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
            No popular cars fit this budget. Try a higher limit.
          </ThemedText>
        )}
        {popular.map((car) => (
          <CarRow key={car.id} car={car} />
        ))}
      </View>

      <View style={styles.section}>
        <ThemedText type="heading">What we compare</ThemedText>
        {FEATURES.map((feature) => (
          <Card key={feature.title} style={styles.feature}>
            <View style={[styles.featureIcon, { backgroundColor: theme.backgroundElement }]}>
              <Icon ios={feature.ios} material={feature.material} color={theme.tint} />
            </View>
            <View style={styles.featureText}>
              <ThemedText type="smallBold">{feature.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {feature.text}
              </ThemedText>
            </View>
          </Card>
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
