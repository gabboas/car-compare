import { useEffect, useState } from 'react';

import type { Car, ReviewsResponse } from '@/data/cars';

type Entry = { loading: boolean; data: ReviewsResponse | null; error: string | null };

// Asks our server for review sources for each car on the Compare screen.
// Returns one entry per car id.
export function useCarReviews(cars: Car[]): Record<string, Entry> {
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const key = cars.map((c) => c.id).join(',');

  useEffect(() => {
    const controller = new AbortController();
    for (const car of cars) {
      const url = `/api/cars/reviews?make=${encodeURIComponent(car.make)}&model=${encodeURIComponent(car.model)}`;
      fetch(url, { signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error(`the server answered HTTP ${res.status}`);
          return res.json() as Promise<ReviewsResponse>;
        })
        .then((data) => setEntries((e) => ({ ...e, [car.id]: { loading: false, data, error: null } })))
        .catch((err) => {
          if (controller.signal.aborted) return;
          setEntries((e) => ({
            ...e,
            [car.id]: { loading: false, data: null, error: err instanceof Error ? err.message : 'unknown error' },
          }));
        });
    }
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return entries;
}
