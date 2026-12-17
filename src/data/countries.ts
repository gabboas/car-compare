/**
 * Countries the app knows about. Prices in car-details.ts are in euro for
 * Ireland; other countries get a rough conversion and their own local notes.
 */

export type Country = {
  code: string; // ISO code, e.g. "IE"
  name: string;
  currency: string; // symbol shown before the price
  rate: number; // multiply the euro price by this (rough)
  notes: { title: string; text: string }[];
};

export const COUNTRIES: Record<string, Country> = {
  IE: {
    code: 'IE', name: 'Ireland', currency: '€', rate: 1,
    notes: [
      { title: 'NCT test', text: 'Cars older than 4 years need the NCT test every 2 years. Worn brakes and tyres are common reasons to fail.' },
      { title: 'Motor tax', text: 'Annual motor tax depends on CO2 emissions (cars registered from 2008), so engine choice changes the yearly bill.' },
    ],
  },
  GB: {
    code: 'GB', name: 'United Kingdom', currency: '£', rate: 0.85,
    notes: [
      { title: 'MOT test', text: 'Cars over 3 years need an MOT every year. Worn brakes and tyres are common reasons to fail.' },
      { title: 'Road tax (VED)', text: 'Yearly road tax depends on registration date and CO2 emissions.' },
    ],
  },
  DE: { code: 'DE', name: 'Germany', currency: '€', rate: 0.95, notes: [{ title: 'TÜV inspection', text: 'Cars need the TÜV (HU) inspection every 2 years once they are 3 years old.' }] },
  FR: { code: 'FR', name: 'France', currency: '€', rate: 0.95, notes: [{ title: 'Contrôle technique', text: 'Cars over 4 years need the contrôle technique every 2 years.' }] },
  ES: { code: 'ES', name: 'Spain', currency: '€', rate: 0.9, notes: [{ title: 'ITV inspection', text: 'Older cars need the ITV inspection regularly; the interval depends on the car age.' }] },
  NL: { code: 'NL', name: 'Netherlands', currency: '€', rate: 1, notes: [{ title: 'APK inspection', text: 'Older cars need the APK inspection every 1 to 2 years.' }] },
  IT: { code: 'IT', name: 'Italy', currency: '€', rate: 0.95, notes: [{ title: 'Revisione', text: 'Cars need the revisione inspection 4 years after registration, then every 2 years.' }] },
};

export const DEFAULT_COUNTRY = COUNTRIES.IE;

// Used on the web, where reverse geocoding is not available. We use rough
// boxes (south, north, west, east) so the location never leaves the device.
const BOXES: [string, number, number, number, number][] = [
  ['IE', 51.4, 55.4, -10.7, -5.9],
  ['GB', 49.9, 58.7, -8.2, 1.8],
  ['NL', 50.75, 53.6, 3.3, 7.25],
  ['DE', 47.3, 55.1, 5.9, 15.0],
  ['FR', 42.3, 51.1, -4.8, 8.2],
  ['ES', 36.0, 43.8, -9.4, 3.3],
  ['IT', 36.6, 47.1, 6.6, 18.5],
];

export function countryFromCoords(lat: number, lon: number): Country | null {
  const hit = BOXES.find(([, s, n, w, e]) => lat >= s && lat <= n && lon >= w && lon <= e);
  return hit ? COUNTRIES[hit[0]] : null;
}

export function countryFromCode(code: string | null | undefined): Country | null {
  return code ? (COUNTRIES[code.toUpperCase()] ?? null) : null;
}

// Best guess without asking for anything: the region of the device language.
export function countryFromLocale(): Country {
  try {
    const region = new Intl.Locale(Intl.DateTimeFormat().resolvedOptions().locale).region;
    return countryFromCode(region) ?? DEFAULT_COUNTRY;
  } catch {
    return DEFAULT_COUNTRY;
  }
}
