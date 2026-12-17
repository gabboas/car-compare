import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Pop, Radius, Spacing } from '@/constants/theme';
import { useBudget } from '@/context/budget-context';
import { useCountry } from '@/hooks/use-country';
import { useTheme } from '@/hooks/use-theme';

const MIN_STEPS = [5000, 10000, 15000, 20000, 30000];
const MAX_STEPS = [8000, 10000, 15000, 20000, 30000, 40000, 60000];

// "How much are you willing to spend?" Used by search, the car picker and Top choices.
export function BudgetCard() {
  const { budget, setBudget } = useBudget();
  const { country } = useCountry();
  const theme = useTheme();
  const [open, setOpen] = useState(false); // collapsed to one line by default, so it does not push results down
  const money = (n: number) => `${country.currency}${n.toLocaleString('en-IE')}`;

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.chip, { borderColor: theme.tint, backgroundColor: active ? theme.tint : theme.card }, Pop]}>
      <ThemedText type="small" style={{ color: active ? '#fff' : theme.tint, fontWeight: '600' }}>
        {label}
      </ThemedText>
    </Pressable>
  );

  const summary =
    budget.min === null && budget.max === null
      ? 'Showing every car.'
      : `Showing ${budget.mode} cars ${budget.min !== null ? `from ${money(budget.min)} ` : ''}${budget.max !== null ? `up to ${money(budget.max)}` : ''}.`;

  if (!open) {
    return (
      <Card style={styles.compact}>
        <View style={styles.compactText}>
          <ThemedText type="smallBold">Budget</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {summary}
          </ThemedText>
        </View>
        <Button variant="secondary" label="Edit" onPress={() => setOpen(true)} />
      </Card>
    );
  }

  return (
    <Card>
      <ThemedText type="heading">Your budget</ThemedText>
      <View style={styles.chips}>
        {chip('Used', budget.mode === 'used', () => setBudget({ ...budget, mode: 'used' }))}
        {chip('New', budget.mode === 'new', () => setBudget({ ...budget, mode: 'new' }))}
      </View>
      <ThemedText type="caption" themeColor="textSecondary">
        Spend at most
      </ThemedText>
      <View style={styles.chips}>
        {chip('No limit', budget.max === null, () => setBudget({ ...budget, max: null }))}
        {MAX_STEPS.map((n) => chip(money(n), budget.max === n, () => setBudget({ ...budget, max: n, min: budget.min !== null && budget.min > n ? null : budget.min })))}
      </View>
      {budget.mode === 'used' && (
        <>
          <ThemedText type="caption" themeColor="textSecondary">
            and at least
          </ThemedText>
          <View style={styles.chips}>
            {chip('Any', budget.min === null, () => setBudget({ ...budget, min: null }))}
            {MIN_STEPS.filter((n) => budget.max === null || n < budget.max).map((n) => chip(money(n), budget.min === n, () => setBudget({ ...budget, min: n })))}
          </View>
        </>
      )}
      <Button variant="secondary" label="Done" onPress={() => setOpen(false)} />
      <ThemedText type="caption" themeColor="textSecondary">
        {summary} Rough Irish estimates{budget.mode === 'new' ? ' ("from" price)' : ' (4 to 10 years old)'}. Unpriced cars still show.
      </ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  compact: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  compactText: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1.5, cursor: 'pointer', borderRadius: Radius.pill, paddingHorizontal: Spacing.three, minHeight: 40, justifyContent: 'center' },
});
