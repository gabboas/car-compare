import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { BudgetCard } from '@/components/budget-card';
import { Button } from '@/components/button';
import { CarRow } from '@/components/car-row';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Pop, Radius, Spacing } from '@/constants/theme';
import { checkBudget, useBudget } from '@/context/budget-context';
import { MAX_CARS, useCompare } from '@/context/compare-context';
import { useCountry } from '@/hooks/use-country';
import { suggestModels } from '@/data/car-database';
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
  // Word prediction: model names that start with what was typed. Tap one to fill the box.
  const suggestions = useMemo(() => suggestModels(typed), [typed]);

  // What to show:
  // - nothing typed yet: our starter list
  // - online search worked: its results
  // - otherwise (still loading, or failed): our own list filtered by what was typed, shown instantly
  const local = useMemo(() => (typed.length >= 2 ? searchCars(typed) : []), [typed]);
  const online = search.data !== null;
  const { budget } = useBudget();
  const { country } = useCountry();
  const all: Car[] = typed.length < 2 ? CARS : online ? search.data!.results : local;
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

        {suggestions.length > 0 && (
          <View style={styles.suggestions}>
            {suggestions.map((name) => (
              <Pressable
                key={name}
                onPress={() => setQuery(name)}
                accessibilityRole="button"
                style={[styles.suggestion, { borderColor: theme.tint, backgroundColor: theme.card }, Pop]}>
                <ThemedText type="caption" style={{ color: theme.tint, fontWeight: '600' }}>{name}</ThemedText>
              </Pressable>
            ))}
          </View>
        )}

        <ThemedText type="caption" themeColor="textSecondary">
          {cars.length} of {MAX_CARS} picked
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
                  {hidden} hidden by budget.
                </ThemedText>
              )}
            {typed.length >= 2 && search.error ? (
              <View style={[styles.warning, { borderColor: theme.border, backgroundColor: theme.card }]}>
                <ThemedText type="smallBold">Online search is down</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {search.error}. Showing the starter list. Check the dev server is running and the phone is on the same Wi-Fi.
                </ThemedText>
              </View>
            ) : null}
            </View>
          }
          ListEmptyComponent={
            waiting ? (
              <ThemedText themeColor="textSecondary" style={styles.noResults}>
                Searching…
              </ThemedText>
            ) : undefined
          }
          ListFooterComponent={
            <View style={styles.footer}>
              {showCustom ? (
                <View style={styles.custom}>
                  <ThemedText themeColor="textSecondary" style={styles.noResults}>
                    {search.error ? `“${typed}” isn't in the starter list.` : `No source knows “${typed}”.`} You can add it as typed (unconfirmed).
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
                  Sources: {search.data!.sources.map((s) => `${s.name} ${s.status === 'ok' ? '✓' : '✗'}`).join(' · ')} ·{' '}
                  {new Date(search.data!.fetchedAt).toLocaleTimeString('en-IE')}
                  {failedSources.length > 0 ? ' · may be incomplete' : ''}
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
    outlineWidth: 0,
    outlineStyle: 'none' as never, // web only; hides the browser's focus box; the rounded box already shows focus
    paddingVertical: Spacing.three - Spacing.one,
  },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  suggestion: { borderWidth: 1.5, cursor: 'pointer', borderRadius: Radius.pill, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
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
