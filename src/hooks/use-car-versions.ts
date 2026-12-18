import { useEffect, useState } from 'react';

import type { Car } from '@/data/cars';
import type { VersionOptions } from '@/server/car-official';

const cache = new Map<string, VersionOptions | null>();
const failed = new Set<string>();

// The fuels and engine sizes that exist for one model (our /api/cars/versions route, RDW data).
// options stays null when the lookup fails or the model is unknown, so the picker offers "Any" only.
export function useCarVersions(make: string, model: string): { loading: boolean; options: VersionOptions | null } {
  const key = `${make}|${model}`;
  const [, refresh] = useState(0); // bumped when an answer arrives, so the screen redraws

  useEffect(() => {
    if (cache.has(key) || failed.has(key)) return;
    let alive = true;
    fetch(`/api/cars/versions?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('lookup failed'))))
      .then((j) => cache.set(key, j?.data ?? null))
      .catch(() => failed.add(key))
      .finally(() => alive && refresh((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [key, make, model]);

  return { loading: !cache.has(key) && !failed.has(key), options: cache.get(key) ?? null };
}

// Used when the lookup failed or the model is unknown, so the user can still pick an engine size.
const COMMON_SIZES = [1.0, 1.2, 1.4, 1.5, 1.6, 1.8, 2.0, 2.2, 2.5, 3.0];
const FALLBACK_FUELS = [
  { fuel: 'Petrol', litres: COMMON_SIZES },
  { fuel: 'Diesel', litres: COMMON_SIZES },
  { fuel: 'Hybrid', litres: COMMON_SIZES },
  { fuel: 'Electric', litres: [] as number[] },
];

// The fuels (each with its engine sizes) to offer for a model.
export function fuelsFor(options: VersionOptions | null): { fuel: string; litres: number[] }[] {
  return options ? options.fuels : FALLBACK_FUELS;
}

// Engine sizes (litres) on offer for a car: those of its chosen fuel, or of every fuel while the fuel is "Any".
export function sizesFor(options: VersionOptions | null, fuel: string | undefined): number[] {
  const fuels = fuelsFor(options);
  return [...new Set((fuel ? fuels.filter((f) => f.fuel === fuel) : fuels).flatMap((f) => f.litres))].sort((a, b) => a - b);
}

// Cars that still need a model year or an engine size chosen before we compare them.
// The size is not needed for electric cars. If the lookup failed we offer common sizes. The year is always needed.
export function useMissingEngines(cars: Car[]): { missing: Car[]; loading: boolean } {
  const [, refresh] = useState(0);
  const keys = cars.map((c) => `${c.make}|${c.model}`).join(',');

  useEffect(() => {
    let alive = true;
    for (const car of cars) {
      const key = `${car.make}|${car.model}`;
      if (cache.has(key) || failed.has(key)) continue;
      fetch(`/api/cars/versions?make=${encodeURIComponent(car.make)}&model=${encodeURIComponent(car.model)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('lookup failed'))))
        .then((j) => cache.set(key, j?.data ?? null))
        .catch(() => failed.add(key))
        .finally(() => alive && refresh((n) => n + 1));
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);

  const missing = cars.filter((car) => {
    const key = `${car.make}|${car.model}`;
    if (!cache.has(key) && !failed.has(key)) return true; // still checking
    if (car.year === undefined) return true;
    const sizes = sizesFor(cache.get(key) ?? null, car.pickedVersion ? car.fuel : undefined);
    if (sizes.length === 0) return false;
    return !(car.pickedVersion && car.litres !== undefined && sizes.includes(car.litres));
  });
  const loading = cars.some((c) => !cache.has(`${c.make}|${c.model}`) && !failed.has(`${c.make}|${c.model}`));
  return { missing, loading };
}
