import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BudgetCard } from '@/components/budget-card';
import { Button } from '@/components/button';
import { CarPhoto } from '@/components/car-photo';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { checkBudget, useBudget } from '@/context/budget-context';
import { useCompare } from '@/context/compare-context';
import { DATABASE_SIZE, DATABASE_UPDATED, topChoices } from '@/data/car-database';
import { useCountry } from '@/hooks/use-country';

// The 10 best models for the user's country, ranked with the same score as the Compare tab's best pick.
export default function RankingScreen() {
  const { country, status, locate } = useCountry();
  const { addCar, hasCar, isFull } = useCompare();
  const { budget } = useBudget();
  // Models with no price in our database are kept; ones clearly outside the budget are left out.
  const top = topChoices(country, 10, (make, model) => checkBudget(make, model, budget, country).fits !== 'no');

  return (
    <Screen title="Top choices" subtitle={`Top 10 for ${country.name}`}>
      <Card>
        <ThemedText type="small">
          {country.name} ({country.currency})
          {status === 'guess' && ' · guessed from your language setting'}
          {status === 'denied' && ' · location denied, guessed'}
          {status === 'unsupported' && ' · no data for your country, showing Ireland'}
        </ThemedText>
        <Button label={status === 'locating' ? 'Locating…' : 'Use my location'} onPress={locate} disabled={status === 'locating'} variant="secondary" />
      </Card>

      <BudgetCard />

      {top.length === 0 && (
        <Card>
          <ThemedText type="small">No models fit. Raise the budget.</ThemedText>
        </Card>
      )}

      {top.map((car, i) => (
        <Card key={car.id}>
          <View style={styles.head}>
            <View style={styles.info}>
              <ThemedText type="heading">
                {i + 1}. {car.make} {car.model}
              </ThemedText>
              {car.ideal && <ThemedText type="smallBold">Best buy: {car.ideal[0]}–{car.ideal[1]}</ThemedText>}
              <ThemedText type="smallBold">{car.overall.toFixed(1)} / 10</ThemedText>
            </View>
          </View>
          <CarPhoto make={car.make} model={car.model} shape={car.size} />
          <ThemedText type="caption" themeColor="textSecondary">
            Reliability {car.reliability} · Comfort {car.comfort} · {car.hp} hp · Parts {country.currency}
            {Math.round(car.partsCost)}
            {car.bestAt.length > 0 ? ` · Best: ${car.bestAt.join(', ').toLowerCase()}` : ''}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {checkBudget(car.make, car.model, budget, country).label}
          </ThemedText>
          <Button
            variant="secondary"
            label={hasCar(car.id) ? '✓ In Compare' : isFull ? 'Compare full (3)' : '+ Add to Compare'}
            disabled={hasCar(car.id) || isFull}
            onPress={() => {
              addCar({ id: car.id, make: car.make, model: car.model });
              router.push('/compare');
            }}
          />
        </Card>
      ))}

      <Card>
        <ThemedText type="heading">How it works</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {DATABASE_SIZE} models sold in {country.name}, updated {DATABASE_UPDATED}. Reliability, comfort, power and cheap parts count equally (each out of 10).
          Best buy = our rough pick of years after the big price drop and before age problems. All our own estimates: a guide, not a verdict.
        </ThemedText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  info: { flex: 1, gap: Spacing.half },
});
