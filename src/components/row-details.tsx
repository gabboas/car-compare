import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { CAR_DETAILS, estimateDetails, type Range } from '@/data/car-details';
import type { ResearchEntry } from '@/hooks/use-car-research';
import { ResearchPulse } from '@/components/research-pulse';
import { ExternalLink } from '@/components/external-link';
import { carName, type Car } from '@/data/cars';
import type { Country } from '@/data/countries';

export type RowKey = 'maintenance' | 'reliability' | 'power' | 'comfort';
export type ResearchMap = Record<string, ResearchEntry>;

// Details for one car: live research if we have it, otherwise our hand-written estimate.
// `live` tells the screen which one it is so it can label the numbers honestly.
export function detailsFor(car: Car, research: ResearchMap) {
  const r = research[car.id]?.data;
  const est = CAR_DETAILS[car.id];
  if (r) {
    const parts: [string, Range][] = r.parts.map((p) => [p.label, [p.low, p.high]]);
    return {
      live: true as const,
      generic: false as const,
      symbol: r.currency === 'GBP' ? '£' : '€',
      hp: r.hp ?? est?.hp ?? null,
      kw: r.kw ?? est?.kw ?? null,
      parts: parts.length ? parts : (est?.parts ?? []),
      reliability: { score: r.reliability.score, opinion: r.reliability.opinion, recalls: r.reliability.recalls },
      comfort: { score: r.comfort.score, opinion: r.comfort.opinion },
      research: r,
    };
  }
  return {
    live: false as const,
    generic: !est,
    symbol: null,
    ...(est ?? estimateDetails(car.make, car.body, car.fuel)),
    reliability: { ...(est ?? estimateDetails(car.make, car.body, car.fuel)).reliability, recalls: [] as string[] },
    research: null,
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
        {info.how} Cars marked Live research were researched on the web just now; the rest are our rough estimates for {country.name}.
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
                      ? 'Rough estimate'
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
              <ThemedText type="small">
                {d.hp ?? '?'} hp ({d.kw ?? '?'} kW)
              </ThemedText>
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
        (research[car.id]?.data?.notes ?? CAR_DETAILS[car.id]?.notes ?? []).map((n) => (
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
        return (
          <Card key={car.id}>
            <ThemedText type="heading">{carName(car)}: live research</ThemedText>
            {entry?.loading && <ResearchPulse carName={carName(car)} />}
            {entry?.code === 'no_key' && (
              <ThemedText type="small" themeColor="textSecondary">
                Live research is switched off: the server has no ANTHROPIC_API_KEY. Add it to the .env file and restart
                (see the README). Until then you see our estimates, or an estimate from the brand and car type for cars we have no data on.
              </ThemedText>
            )}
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
