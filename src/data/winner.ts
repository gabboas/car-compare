import type { Country } from '@/data/countries';

/**
 * Picks the best car of the comparison.
 *
 * Method (shown to the user): four things count equally, each scaled 0 to 10.
 *   - Reliability: the score out of 10.
 *   - Comfort: the score out of 10.
 *   - Power: hp compared with the most powerful car (most = 10).
 *   - Running cost: the 5-part parts total compared with the cheapest car (cheapest = 10).
 * The overall score is the average of the four.
 */

export type WinnerInput = {
  id: string;
  name: string;
  hp: number | null;
  reliability: number;
  comfort: number;
  partsCost: number; // total of the 5 parts, mid-point, in one currency
  generic: boolean; // true when we have no data about this exact car
};

export type Ranked = WinnerInput & { overall: number; bestAt: string[] };

export function rankCars(cars: WinnerInput[]): Ranked[] {
  const maxHp = Math.max(...cars.map((c) => c.hp ?? 0), 1);
  const costs = cars.map((c) => c.partsCost).filter((c) => c > 0);
  const minCost = costs.length ? Math.min(...costs) : 1;

  const scored = cars.map((c) => {
    const power = c.hp ? (c.hp / maxHp) * 10 : 5;
    const cost = c.partsCost > 0 ? (minCost / c.partsCost) * 10 : 5;
    return { ...c, overall: (c.reliability + c.comfort + power + cost) / 4, power, cost };
  });

  const best = (key: 'reliability' | 'comfort' | 'power' | 'cost') => {
    const top = Math.max(...scored.map((s) => s[key]));
    return scored.filter((s) => s[key] === top).map((s) => s.id);
  };
  const wins: [string, string[]][] = [
    ['Most reliable', best('reliability')],
    ['Most comfortable', best('comfort')],
    ['Most powerful', best('power')],
    ['Cheapest parts', best('cost')],
  ];

  return scored
    .map((s) => ({
      id: s.id, name: s.name, hp: s.hp, reliability: s.reliability, comfort: s.comfort,
      partsCost: s.partsCost, generic: s.generic, overall: s.overall,
      bestAt: wins.filter(([, ids]) => ids.includes(s.id) && ids.length < scored.length).map(([label]) => label),
    }))
    .sort((a, b) => b.overall - a.overall);
}

export function midParts(parts: [string, [number, number]][], live: boolean, country: Country) {
  const total = parts.reduce((t, [, r]) => t + (r[0] + r[1]) / 2, 0);
  return live ? total : total * country.rate;
}
