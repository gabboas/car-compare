import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { CAR_DETAILS, type Range } from '@/data/car-details';
import { carName, type Car } from '@/data/cars';
import type { Country } from '@/data/countries';

export type RowKey = 'maintenance' | 'reliability' | 'power' | 'comfort';

function price(range: Range, country: Country) {
  if (range[1] === 0) return 'not needed';
  const f = (n: number) => `${country.currency}${Math.round(n * country.rate)}`;
  return `${f(range[0])} to ${f(range[1])}`;
}

const EXPLAIN: Record<RowKey, { title: string; how: string }> = {
  maintenance: {
    title: 'Maintenance: the 5 parts',
    how: 'Rough price ranges for 5 common parts, parts only (no labour). The total adds the low ends together and the high ends together.',
  },
  reliability: {
    title: 'Reliability',
    how: 'Our own score out of 10, based on the general reputation of the car and its known weak points. It is not yet calculated from live data.',
  },
  power: {
    title: 'Power',
    how: 'Approximate manufacturer power for the typical engine in our list. More power is not always better: it usually also means higher fuel use and insurance.',
  },
  comfort: {
    title: 'Comfort',
    how: 'Our own score out of 10 from public opinion on ride, noise, seats and space. It is not a measured number.',
  },
};

// Shows the details behind one row of the comparison table, for every car.
export function RowDetails({ row, cars, country }: { row: RowKey; cars: Car[]; country: Country }) {
  const info = EXPLAIN[row];
  return (
    <Card>
      <ThemedText type="heading">{info.title}</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        {info.how} Estimates for {country.name}, not live prices.
      </ThemedText>
      {cars.map((car) => {
        const d = CAR_DETAILS[car.id];
        return (
          <View key={car.id} style={styles.car}>
            <ThemedText type="smallBold">{carName(car)}</ThemedText>
            {!d ? (
              <ThemedText type="small" themeColor="textSecondary">
                No detailed data for this car yet. Use the review links below.
              </ThemedText>
            ) : row === 'maintenance' ? (
              <>
                {d.parts.map(([label, range]) => (
                  <ThemedText key={label} type="small">
                    {label}: {price(range, country)}
                  </ThemedText>
                ))}
                <ThemedText type="smallBold">
                  Total: {price([sum(d.parts, 0), sum(d.parts, 1)], country)}
                </ThemedText>
              </>
            ) : row === 'power' ? (
              <ThemedText type="small">
                {d.hp} hp ({d.kw} kW)
              </ThemedText>
            ) : (
              <>
                <ThemedText type="small">Score: {d[row].score} / 10</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {d[row].opinion}
                </ThemedText>
              </>
            )}
          </View>
        );
      })}
    </Card>
  );
}

function sum(parts: [string, Range][], i: 0 | 1) {
  return parts.reduce((total, [, r]) => total + r[i], 0);
}

// Other things worth knowing, so the user understands the results.
export function GoodToKnow({ cars, country }: { cars: Car[]; country: Country }) {
  return (
    <Card>
      <ThemedText type="heading">Good to know</ThemedText>
      {country.notes.map((n) => (
        <View key={n.title}>
          <ThemedText type="smallBold">{n.title} ({country.name})</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">{n.text}</ThemedText>
        </View>
      ))}
      {cars.flatMap((car) =>
        (CAR_DETAILS[car.id]?.notes ?? []).map((n) => (
          <View key={car.id + n.title}>
            <ThemedText type="smallBold">{n.title} ({carName(car)})</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">{n.text}</ThemedText>
          </View>
        )),
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  car: { gap: Spacing.one, paddingTop: Spacing.two },
});
