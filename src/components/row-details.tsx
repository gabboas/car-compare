import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { CAR_DETAILS, estimateDetails, type Range } from '@/data/car-details';
import { databaseDetails, DATABASE_UPDATED } from '@/data/car-database';
import type { ResearchEntry } from '@/hooks/use-car-research';
import { ResearchPulse } from '@/components/research-pulse';
import { ExternalLink } from '@/components/external-link';
import { carName, type Car } from '@/data/cars';
import type { Country } from '@/data/countries';

export type RowKey = 'maintenance' | 'reliability' | 'power' | 'comfort';
export type ResearchMap = Record<string, ResearchEntry>;

// Where a car's numbers come from, best first:
//   live    = AI web research just now (needs the server key)
//   dataset = our curated database of popular models (own words, rough prices)
//   estimate = official specs where we have them, plus a brand-based estimate for the rest
export type DataSource = 'live' | 'dataset' | 'estimate';

export function detailsFor(car: Car, research: ResearchMap) {
  const entry = research[car.id];
  const r = entry?.data;
  const official = entry?.official ?? null;
  // The starter list has engine-specific numbers; other models use the curated database.
  const starter = car.pickedVersion ? undefined : CAR_DETAILS[car.id]; // engine-specific data only fits the original version
  const curated = starter ?? databaseDetails(car.make, car.model);
  if (r) {
    const parts: [string, Range][] = r.parts.map((p) => [p.label, [p.low, p.high]]);
    return {
      live: true as const,
      source: 'live' as DataSource,
      generic: false as const,
      symbol: r.currency === 'GBP' ? '£' : '€',
      hp: r.hp ?? official?.hp ?? curated?.hp ?? null,
      kw: r.kw ?? official?.kw ?? curated?.kw ?? null,
      parts: parts.length ? parts : (curated?.parts ?? []),
      reliability: { score: r.reliability.score, opinion: r.reliability.opinion, recalls: r.reliability.recalls },
      comfort: { score: r.comfort.score, opinion: r.comfort.opinion },
      research: r,
      official,
    };
  }
  const base = curated ?? estimateDetails(car.make, car.body, car.fuel);
  // Official power beats a guess, and beats a model-wide typical figure; engine-specific starter data stays.
  const useOfficial = !!official && !starter;
  return {
    live: false as const,
    source: (curated ? 'dataset' : 'estimate') as DataSource,
    generic: !curated,
    symbol: null,
    ...base,
    hp: useOfficial ? official.hp : base.hp,
    kw: useOfficial ? official.kw : base.kw,
    reliability: { ...base.reliability, recalls: [] as string[] },
    research: null,
    official,
  };
}
// Live prices are already in the country's currency; estimates are euro and get converted.
export function price(range: Range, country: Country, live = false, symbol: string | null = null) {
  if (range[1] === 0) return 'not needed';
  const f = (n: number) => (live ? `${symbol}${Math.round(n)}` : `${country.currency}${Math.round(n * country.rate)}`);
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
export function RowDetails({ row, cars, country, research }: { row: RowKey; cars: Car[]; country: Country; research: ResearchMap }) {
  const info = EXPLAIN[row];
  return (
    <Card>
      <ThemedText type="heading">{info.title}</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        {info.how} Live research was done on the web just now. Otherwise we use our curated database or a brand-based estimate (each car says which), with official power from the Dutch registry (RDW) when available. Prices are rough, for {country.name}.
      </ThemedText>
      {cars.map((car) => {
        const d = detailsFor(car, research);
        const loading = research[car.id]?.loading;
        return (
          <View key={car.id} style={styles.car}>
            <ThemedText type="smallBold">{carName(car)}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {d?.live
                ? `Live research, ${new Date(d.research.fetchedAt).toLocaleDateString()}`
                : loading
                  ? 'Researching online…'
                  : d?.generic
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
                    {label}: {price(range, country, d.live, d.symbol)}
                  </ThemedText>
                ))}
                <ThemedText type="smallBold">
                  Total: {price([sum(d.parts, 0), sum(d.parts, 1)], country, d.live, d.symbol)}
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
                    fetched {new Date(d.official.fetchedAt).toLocaleDateString()}).
                  </ThemedText>
                )}
              </>
            ) : (
              <>
                <ThemedText type="small">Score: {d[row].score} / 10</ThemedText>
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
export function GoodToKnow({ cars, country, research }: { cars: Car[]; country: Country; research: ResearchMap }) {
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
        (research[car.id]?.data?.notes ?? (CAR_DETAILS[car.id] && !car.pickedVersion ? CAR_DETAILS[car.id] : databaseDetails(car.make, car.model))?.notes ?? []).map((n) => (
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

// The AI's overview and the pages it used, for each researched car.
export function ResearchSources({ cars, research }: { cars: Car[]; research: ResearchMap }) {
  return (
    <>
      {cars.map((car) => {
        const entry = research[car.id];
        const r = entry?.data;
        // Live research is an optional extra (needs a paid key). Show nothing unless it worked.
        if (!r) return null;
        return (
          <Card key={car.id}>
            <ThemedText type="heading">{carName(car)}: live research</ThemedText>
            {entry?.loading && <ResearchPulse carName={carName(car)} />}
            {entry?.code === 'no_key' && <ResearchPulse carName={carName(car)} waitingForKey />}
            {entry?.error && entry.code !== 'no_key' && (
              <ThemedText type="small" themeColor="textSecondary">
                Live research unavailable ({entry.error}). Showing our estimates.
              </ThemedText>
            )}
            {r && (
              <>
                <ThemedText type="small">{r.summary}</ThemedText>
                {r.sources.map((src) => (
                  <View key={src.url}>
                    <ExternalLink href={src.url as never}>
                      <ThemedText type="link">{src.title}</ThemedText>
                    </ExternalLink>
                    {!!src.usedFor && (
                      <ThemedText type="caption" themeColor="textSecondary">
                        {src.usedFor}
                      </ThemedText>
                    )}
                  </View>
                ))}
                <ThemedText type="caption" themeColor="textSecondary">
                  Researched by AI ({r.model_used}) from the pages above on {new Date(r.fetchedAt).toLocaleString()}. It can
                  make mistakes, so check the sources before you buy.
                </ThemedText>
              </>
            )}
          </Card>
        );
      })}
    </>
  );
}
