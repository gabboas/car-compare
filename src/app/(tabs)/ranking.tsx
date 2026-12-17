import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BudgetCard } from '@/components/budget-card';
import { Button } from '@/components/button';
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
    <Screen title="Top choices" subtitle={`The 10 best used cars for ${country.name}`}>
      <Card>
        <ThemedText type="small">
          Ranked for {country.name} ({country.currency}).
          {status === 'guess' && ' Guessed from your phone language.'}
          {status === 'denied' && ' Location was not allowed, so this is a guess.'}
          {status === 'unsupported' && " We don't have data for your country yet, showing Ireland."}
        </ThemedText>
        <Button label={status === 'locating' ? 'Locating…' : 'Use my location'} onPress={locate} disabled={status === 'locating'} />
        <ThemedText type="caption" themeColor="textSecondary">
          Your location stays on your device.
        </ThemedText>
      </Card>

      <BudgetCard />

      {top.length === 0 && (
        <Card>
          <ThemedText type="small">No models fit this budget. Try a higher limit.</ThemedText>
        </Card>
      )}

      {top.map((car, i) => (
        <Card key={car.id}>
          <View style={styles.head}>
            <ThemedText type="heading">
              {i + 1}. {car.make} {car.model}
            </ThemedText>
            <ThemedText type="smallBold">{car.overall.toFixed(1)} / 10</ThemedText>
          </View>
          <ThemedText type="caption" themeColor="textSecondary">
            Reliability {car.reliability} · Comfort {car.comfort} · Power {car.hp} hp · Parts about {country.currency}
            {Math.round(car.partsCost)} for 5
            {car.bestAt.length > 0 ? ` · Best at: ${car.bestAt.join(', ').toLowerCase()}` : ''}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {checkBudget(car.make, car.model, budget, country).label}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {car.details.reliability.opinion}
          </ThemedText>
          <Pressable
            disabled={hasCar(car.id) || isFull}
            onPress={() => {
              addCar({ id: car.id, make: car.make, model: car.model });
              router.push('/compare');
            }}
            accessibilityRole="button">
            <ThemedText type="link">{hasCar(car.id) ? 'Already in Compare' : isFull ? 'Compare is full (3 cars)' : 'Add to Compare ›'}</ThemedText>
          </Pressable>
        </Card>
      ))}

      <Card>
        <ThemedText type="heading">How this ranking works</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Every model in our database ({DATABASE_SIZE} popular models, updated {DATABASE_UPDATED}) that is sold in {country.name} gets the same overall
          score as the best pick on the Compare tab. Reliability, comfort, power and cheap parts count equally, each scaled to 10 (power against
          the strongest car in the list, parts cost against the cheapest). Reliability and comfort are our own scores from general public
          reputation, parts prices are rough, and power is the typical figure for the model. It is a guide, not a verdict: your needs may differ,
          your budget filters the list, and it only covers the models we have added so far.
        </ThemedText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
});
