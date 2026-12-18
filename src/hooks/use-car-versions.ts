import { useEffect, useState } from 'react';

import type { Car } from '@/data/cars';
import { allSizesToShow as _a, fuelsFor as _f, needsChoice, sizesFor as _s } from '@/data/engine-gate';
import type { VersionOptions } from '@/server/car-official';

// Re-exported so screens keep importing from this hook file.
export const allSizesToShow = _a;
export const fuelsFor = _f;
export const sizesFor = _s;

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
  const job = fetch(`/api/cars/versions?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`, { signal: AbortSignal.timeout(45000) })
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
    return needsChoice(car, known(key) ? (cache.get(key) ?? null) : undefined);
  });
  const loading = cars.some((c) => !known(keyOf(c.make, c.model)));
  return { missing, loading };
}
