/**
 * The user's budget for buying a car. Values are in the chosen country's currency;
 * null means "no limit". `mode` says whether to look at used or new prices.
 * Search results, the car picker and Top choices all respect it.
 */

import { createContext, useContext, useState, type PropsWithChildren } from 'react';

import { priceInfo } from '@/data/car-database';
import type { Country } from '@/data/countries';

export type Budget = { mode: 'used' | 'new'; min: number | null; max: number | null };

type BudgetState = {
  budget: Budget;
  setBudget: (b: Budget) => void;
};

const BudgetContext = createContext<BudgetState | null>(null);

export function BudgetProvider({ children }: PropsWithChildren) {
  const [budget, setBudget] = useState<Budget>({ mode: 'used', min: null, max: null });
  return <BudgetContext.Provider value={{ budget, setBudget }}>{children}</BudgetContext.Provider>;
}

export function useBudget() {
  const value = useContext(BudgetContext);
  if (!value) throw new Error('useBudget must be used inside <BudgetProvider>');
  return value;
}

export type Fit = { fits: 'yes' | 'no' | 'unknown'; label: string };

/**
 * Does this car fit the budget? Used: its typical used price range overlaps the budget.
 * New: its "from" price is at most the maximum (higher trims cost more, so there is no minimum check).
 */
export function checkBudget(make: string, model: string, budget: Budget, country: Country): Fit {
  const info = priceInfo(make, model);
  if (!info) return { fits: 'unknown', label: 'Price not in our database yet' };
  const sym = country.currency;
  const f = (n: number) => `${sym}${(Math.round((n * country.rate) / 100) * 100).toLocaleString('en-IE')}`;
  if (budget.mode === 'used') {
    const lo = info.usedLow * country.rate;
    const hi = info.usedHigh * country.rate;
    const ok = (budget.max === null || lo <= budget.max) && (budget.min === null || hi >= budget.min);
    return { fits: ok ? 'yes' : 'no', label: `Used about ${f(info.usedLow)} to ${f(info.usedHigh)} (rough)` };
  }
  const from = info.newFrom * country.rate;
  const ok = budget.max === null || from <= budget.max;
  return { fits: ok ? 'yes' : 'no', label: `New from about ${f(info.newFrom)} (rough)` };
}
