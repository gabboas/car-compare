import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ExternalLink } from '@/components/external-link';
import { CarSlots } from '@/components/car-slots';
import { WinnerCard } from '@/components/winner-card';
import { Screen } from '@/components/screen';
import { VersionPicker } from '@/components/version-picker';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { RowDetails, GoodToKnow, detailsFor, powerText, price, type OfficialMap, type RowKey } from '@/components/row-details';
import { carName, type Car } from '@/data/cars';
import type { Country } from '@/data/countries';
import { useCompare } from '@/context/compare-context';
import { useCountry } from '@/hooks/use-country';
import { useCarReviews } from '@/hooks/use-car-reviews';
import { useMissingEngines } from '@/hooks/use-car-versions';
import { useCarOfficial } from '@/hooks/use-car-official';
import { useTheme } from '@/hooks/use-theme';

// The rows of the comparison table. Tap a row to see the details behind it.
const ROWS: { key: RowKey; label: string }[] = [
  { key: 'maintenance', label: 'Maintenance estimate' },
  { key: 'reliability', label: 'Reliability' },
  { key: 'power', label: 'Power' },
  { key: 'comfort', label: 'Comfort' },
];

// The short value shown in a table cell.
function cellValue(key: RowKey, car: Car, country: Country, official: OfficialMap) {
  const d = detailsFor(car, official);
  if (key === 'maintenance') {
    const low = d.parts.reduce((t, [, r]) => t + r[0], 0);
    const high = d.parts.reduce((t, [, r]) => t + r[1], 0);
    return price([low, high], country).replace(' to ', '–');
  }
  if (key === 'power') return d.official && d.official.hpRange[1] - d.official.hpRange[0] >= 10 && d.hp === d.official.hp ? `${d.official.hpRange[0]}–${d.official.hpRange[1]} hp` : powerText(d);
  return `${d[key].score} / 10`;
}

export default function CompareScreen() {
  const theme = useTheme();
  const { cars } = useCompare();
  const [open, setOpen] = useState<RowKey>('maintenance');
  const { country, status, locate } = useCountry();
  const { missing, loading: checkingEngines } = useMissingEngines(cars);
  // The comparison only shows once every car has a year and an engine size.
  const ready = cars.length >= 2 && missing.length === 0;
  const reviews = useCarReviews(ready ? cars : []);
  const official = useCarOfficial(ready ? cars : []);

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
      ) : !ready ? (
        <>
          <Card>
            <ThemedText type="heading">Pick year and engine size first</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {checkingEngines
                ? 'Checking which versions exist for each model… You will need to pick a year and an engine size for every car to compare.'
                : `Still needed for: ${missing.map(carName).join(', ')}. Pick a year and an engine size for each. The comparison appears once every car has both.`}
            </ThemedText>
          </Card>
          <VersionPicker cars={missing} title="Pick year and engine size" />
        </>
      ) : (
        <Card style={styles.table}>
          {/* Header row: one column per car */}
          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.labelCell} />
            {cars.map((car) => (
              <ThemedText key={car.id} type="smallBold" style={styles.cell} numberOfLines={2}>
                {carName(car)}{car.year ? ` ${car.year}` : ''}
              </ThemedText>
            ))}
          </View>
          {ROWS.map(({ key, label }) => (
            <Pressable
              key={key}
              onPress={() => setOpen(key)}
              accessibilityRole="button"
              accessibilityLabel={`Show details for ${label}`}
              style={[
                styles.row,
                { borderBottomColor: theme.border },
                open === key && { backgroundColor: theme.background },
              ]}>
              <ThemedText type="caption" themeColor="textSecondary" style={styles.labelCell}>
                {label} ›
              </ThemedText>
              {cars.map((car) => (
                <ThemedText key={car.id} type="small" style={[styles.cell, styles.value]}>
                  {cellValue(key, car, country, official)}
                </ThemedText>
              ))}
            </Pressable>
          ))}
        </Card>
      )}

      {ready && (
        <Card>
          <ThemedText type="small">
            Prices for {country.name} ({country.currency}).
            {status === 'guess' && ' Guessed from your language setting.'}
            {status === 'denied' && ' Location was not allowed, so this is a guess.'}
            {status === 'unsupported' && " We don't have data for your country yet, showing Ireland-based estimates."}
          </ThemedText>
          <Button
            label={status === 'locating' ? 'Locating…' : 'Use my location'}
            onPress={locate}
            variant="secondary"
            disabled={status === 'locating'}
          />
          <ThemedText type="caption" themeColor="textSecondary">
            Tap a row above for the parts, prices and reasons behind it. Your location stays on your device.
          </ThemedText>
        </Card>
      )}

      {ready && <WinnerCard cars={cars} country={country} official={official} />}
      {ready && <VersionPicker cars={cars} />}
      {ready && <RowDetails row={open} cars={cars} country={country} official={official} />}
      {ready && <GoodToKnow cars={cars} country={country} official={official} />}

      {ready &&
        cars.map((car) => {
          const r = reviews[car.id];
          return (
            <Card key={car.id}>
              <ThemedText type="heading">{carName(car)}: reviews online</ThemedText>
              {(!r || r.loading) && <ActivityIndicator />}
              {r?.error && (
                <ThemedText type="small" themeColor="textSecondary">
                  Could not check online: {r.error}
                </ThemedText>
              )}
              {r?.data?.summary && (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={5}>
                  {r.data.summary.text} ({r.data.summary.source})
                </ThemedText>
              )}
              {r?.data?.summaryError && (
                <ThemedText type="caption" themeColor="textSecondary">
                  Summary unavailable: {r.data.summaryError}
                </ThemedText>
              )}
              {r?.data?.sources.map((src) => (
                <View key={src.id} style={styles.source}>
                  <ExternalLink href={src.url as never}>
                    <ThemedText type="link">{src.name}</ThemedText>
                  </ExternalLink>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {src.region} · {src.kind}. {src.why}
                  </ThemedText>
                </View>
              ))}
              {r?.data && (
                <ThemedText type="caption" themeColor="textSecondary">
                  Links open a search on that site. Checked {new Date(r.data.fetchedAt).toLocaleString('en-IE')}.
                </ThemedText>
              )}
            </Card>
          );
        })}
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
  value: {
    fontWeight: '600',
  },
  source: {
    gap: 2,
  },
});
