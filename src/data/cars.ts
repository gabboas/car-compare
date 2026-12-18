/**
 * A small, hand-picked list of popular used cars in Ireland.
 * This is the MVP "database". Later the details (prices, power, scores)
 * will come from API routes; for now we only need enough to pick a car.
 */

export type Car = {
  id: string; // unique key, e.g. "vw-golf-16-tdi"
  make: string;
  model: string;
  // The details below are optional: cars found by online search only
  // give us make and model. Engine, fuel and years come later (roadmap step 4).
  engine?: string;
  fuel?: 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric';
  litres?: number; // engine size in litres, set when the user picks a version
  // True once the user chose a fuel / engine size themselves; then engine-specific starter data no longer applies.
  pickedVersion?: boolean;
  year?: number; // model year the user picked (optional); changes the scores, see year-effect.ts
  years?: string; // model years we plan to cover
  body?: 'Hatchback' | 'Saloon' | 'Estate' | 'SUV';
  // Which online sources agree this car exists (set by the search API).
  sources?: string[];
};

// What the /api/cars/search route sends back.
export type SourceReport = {
  id: string;
  name: string;
  status: 'ok' | 'failed';
  count: number;
};

export type SearchResponse = {
  query: string;
  fetchedAt: string; // ISO date-time
  results: Car[];
  sources: SourceReport[];
};

export const CARS: Car[] = [
  { id: 'vw-golf-16-tdi', make: 'Volkswagen', model: 'Golf', engine: '1.6 TDI', fuel: 'Diesel', years: '2013–2019', body: 'Hatchback' },
  { id: 'toyota-corolla-18-hybrid', make: 'Toyota', model: 'Corolla', engine: '1.8 Hybrid', fuel: 'Hybrid', years: '2019–2024', body: 'Hatchback' },
  { id: 'skoda-octavia-20-tdi', make: 'Skoda', model: 'Octavia', engine: '2.0 TDI', fuel: 'Diesel', years: '2013–2020', body: 'Estate' },
  { id: 'ford-focus-10-ecoboost', make: 'Ford', model: 'Focus', engine: '1.0 EcoBoost', fuel: 'Petrol', years: '2014–2022', body: 'Hatchback' },
  { id: 'hyundai-tucson-16', make: 'Hyundai', model: 'Tucson', engine: '1.6 GDi', fuel: 'Petrol', years: '2016–2020', body: 'SUV' },
  { id: 'nissan-qashqai-15-dci', make: 'Nissan', model: 'Qashqai', engine: '1.5 dCi', fuel: 'Diesel', years: '2014–2021', body: 'SUV' },
  { id: 'toyota-yaris-15-hybrid', make: 'Toyota', model: 'Yaris', engine: '1.5 Hybrid', fuel: 'Hybrid', years: '2014–2020', body: 'Hatchback' },
  { id: 'kia-sportage-16-crdi', make: 'Kia', model: 'Sportage', engine: '1.6 CRDi', fuel: 'Diesel', years: '2018–2021', body: 'SUV' },
  { id: 'bmw-3-series-320d', make: 'BMW', model: '3 Series', engine: '320d', fuel: 'Diesel', years: '2012–2019', body: 'Saloon' },
  { id: 'audi-a4-20-tdi', make: 'Audi', model: 'A4', engine: '2.0 TDI', fuel: 'Diesel', years: '2015–2022', body: 'Saloon' },
  { id: 'vw-passat-20-tdi', make: 'Volkswagen', model: 'Passat', engine: '2.0 TDI', fuel: 'Diesel', years: '2015–2022', body: 'Estate' },
  { id: 'skoda-fabia-10', make: 'Skoda', model: 'Fabia', engine: '1.0 MPI', fuel: 'Petrol', years: '2015–2021', body: 'Hatchback' },
];

// Cars shown in the "Popular in Ireland" row on the home screen.
export const POPULAR_IDS = [
  'vw-golf-16-tdi',
  'toyota-corolla-18-hybrid',
  'skoda-octavia-20-tdi',
  'hyundai-tucson-16',
];

// "Toyota Yaris Cross 1.5 L": the engine size is added once the user has chosen it.
export function carName(car: Car) {
  const size = car.litres ? ` ${car.litres.toFixed(1)} L` : '';
  return `${car.make} ${car.model}${size}`.trim();
}

// Simple search: every word typed must appear somewhere in the car's details.
export function searchCars(query: string): Car[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return CARS;
  return CARS.filter((car) => {
    const text = `${car.make} ${car.model} ${car.engine ?? ''} ${car.fuel ?? ''} ${car.body ?? ''}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

// What the /api/cars/reviews route sends back (links to reputable reviews).
export type ReviewSource = {
  id: string;
  name: string;
  region: 'Ireland' | 'Europe' | 'UK' | 'Global';
  kind: 'Safety' | 'Expert review' | 'Owner reliability' | 'Running costs';
  why: string; // why we trust this source
  url: string;
};

export type ReviewsResponse = {
  make: string;
  model: string;
  fetchedAt: string;
  summary: { text: string; source: string; url: string } | null;
  summaryError: string | null;
  sources: ReviewSource[];
};
