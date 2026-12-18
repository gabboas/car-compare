import { useEffect, useState } from 'react';

import type { Car } from '@/data/cars';
import type { VersionOptions } from '@/server/car-official';

const cache = new Map<string, VersionOptions | null>();
const failed = new Set<string>();
const inflight = new Map<string, Promise<void>>();
const listeners = new Set<() => void>(); // screens waiting for an answer

const keyOf = (make: string, model: string) => `${make}|${model}`;
const known = (key: string) => cache.has(key) || failed.has(key);

// Ask the server (our /api/cars/versions route, RDW data) once per model, even if several screens ask at the same time.
// Call it early (e.g. the moment a car is picked) so the answer is usually ready when the chips appear.
export function loadVersions(make: string, model: string): void {
  const key = keyOf(make, model);
  if (known(key) || inflight.has(key)) return;
  const job = fetch(`/api/cars/versions?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`, { signal: AbortSignal.timeout(30000) })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('lookup failed'))))
    .then((j) => void cache.set(key, j?.data ?? null))
    .catch(() => void failed.add(key))
    .finally(() => {
      inflight.delete(key);
      listeners.forEach((l) => l());
    });
  inflight.set(key, job);
}

// Redraw the screen whenever any version lookup finishes.
function useVersionUpdates() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const l = () => refresh((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
}

// The fuels and engine sizes that exist for one model. options stays null when the lookup fails or the model is unknown.
export function useCarVersions(make: string, model: string): { loading: boolean; options: VersionOptions | null } {
  const key = keyOf(make, model);
  useVersionUpdates();
  useEffect(() => loadVersions(make, model), [make, model]);
  return { loading: !known(key), options: cache.get(key) ?? null };
}

// Used when the lookup failed or the model is unknown, so the user can still pick an engine size.
const COMMON_SIZES = [1.0, 1.2, 1.4, 1.5, 1.6, 1.8, 2.0, 2.2, 2.5, 3.0];
type FuelOption = { fuel: string; litres: number[]; years?: Record<string, [number, number]> };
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

// Cars that still need a model year or an engine size chosen before we compare them.
// The size is not needed for electric cars. If the lookup failed we offer common sizes. The year is always needed.
export function useMissingEngines(cars: Car[]): { missing: Car[]; loading: boolean } {
  useVersionUpdates();
  const keys = cars.map((c) => keyOf(c.make, c.model)).join(',');
  useEffect(() => {
    for (const car of cars) loadVersions(car.make, car.model);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);

  const missing = cars.filter((car) => {
    const key = keyOf(car.make, car.model);
    if (!known(key)) return true; // still checking
    if (car.year === undefined) return true;
    const sizes = sizesFor(cache.get(key) ?? null, car.pickedVersion ? car.fuel : undefined, car.year);
    if (sizes.length === 0) return false;
    return !(car.pickedVersion && car.litres !== undefined && sizes.includes(car.litres));
  });
  const loading = cars.some((c) => !known(keyOf(c.make, c.model)));
  return { missing, loading };
}
