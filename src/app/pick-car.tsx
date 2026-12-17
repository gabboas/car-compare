import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { CarRow } from '@/components/car-row';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { MAX_CARS, useCompare } from '@/context/compare-context';
import { searchCars } from '@/data/cars';
import { useTheme } from '@/hooks/use-theme';

// The car picker. It slides up over the tabs (a "modal").
// Type to filter the list; tap a car to add or remove it.
export default function PickCarScreen() {
  const theme = useTheme();
  const { cars } = useCompare();
  const [query, setQuery] = useState('');
  const results = searchCars(query);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.inner}>
        <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Icon ios="magnifyingglass" material="search" color={theme.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search make or model, e.g. Golf"
            placeholderTextColor={theme.textSecondary}
            autoFocus
            autoCorrect={false}
            style={[styles.input, { color: theme.text }]}
          />
        </View>

        <ThemedText type="caption" themeColor="textSecondary">
          {cars.length} of {MAX_CARS} picked
        </ThemedText>

        <FlatList
          data={results}
          keyExtractor={(car) => car.id}
          renderItem={({ item }) => <CarRow car={item} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary" style={styles.noResults}>
              No cars match “{query}” yet. We are starting with a short list of popular models.
            </ThemedText>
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
    outlineWidth: 0, // hides the browser's focus box; the rounded box already shows focus
    fontSize: 16,
    paddingVertical: Spacing.three - Spacing.one,
  },
  list: {
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  noResults: {
    textAlign: 'center',
    paddingVertical: Spacing.four,
  },
});
