import { useEffect, useState } from 'react';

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
