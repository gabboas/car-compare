import { useEffect, useState } from 'react';

import type { CarResearch } from '@/data/car-research';
import type { Car } from '@/data/cars';
import type { OfficialSpecs } from '@/server/car-official';

export type ResearchEntry = {
  loading: boolean;
  data: CarResearch | null;
  error: string | null;
  code?: string;
  // Free official specs (RDW), filled in by the Compare screen. Undefined while loading, null if none found.
  official?: OfficialSpecs | null;
};

// Asks our server to research each car on the Compare screen (takes 20 to 60 seconds,
// then it is cached on the server for a day). Returns one entry per car id.
export function useCarResearch(cars: Car[], countryCode: string): Record<string, ResearchEntry> {
  const [entries, setEntries] = useState<Record<string, ResearchEntry>>({});
  const key = cars.map((c) => c.id).join(',') + '|' + countryCode;

  useEffect(() => {
    const controller = new AbortController();
    for (const car of cars) {
      const q = new URLSearchParams({ make: car.make, model: car.model, country: countryCode });
      if (car.engine) q.set('engine', car.engine);
      if (car.fuel) q.set('fuel', car.fuel);
      if (car.years) q.set('years', car.years);
      fetch(`/api/cars/research?${q}`, { signal: controller.signal })
        .then(async (res) => {
          const body = await res.json().catch(() => null);
          if (!res.ok) throw Object.assign(new Error(body?.error ?? `the server answered HTTP ${res.status}`), { code: body?.code });
          return body as CarResearch;
        })
        .then((data) => setEntries((e) => ({ ...e, [`${car.id}|${countryCode}`]: { loading: false, data, error: null } })))
        .catch((err) => {
          if (controller.signal.aborted) return;
          setEntries((e) => ({
            ...e,
            [`${car.id}|${countryCode}`]: { loading: false, data: null, error: err instanceof Error ? err.message : 'unknown error', code: (err as { code?: string }).code },
          }));
        });
    }
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // A car with no answer yet is still loading. Entries are keyed by car + country so a country change starts fresh.
  return Object.fromEntries(
    cars.map((c) => [c.id, entries[`${c.id}|${countryCode}`] ?? { loading: true, data: null, error: null }]),
  );
}
