import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { CAR_DETAILS, estimateDetails, type Range } from '@/data/car-details';
import { databaseDetails, DATABASE_UPDATED, idealYears } from '@/data/car-database';
import type { OfficialSpecs } from '@/server/car-official';
import { carName, type Car } from '@/data/cars';
import type { Country } from '@/data/countries';
import { adjust, yearEffect } from '@/data/year-effect';

export type RowKey = 'maintenance' | 'reliability' | 'power' | 'comfort';
// Free official specs (RDW) per car id: undefined while loading, null when none were found.
export type OfficialMap = Record<string, OfficialSpecs | null | undefined>;

// Where a car's numbers come from:
//   dataset  = our curated database of popular models (own words, rough prices)
//   estimate = brand-based estimate for cars not in the database
// Official power, fuel use and CO2 from the Dutch registry (RDW) is added when it was found.
export type DataSource = 'dataset' | 'estimate';

export function detailsFor(car: Car, officialMap: OfficialMap) {
  const official = officialMap[car.id] ?? null;
  const starter = car.pickedVersion ? undefined : CAR_DETAILS[car.id]; // engine-specific data only fits the original version
  const curated = starter ?? databaseDetails(car.make, car.model);
  const base = curated ?? estimateDetails(car.make, car.body, car.fuel);
  // Official power beats a guess, and beats a model-wide typical figure; engine-specific starter data stays.
  const useOfficial = !!official && !starter;
  const fx = yearEffect(car.year, idealYears(car.make, car.model));
  return {
    yearNote: fx.text,
    source: (curated ? 'dataset' : 'estimate') as DataSource,
    generic: !curated,
    ...base,
    hp: useOfficial ? official.hp : base.hp,
    kw: useOfficial ? official.kw : base.kw,
    reliability: { ...base.reliability, score: adjust(base.reliability.score, fx.reliability), recalls: [] as string[] },
    comfort: { ...base.comfort, score: adjust(base.comfort.score, fx.comfort) },
    official,
  };
}
// Prices are in euro for Ireland and get converted to the chosen country's currency.
export function price(range: Range, country: Country) {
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
    how: 'Our own score out of 10, based on the general reputation of the car and its known weak points, lowered for older model years (-0.25 a year past 6 years old, at most -3). Not calculated from live data.',
  },
  power: {
    title: 'Power',
    how: 'Approximate manufacturer power for the typical engine in our list. More power is not always better: it usually also means higher fuel use and insurance.',
  },
  comfort: {
    title: 'Comfort',
    how: 'Our own score out of 10 from public opinion on ride, noise, seats and space, lowered a little for older model years (-0.1 a year past 8 years old, at most -1.5). Not a measured number.',
  },
};

// Shows the details behind one row of the comparison table, for every car.
export function RowDetails({ row, cars, country, official }: { row: RowKey; cars: Car[]; country: Country; official: OfficialMap }) {
  const info = EXPLAIN[row];
  return (
    <Card>
      <ThemedText type="heading">{info.title}</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        {info.how} We use our curated database or a brand-based estimate (each car says which), with official power from the Dutch registry (RDW) when available. Prices are rough, for {country.name}.
      </ThemedText>
      {cars.map((car) => {
        const d = detailsFor(car, official);
        return (
          <View key={car.id} style={styles.car}>
            <ThemedText type="smallBold">{carName(car)}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {d?.generic
                    ? 'Estimated from the brand and car type, not this exact car'
                    : d
                      ? `Curated database (${DATABASE_UPDATED}), rough estimate`
                      : ''}
            </ThemedText>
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
              <>
                <ThemedText type="small">
                  {powerText(d)}
                </ThemedText>
                {d.official && (
                  <ThemedText type="caption" themeColor="textSecondary">
                    Official figures for the {d.official.fuel} version{car.litres ? ` (${car.litres} L)` : ''} most common in Europe: {d.official.kwRange[0]} to {d.official.kwRange[1]} kW (typical {d.official.kw})
                    {d.official.litresPer100km ? `, ${d.official.litresPer100km} L/100 km` : ''}
                    {d.official.co2 ? `, ${d.official.co2} g/km CO2` : ''}. Source: {d.official.source} ({d.official.sampleSize} cars,
                    fetched {new Date(d.official.fetchedAt).toLocaleDateString('en-IE')}).
                  </ThemedText>
                )}
              </>
            ) : (
              <>
                <ThemedText type="small">Score: {d[row].score} / 10</ThemedText>
                {d.yearNote ? (
                  <ThemedText type="caption" themeColor="textSecondary">
                    {d.yearNote}
                  </ThemedText>
                ) : null}
                <ThemedText type="small" themeColor="textSecondary">
                  {d[row].opinion}
                </ThemedText>
                {row === 'reliability' && d.reliability.recalls.length > 0 && (
                  <ThemedText type="small" themeColor="textSecondary">
                    Recalls and faults: {d.reliability.recalls.join(' · ')}
                  </ThemedText>
                )}
              </>
            )}
          </View>
        );
      })}
    </Card>
  );
}

// "110 to 150 hp (typical 130)" when official data shows the versions differ, else one number.
export function powerText(d: { hp: number | null; official: { hp: number; hpRange: [number, number] } | null }) {
  if (d.official && d.official.hpRange[1] - d.official.hpRange[0] >= 10 && d.hp === d.official.hp) {
    return `${d.official.hpRange[0]} to ${d.official.hpRange[1]} hp (typical ${d.hp})`;
  }
  return d.hp === null ? '? hp' : `${d.hp} hp`;
}

function sum(parts: [string, Range][], i: 0 | 1) {
  return parts.reduce((total, [, r]) => total + r[i], 0);
}

// Other things worth knowing, so the user understands the results.
export function GoodToKnow({ cars, country, official }: { cars: Car[]; country: Country; official: OfficialMap }) {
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
        ((CAR_DETAILS[car.id] && !car.pickedVersion ? CAR_DETAILS[car.id] : databaseDetails(car.make, car.model))?.notes ?? []).map((n) => (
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
