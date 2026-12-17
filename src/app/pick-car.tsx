import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, TextInput, View } from 'react-native';

import { BudgetCard } from '@/components/budget-card';
import { Button } from '@/components/button';
import { CarRow } from '@/components/car-row';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { checkBudget, useBudget } from '@/context/budget-context';
import { MAX_CARS, useCompare } from '@/context/compare-context';
import { useCountry } from '@/hooks/use-country';
import { CARS, searchCars, type Car } from '@/data/cars';
import { useCarSearch } from '@/hooks/use-car-search';
import { useTheme } from '@/hooks/use-theme';

// The car picker. It slides up over the tabs (a "modal").
// Type any car name: we ask several online sources and show what they agree on.
export default function PickCarScreen() {
  const theme = useTheme();
  const { cars, addCar, hasCar, isFull } = useCompare();
  const [query, setQuery] = useState('');
  const typed = query.trim();
  const search = useCarSearch(query);

  // What to show:
  // - nothing typed yet: our starter list
  // - online search worked: its results
  // - online search failed: our starter list, filtered by what was typed
  const online = search.data !== null;
  const { budget } = useBudget();
  const { country } = useCountry();
  const all: Car[] = typed.length < 2 ? CARS : online ? search.data!.results : searchCars(typed);
  // Only cars inside the budget (cars we have no price for are kept).
  const results = all.filter((c) => checkBudget(c.make, c.model, budget, country).fits !== 'no');
  const hidden = all.length - results.length;
  const waiting = typed.length >= 2 && search.loading;
  const showCustom = typed.length >= 2 && !waiting && all.length === 0;
  const customCar: Car = {
    id: `typed-${typed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    make: '',
    model: typed,
  };

  const failedSources = search.data?.sources.filter((s) => s.status === 'failed') ?? [];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.inner}>
        <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Icon ios="magnifyingglass" material="search" color={theme.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Type a car, e.g. Audi A3"
            placeholderTextColor={theme.textSecondary}
            autoFocus
            autoCorrect={false}
            style={[styles.input, { color: theme.text }]}
          />
          {waiting ? <ActivityIndicator color={theme.tint} /> : null}
        </View>

        <ThemedText type="caption" themeColor="textSecondary">
          {cars.length} of {MAX_CARS} picked
          {typed.length < 2 ? ' · starter list, type to search online' : ''}
        </ThemedText>

        <FlatList
          data={results}
          keyExtractor={(car) => car.id}
          renderItem={({ item }) => <CarRow car={item} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.list}>
              <BudgetCard />
              {hidden > 0 && (
                <ThemedText type="caption" themeColor="textSecondary">
                  {hidden} car(s) hidden because they are outside your budget.
                </ThemedText>
              )}
            {typed.length >= 2 && search.error ? (
              <View style={[styles.warning, { borderColor: theme.border, backgroundColor: theme.card }]}>
                <ThemedText type="smallBold">Online search isn&apos;t working</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Problem: {search.error}. Showing the starter list only. Make sure the dev server is
                  running (`npx expo start`, restarted after updating) and, on a phone, that the phone
                  and computer are on the same Wi-Fi.
                </ThemedText>
              </View>
            ) : null}
            </View>
          }
          ListEmptyComponent={
            waiting ? (
              <ThemedText themeColor="textSecondary" style={styles.noResults}>
                Checking online sources…
              </ThemedText>
            ) : undefined
          }
          ListFooterComponent={
            <View style={styles.footer}>
              {showCustom ? (
                <View style={styles.custom}>
                  <ThemedText themeColor="textSecondary" style={styles.noResults}>
                    {search.error
                      ? `The starter list doesn't have “${typed}” and online search isn't working right now.`
                      : `None of our sources know “${typed}”.`}{' '}
                    You can still add it as typed, but we can&apos;t confirm it exists.
                  </ThemedText>
                  <Button
                    label={`Add “${typed}” as typed`}
                    variant="primary"
                    disabled={hasCar(customCar.id) || isFull}
                    onPress={() => addCar(customCar)}
                  />
                </View>
              ) : null}
              {online ? (
                <ThemedText type="caption" themeColor="textSecondary">
                  Sources checked:{' '}
                  {search.data!.sources
                    .map((s) => `${s.name} ${s.status === 'ok' ? '✓' : '✗ unavailable'}`)
                    .join(' · ')}
                  . Fetched {new Date(search.data!.fetchedAt).toLocaleTimeString('en-IE')}.
                  {failedSources.length > 0
                    ? ' Results may be incomplete while a source is down.'
                    : ''}
                </ThemedText>
              ) : null}
            </View>
          }
        />

        <Button label="Done" variant="primary" onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    fontSize: 16,
    outlineWidth: 0, // hides the browser's focus box; the rounded box already shows focus
    paddingVertical: Spacing.three - Spacing.one,
  },
  list: {
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  noResults: {
    textAlign: 'center',
    paddingVertical: Spacing.three,
  },
  custom: {
    gap: Spacing.one,
  },
  warning: {
    gap: Spacing.half,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  footer: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
});
