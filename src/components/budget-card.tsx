import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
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
  const money = (n: number) => `${country.currency}${n.toLocaleString('en-IE')}`;

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.chip, { borderColor: active ? theme.tint : theme.border, backgroundColor: active ? theme.tint : 'transparent' }]}>
      <ThemedText type="caption" style={active ? { color: '#fff' } : undefined}>
        {label}
      </ThemedText>
    </Pressable>
  );

  const summary =
    budget.min === null && budget.max === null
      ? 'No budget set: showing every car.'
      : `Showing ${budget.mode} cars ${budget.min !== null ? `from ${money(budget.min)} ` : ''}${budget.max !== null ? `up to ${money(budget.max)}` : ''}.`;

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
      <ThemedText type="caption" themeColor="textSecondary">
        {summary} Prices are our rough estimates for Ireland, not live listings
        {budget.mode === 'new' ? ' (new cars: the "from" price of the cheapest version)' : ' (typical 4 to 10 year old cars)'}. Cars we have no price for are still shown.
      </ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
});
