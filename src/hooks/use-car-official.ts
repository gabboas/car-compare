import { useEffect, useState } from 'react';

import type { Car } from '@/data/cars';
import type { OfficialSpecs } from '@/server/car-official';

// Free official specs (RDW) for each car on the Compare screen. One entry per car id.
export function useCarOfficial(cars: Car[]): Record<string, OfficialSpecs | null | undefined> {
  const [specs, setSpecs] = useState<Record<string, OfficialSpecs | null>>({});
  const key = cars.map((c) => `${c.id}:${c.pickedVersion ? `${c.fuel ?? ''}${c.litres ?? ''}` : ''}`).join(',');

  useEffect(() => {
    const controller = new AbortController();
    for (const car of cars) {
      const q = new URLSearchParams({ make: car.make, model: car.model });
      // Only send the version when the user chose one; otherwise we show the most common version.
      if (car.pickedVersion && car.fuel) q.set('fuel', car.fuel);
      if (car.pickedVersion && car.litres) q.set('litres', String(car.litres));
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
