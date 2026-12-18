/**
 * The rules for "which cars still need a model year and an engine size before we compare".
 * Pure functions with no React or server imports, so they can be tested on their own (npm test).
 */

import type { Car } from './cars';

export type VersionOptions = {
  fuels: { fuel: string; litres: number[]; years?: Record<string, [number, number]> }[];
};

// Used when the lookup failed or the model is unknown, so the user can still pick an engine size.
const COMMON_SIZES = [1.0, 1.2, 1.4, 1.5, 1.6, 1.8, 2.0, 2.2, 2.5, 3.0];
type FuelOption = VersionOptions['fuels'][number];
const FALLBACK_FUELS: FuelOption[] = [
  { fuel: 'Petrol', litres: COMMON_SIZES },
  { fuel: 'Diesel', litres: COMMON_SIZES },
  { fuel: 'Hybrid', litres: COMMON_SIZES },
  { fuel: 'Electric', litres: [] },
];

// The fuels (each with its engine sizes) to offer for a model.
export function fuelsFor(options: VersionOptions | null): FuelOption[] {
  return options ? options.fuels : FALLBACK_FUELS;
}

// Engine sizes that exist for a car: those of its chosen fuel (or every fuel on "Any"), and, when a model year
// is picked, only those seen within a year of it. If nothing matches the year we fall back to the year-free list.
export function sizesFor(options: VersionOptions | null, fuel: string | undefined, year?: number): number[] {
  const fuels = fuelsFor(options);
  const chosen = fuel ? fuels.filter((f) => f.fuel === fuel) : fuels;
  const all = [...new Set(chosen.flatMap((f) => f.litres))].sort((a, b) => a - b);
  if (!year || !options) return all;
  const byYear = all.filter((l) =>
    chosen.some((f) => {
      const span = f.years?.[String(l)];
      return f.litres.includes(l) && (!span || (year >= span[0] - 1 && year <= span[1] + 1));
    }),
  );
  return byYear.length > 0 ? byYear : all;
}

// Every size we show as a chip: the real ones plus common ones that do not exist for this model (shown greyed out).
export function allSizesToShow(options: VersionOptions | null, fuel: string | undefined): number[] {
  const real = sizesFor(options, fuel);
  if (!options || real.length === 0) return real;
  return [...new Set([...real, ...COMMON_SIZES])].sort((a, b) => a - b);
}

/**
 * Does this car still need a choice? `options` is the lookup answer: undefined = still checking,
 * null = lookup failed or model unknown (we then offer common sizes), otherwise the real options.
 * The year is always needed. The size is needed unless the chosen fuel has none (electric).
 */
export function needsChoice(car: Car, options: VersionOptions | null | undefined): boolean {
  if (options === undefined) return true; // still checking
  if (car.year === undefined) return true;
  const sizes = sizesFor(options, car.pickedVersion ? car.fuel : undefined, car.year);
  if (sizes.length === 0) return false;
  return !(car.pickedVersion && car.litres !== undefined && sizes.includes(car.litres));
}
