/**
 * How the model year of a car changes its scores. Our own simple, visible rule (not live data):
 *   - Reliability: a car loses 0.25 points for every year older than 6, down to at most -3.
 *     Older cars have more worn parts and fewer years of manufacturer warranty left.
 *   - Comfort: a car loses 0.1 points for every year older than 8, down to at most -1.5
 *     (worn seats, suspension and trim, and older cabin tech).
 * "Any year" changes nothing. Years can be picked from MIN_YEAR up to this year.
 */

export const THIS_YEAR = 2026;
export const MIN_YEAR = 2005;

// Years offered in the picker, newest first.
export const YEARS: number[] = Array.from({ length: THIS_YEAR - MIN_YEAR + 1 }, (_, i) => THIS_YEAR - i);

export type YearEffect = { reliability: number; comfort: number; text: string };

export function yearEffect(year: number | undefined, ideal?: [number, number]): YearEffect {
  if (!year) return { reliability: 0, comfort: 0, text: '' };
  const age = Math.max(0, THIS_YEAR - year);
  const reliability = -Math.min(3, Math.max(0, age - 6) * 0.25);
  const comfort = -Math.min(1.5, Math.max(0, age - 8) * 0.1);
  const parts = [`${year} is ${age} year${age === 1 ? '' : 's'} old.`];
  if (reliability < 0 || comfort < 0) {
    parts.push(`Age takes ${(-reliability).toFixed(2)} off reliability and ${(-comfort).toFixed(1)} off comfort (our rule: -0.25 a year past 6 years, -0.1 a year past 8).`);
  } else {
    parts.push('No age penalty yet (it starts after 6 years for reliability, 8 for comfort).');
  }
  if (ideal) {
    parts.push(
      year >= ideal[0] && year <= ideal[1]
        ? `${year} is inside our best-buy years for this model (${ideal[0]}–${ideal[1]}).`
        : year < ideal[0]
          ? `Older than our best-buy years for this model (${ideal[0]}–${ideal[1]}).`
          : `Newer than our best-buy years (${ideal[0]}–${ideal[1]}), so you pay more for the first years of price drop.`,
    );
  }
  return { reliability, comfort, text: parts.join(' ') };
}

// Score after the year effect, kept between 1 and 10 and rounded to one decimal.
export function adjust(score: number, delta: number): number {
  return Math.round(Math.min(10, Math.max(1, score + delta)) * 10) / 10;
}
