import { StyleSheet, View } from 'react-native';

import { detailsFor, type ResearchMap } from '@/components/row-details';
import { ThemedText } from '@/components/themed-text';
import { Brand, Radius, Spacing } from '@/constants/theme';
import { carName, type Car } from '@/data/cars';
import type { Country } from '@/data/countries';
import { midParts, rankCars } from '@/data/winner';

// Spotlight on the best pick of the comparison, with the reason and the runners-up.
export function WinnerCard({ cars, country, research }: { cars: Car[]; country: Country; research: ResearchMap }) {
  // Wait until every car has finished researching so the winner doesn't change under the user.
  if (cars.some((c) => research[c.id]?.loading)) return null;

  const inputs = cars.map((car) => {
    const d = detailsFor(car.id, research);
    return {
      id: car.id,
      name: carName(car),
      hp: d.hp,
      reliability: d.reliability.score,
      comfort: d.comfort.score,
      partsCost: midParts(d.parts, d.live, country),
      generic: d.generic,
    };
  });
  const known = inputs.filter((i) => !i.generic);
  // A winner needs real data for at least 2 cars, otherwise it would be a guess.
  if (known.length < 2) return null;

  const ranked = rankCars(known);
  const [winner, ...others] = ranked;
  const skipped = inputs.length - known.length;

  return (
    <View style={styles.card} accessibilityRole="summary">
      <ThemedText type="caption" style={styles.kicker}>
        ★ BEST PICK
      </ThemedText>
      <ThemedText type="heading" style={styles.name}>
        {winner.name}
      </ThemedText>
      <ThemedText type="small" style={styles.light}>
        Overall {winner.overall.toFixed(1)} / 10
        {winner.bestAt.length > 0 ? ` · ${winner.bestAt.join(', ')}` : ''}
      </ThemedText>
      {others.map((o) => (
        <ThemedText key={o.id} type="caption" style={styles.light}>
          {o.name}: {o.overall.toFixed(1)} / 10
        </ThemedText>
      ))}
      <ThemedText type="caption" style={styles.dim}>
        How it is worked out: reliability, comfort, power and cheap parts count equally, each scaled to 10. Your own needs
        may differ, so read the details below.
        {skipped > 0 ? ` ${skipped} car(s) left out: no data yet.` : ''}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.primary,
    borderRadius: Radius.medium,
    borderWidth: 2,
    borderColor: Brand.accent,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  kicker: { color: Brand.accent, fontWeight: '700', letterSpacing: 1 },
  name: { color: Brand.onPrimary },
  light: { color: Brand.onPrimary },
  dim: { color: '#BFD8D3', marginTop: Spacing.one },
});
