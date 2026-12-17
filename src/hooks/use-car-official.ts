import { useEffect, useState } from 'react';

import type { Car } from '@/data/cars';
import type { OfficialSpecs } from '@/server/car-official';

// Free official specs (RDW) for each car on the Compare screen. One entry per car id.
export function useCarOfficial(cars: Car[]): Record<string, OfficialSpecs | null | undefined> {
  const [specs, setSpecs] = useState<Record<string, OfficialSpecs | null>>({});
  const key = cars.map((c) => c.id).join(',');

  useEffect(() => {
    const controller = new AbortController();
    for (const car of cars) {
      const q = new URLSearchParams({ make: car.make, model: car.model });
      fetch(`/api/cars/official?${q}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then((body) => setSpecs((s) => ({ ...s, [car.id]: body?.data ?? null })))
        .catch(() => !controller.signal.aborted && setSpecs((s) => ({ ...s, [car.id]: null })));
    }
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return Object.fromEntries(cars.map((c) => [c.id, specs[c.id]]));
}
