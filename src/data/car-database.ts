/**
 * Curated car database: one entry per popular model in Ireland and Europe.
 *
 * IMPORTANT: this is our own compiled summary (Dec 2026) of general public
 * reputation (breakdown and inspection statistics such as ADAC and TÜV, owner
 * reports, reviewer opinions), written in our own words. It is NOT live data and
 * the parts prices are rough parts-only ranges in euro for Ireland. The screen
 * labels it that way. Scores are 1 to 10.
 *
 * To add cars: add a line to MODELS below (batch 1 = 40 models). Nothing else needed.
 */

import type { CarDetails, Range } from '@/data/car-details';
import type { Country } from '@/data/countries';
import { IDEAL_YEARS } from '@/data/ideal-years';
import { midParts, rankCars, type Ranked } from '@/data/winner';

type Tier = 'budget' | 'mid' | 'premium';
type Size = 'small' | 'family' | 'suv';

type Model = {
  make: string;
  model: string;
  match?: string[]; // other spellings of the model name (lowercase)
  tier: Tier;
  size: Size;
  noClutch?: boolean; // hybrid / electric / automatic-only: no clutch kit to price
  hp: number;
  // Rough Irish prices in euro: [used low, used high, new from]. Used = typical 4 to 10 year old cars.
  price: [usedLow: number, usedHigh: number, newFrom: number];
  rel: [score: number, opinion: string];
  com: [score: number, opinion: string];
  note?: [title: string, text: string];
  notSoldIn?: string[]; // country codes where this model is sold under another badge
};

const MODELS: Model[] = [
  { make: 'Volkswagen', model: 'Golf', tier: 'mid', size: 'family', hp: 115, price: [11000, 24000, 29000], rel: [7, 'Well regarded and long-lasting. Diesels dislike short trips, and the DSG automatic gearbox needs its oil changed on time.'], com: [7, 'Quiet and composed with supportive seats. Larger wheels make the ride firmer.'] },
  { make: 'Volkswagen', model: 'Polo', tier: 'budget', size: 'small', hp: 90, price: [8000, 17000, 22000], rel: [7, 'Simple, proven mechanics and cheap parts. Few common faults.'], com: [6, 'Comfortable for its size, but road noise shows up on the motorway.'] },
  { make: 'Volkswagen', model: 'Passat', tier: 'mid', size: 'family', hp: 150, price: [10000, 26000, 38000], rel: [7, 'Takes high mileage well when serviced regularly, which is why so many are taxis and company cars.'], com: [8, 'A relaxed long-distance car with lots of space.'] },
  { make: 'Volkswagen', model: 'Tiguan', tier: 'mid', size: 'suv', hp: 150, price: [16000, 32000, 38000], rel: [6, 'Generally solid, but some 2.0 TDI and early turbo petrol engines have had oil and timing issues. Check service history.'], com: [7, 'Comfortable and roomy, with a high seating position.'] },
  { make: 'Skoda', model: 'Octavia', tier: 'budget', size: 'family', hp: 150, price: [10000, 25000, 29000], rel: [7, 'Mechanically close to the Golf with a similar reputation. Check the automatic gearbox history.'], com: [8, 'Praised for space: big boot and lots of rear legroom.'] },
  { make: 'Skoda', model: 'Fabia', tier: 'budget', size: 'small', hp: 80, price: [7000, 15000, 20000], rel: [7, 'Simple mechanics, cheap parts, few faults.'], com: [6, 'Comfortable around town; small engines feel strained on the motorway.'] },
  { make: 'Skoda', model: 'Kodiaq', tier: 'mid', size: 'suv', hp: 150, price: [22000, 38000, 40000], rel: [7, 'Sturdy and practical. Same engines as VW, so the same things to check.'], com: [8, 'Very spacious, quiet and comfortable on long drives.'] },
  { make: 'Seat', model: 'Leon', tier: 'budget', size: 'family', hp: 115, price: [9000, 21000, 27000], rel: [6, 'Shares Golf parts and engines. Reputation is fair rather than great; service history matters.'], com: [6, 'Sporty and firm. Good seats, a bit noisy on rough roads.'] },
  { make: 'Seat', model: 'Ibiza', tier: 'budget', size: 'small', hp: 95, price: [7000, 15000, 20000], rel: [6, 'Cheap to run, shares parts with the Polo. Some early turbo petrols had issues.'], com: [6, 'Fine for the city, firm over bumps.'] },
  { make: 'MINI', model: 'Countryman', tier: 'mid', size: 'suv', hp: 136, price: [14000, 30000, 36000], rel: [5, 'Fun to drive, but owners and inspection statistics report more faults than average, such as oil leaks, timing chain and cooling issues on older petrols. Service history matters.'], com: [6, 'Roomy for a MINI with a high seat, but the ride is firm and road noise is noticeable.'] },
  { make: 'MINI', model: 'Cooper', match: ['hatch', 'one'], tier: 'budget', size: 'small', hp: 136, price: [8000, 20000, 26000], rel: [5, 'Very popular and cheap to buy used, but reliability is average at best: check for oil leaks, clutch wear and the cooling system.'], com: [6, 'Go-kart handling, firm ride and small rear seats.'] },
  { make: 'Toyota', model: 'Corolla', tier: 'mid', size: 'family', noClutch: true, hp: 122, price: [16000, 28000, 32000], rel: [9, 'Toyota hybrids are known for lasting a very long time with few faults.'], com: [7, 'Smooth and quiet in town. The engine gets noisy when pushed.'], note: ['Hybrid battery', 'The big hybrid battery rarely fails, but a replacement outside warranty can cost well over 1,000 euro. Ask for the service history.'] },
  { make: 'Toyota', model: 'Yaris', tier: 'budget', size: 'small', noClutch: true, hp: 100, price: [9000, 20000, 22000], rel: [9, 'Same hybrid technology as other Toyotas, very few problems over many years.'], com: [6, 'Fine in the city. Small inside, and road noise is noticeable on the motorway.'], note: ['Hybrid battery', 'Hybrid battery replacement outside warranty can cost over 1,000 euro. Ask for the service history.'] },
  { make: 'Toyota', model: 'Yaris Cross', tier: 'mid', size: 'suv', noClutch: true, hp: 116, price: [20000, 30000, 33000], rel: [9, 'Built on the Yaris hybrid system, which has a very good record. Few faults so far, but it is a newer model.'], com: [7, 'Higher seating and smooth hybrid driving. The small engine is noisy when pushed.'], note: ['Hybrid battery', 'Hybrid battery replacement outside warranty can cost over 1,000 euro. Ask for the service history.'] },
  { make: 'Toyota', model: 'RAV4', tier: 'mid', size: 'suv', noClutch: true, hp: 218, price: [18000, 38000, 42000], rel: [9, 'Very dependable, especially the hybrid. Few common faults.'], com: [7, 'Comfortable and easy to live with; some engine noise under load.'] },
  { make: 'Toyota', model: 'C-HR', match: ['chr'], tier: 'mid', size: 'suv', noClutch: true, hp: 122, price: [16000, 28000, 33000], rel: [9, 'Hybrid-only in most markets and very reliable.'], com: [6, 'Stylish but with limited rear visibility and a small boot.'] },
  { make: 'Ford', model: 'Focus', tier: 'budget', size: 'family', hp: 125, price: [7000, 17000, 29000], rel: [6, 'Fun to drive and economical. The 1.0 EcoBoost uses a rubber timing belt running in oil, so a missed change can be costly.'], com: [7, 'Sharp handling with a slightly firmer ride.'], note: ['Belt in oil', 'On the 1.0 EcoBoost, check when the timing belt was last replaced.'] },
  { make: 'Ford', model: 'Fiesta', tier: 'budget', size: 'small', hp: 100, price: [5500, 14000, 21000], rel: [6, 'Cheap and easy to fix. Early EcoBoost and automatic versions have a mixed record.'], com: [6, 'Great handling, firm ride.'] },
  { make: 'Ford', model: 'Kuga', tier: 'mid', size: 'suv', hp: 150, price: [13000, 30000, 36000], rel: [5, 'Mixed record: some engine and cooling issues on certain years. Check recalls with the dealer.'], com: [7, 'Comfortable and roomy.'] },
  { make: 'Hyundai', model: 'Tucson', tier: 'mid', size: 'suv', hp: 132, price: [13000, 27000, 33000], rel: [7, 'Owners report few major faults. Bigger tyres cost more.'], com: [7, 'Comfortable and easy to get in and out of.'] },
  { make: 'Hyundai', model: 'i30', tier: 'budget', size: 'family', hp: 120, price: [8000, 19000, 28000], rel: [7, 'Dependable with a good record in inspection statistics.'], com: [7, 'Calm and comfortable, a little dull to drive.'] },
  { make: 'Hyundai', model: 'i20', tier: 'budget', size: 'small', hp: 84, price: [6000, 15000, 21000], rel: [7, 'Simple, cheap to run, few problems reported.'], com: [6, 'Fine around town; some road noise.'] },
  { make: 'Kia', model: 'Sportage', tier: 'mid', size: 'suv', hp: 136, price: [14000, 28000, 34000], rel: [7, 'Generally dependable. Newer cars may still have part of the long manufacturer warranty.'], com: [7, 'Comfortable ride and roomy cabin, some road noise at speed.'] },
  { make: 'Kia', model: 'Ceed', tier: 'budget', size: 'family', hp: 120, price: [8000, 19000, 27000], rel: [7, 'Solid, with few faults in inspection statistics.'], com: [7, 'Comfortable and quiet enough for long drives.'] },
  { make: 'Kia', model: 'Picanto', tier: 'budget', size: 'small', hp: 67, price: [5000, 12000, 17000], rel: [7, 'Simple and cheap to keep running.'], com: [5, 'Basic: noisy on motorways, best kept for the city.'] },
  { make: 'Nissan', model: 'Qashqai', tier: 'mid', size: 'suv', hp: 115, price: [9000, 24000, 32000], rel: [7, 'Very common and usually reliable. Check clutch and flywheel on high-mileage diesels.'], com: [7, 'Soft ride and comfortable seats.'], note: ['Very common', 'Plenty on the market, so parts are easy to find.'] },
  { make: 'Nissan', model: 'Juke', tier: 'mid', size: 'suv', hp: 117, price: [8000, 20000, 28000], rel: [6, 'Fair record. The small turbo petrol is the usual choice.'], com: [6, 'Firm ride, limited rear space.'] },
  { make: 'Renault', model: 'Clio', tier: 'budget', size: 'small', hp: 90, price: [6500, 15000, 20000], rel: [6, 'Fine overall; electrics and early turbo petrols are the weaker spots.'], com: [7, 'Comfortable and quiet for a small car.'] },
  { make: 'Renault', model: 'Captur', tier: 'budget', size: 'suv', hp: 100, price: [8000, 18000, 25000], rel: [6, 'Average record. Sliding rear seat and electrics are worth checking.'], com: [7, 'Soft ride and good visibility.'] },
  { make: 'Peugeot', model: '208', tier: 'budget', size: 'small', hp: 100, price: [7000, 17000, 23000], rel: [6, 'Good to drive. Early 1.2 PureTech petrols had a rubber belt in oil, so check its service history.'], com: [7, 'Light steering, comfortable ride.'], note: ['Belt in oil', 'The 1.2 PureTech petrol uses a rubber belt running in oil. Check the service history.'] },
  { make: 'Peugeot', model: '2008', tier: 'budget', size: 'suv', hp: 110, price: [9000, 22000, 27000], rel: [6, 'Similar to the 208: stylish, with the PureTech belt as the main thing to check.'], com: [7, 'Comfortable with a modern cabin.'] },
  { make: 'Peugeot', model: '308', tier: 'budget', size: 'family', hp: 130, price: [8000, 20000, 29000], rel: [6, 'Decent, but electrics and PureTech engines vary by year.'], com: [7, 'Comfortable and refined.'] },
  { make: 'Citroen', model: 'C3', tier: 'budget', size: 'small', hp: 83, price: [6000, 14000, 20000], rel: [6, 'Cheap to run. Some early PureTech engine and electrics issues.'], com: [8, 'Soft, comfortable ride is its strong point.'] },
  { make: 'Opel', model: 'Corsa', match: ['vauxhall corsa'], notSoldIn: ['GB'], tier: 'budget', size: 'small', hp: 100, price: [6000, 15000, 20000], rel: [6, 'Cheap and common; mixed record on certain engines and electrics.'], com: [6, 'Fine for the city, a little noisy at speed.'] },
  { make: 'Opel', model: 'Astra', match: ['vauxhall astra'], notSoldIn: ['GB'], tier: 'budget', size: 'family', hp: 130, price: [8000, 19000, 28000], rel: [6, 'Average record. Some turbo diesels need careful servicing.'], com: [7, 'Comfortable seats and a calm ride.'] },
  { make: 'Mazda', model: '3', tier: 'mid', size: 'family', hp: 122, price: [9000, 22000, 31000], rel: [8, 'Simple naturally aspirated petrols have a very good record.'], com: [7, 'Refined with great seats, but a small rear.'] },
  { make: 'Mazda', model: 'CX-5', tier: 'mid', size: 'suv', hp: 165, price: [14000, 30000, 36000], rel: [8, 'Dependable. Older diesels need regular longer drives for the particulate filter.'], com: [8, 'Quiet, comfortable and well built.'] },
  { make: 'Honda', model: 'Civic', tier: 'mid', size: 'family', hp: 129, price: [9000, 24000, 33000], rel: [8, 'Strong record, especially the naturally aspirated petrols.'], com: [7, 'Spacious inside; firm ride on some versions.'] },
  { make: 'Honda', model: 'Jazz', tier: 'budget', size: 'small', hp: 90, price: [7000, 17000, 24000], rel: [9, 'One of the most reliable small cars, with very few faults reported.'], com: [7, 'Roomy and practical with a comfortable ride.'] },
  { make: 'BMW', model: '3 Series', match: ['3-series', '3er', '320d', '3-serie'], tier: 'premium', size: 'family', hp: 184, price: [12000, 35000, 50000], rel: [6, 'Great to drive, but parts cost more. Some early diesels had timing chain problems.'], com: [8, 'Refined and strong on long journeys. Run-flat tyres ride harder.'], note: ['Premium parts costs', 'Premium brands usually cost more to maintain, and run-flat tyres are pricier.'] },
  { make: 'BMW', model: '1 Series', match: ['1-series', '1er', '1-serie'], tier: 'premium', size: 'small', hp: 150, price: [10000, 26000, 36000], rel: [6, 'Fun to drive; parts cost more than average.'], com: [7, 'Firm but composed.'] },
  { make: 'Audi', model: 'A3', tier: 'premium', size: 'family', hp: 150, price: [10000, 28000, 35000], rel: [7, 'Mostly solid. Automatic gearbox servicing matters.'], com: [7, 'Well built with a quiet cabin.'] },
  { make: 'Audi', model: 'A4', tier: 'premium', size: 'family', hp: 150, price: [11000, 30000, 47000], rel: [7, 'Mostly solid with good cabin build. Premium parts costs apply.'], com: [8, 'Quiet and comfortable on long drives.'] },
  { make: 'Mercedes-Benz', model: 'C-Class', match: ['c class', 'c-klasse', 'c200', 'c220'], tier: 'premium', size: 'family', hp: 170, price: [12000, 35000, 50000], rel: [6, 'Comfortable and well made, but premium repair bills and some electrics issues.'], com: [9, 'A very comfortable, quiet long-distance car.'] },
  { make: 'Volvo', model: 'XC60', tier: 'premium', size: 'suv', hp: 190, price: [16000, 40000, 55000], rel: [7, 'Strong safety and generally solid. Complex electronics on newer cars.'], com: [9, 'Very comfortable seats and a calm ride.'] },
  { make: 'Dacia', model: 'Sandero', tier: 'budget', size: 'small', hp: 90, price: [6000, 13000, 18000], rel: [7, 'Basic, simple and cheap to fix, which keeps problems small.'], com: [5, 'Basic comfort and noticeable road noise.'] },
  { make: 'Dacia', model: 'Duster', tier: 'budget', size: 'suv', hp: 115, price: [9000, 20000, 24000], rel: [7, 'Simple and tough. Fewer electronics to go wrong.'], com: [6, 'Soft ride but plenty of noise at speed.'] },
  { make: 'Suzuki', model: 'Swift', tier: 'budget', size: 'small', hp: 90, price: [6000, 14000, 20000], rel: [8, 'Light and simple with a very good record.'], com: [6, 'Fine in town, a bit noisy on the motorway.'] },
  { make: 'Tesla', model: 'Model 3', tier: 'premium', size: 'family', noClutch: true, hp: 283, price: [22000, 40000, 43000], rel: [6, 'Motor and battery generally hold up well. Build quality, suspension parts and trim have been the weak points.'], com: [7, 'Quiet and quick, but the ride is firm.'], note: ['Electric car', 'No clutch, oil or timing belt. Tyres wear faster because of weight and instant power.'] },
];

const TIER_K: Record<Tier, number> = { budget: 0.85, mid: 1, premium: 1.45 };
const SIZE_K: Record<Size, number> = { small: 0.85, family: 1, suv: 1.2 };

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function find(make: string, model: string): Model | undefined {
  const mk = norm(make);
  const md = norm(model);
  return MODELS.find(
    (m) =>
      norm(m.make) === mk &&
      (norm(m.model) === md || (m.match ?? []).some((a) => norm(a) === md || norm(a) === `${mk} ${md}`)),
  );
}

function build(m: Model): CarDetails {
  const k = TIER_K[m.tier] * SIZE_K[m.size];
  const r = (n: number) => Math.round(n * k);
  const range = (a: number, b: number): Range => [r(a), r(b)];
  const noClutch = m.noClutch ?? false;
  return {
    hp: m.hp,
    kw: Math.round(m.hp * 0.7355),
    parts: [
      ['Front brake pads', range(35, 65)],
      ['Front brake discs (pair)', range(70, 140)],
      ['Tyre (each)', range(70, 130)],
      ['Battery', range(100, 180)],
      ['Clutch kit', noClutch ? [0, 0] : range(300, 650)],
    ],
    reliability: { score: m.rel[0], opinion: m.rel[1] },
    comfort: { score: m.com[0], opinion: m.com[1] },
    notes: m.note ? [{ title: m.note[0], text: m.note[1] }] : [],
  };
}

export const DATABASE_UPDATED = '2026-12-17';
export const DATABASE_SIZE = MODELS.length;

// General sources the scores are based on. Links go to the organisations' sites, not to copied text.
export const DATABASE_SOURCES = [
  { title: 'ADAC breakdown statistics (Germany)', url: 'https://www.adac.de' },
  { title: 'TÜV Report (German inspection results)', url: 'https://www.tuev-verband.de' },
  { title: 'Euro NCAP (safety ratings)', url: 'https://www.euroncap.com' },
];

/** Details for a model from the curated database, or undefined if it is not in there. */
export function databaseDetails(make: string, model: string): CarDetails | undefined {
  const m = find(make, model);
  return m ? build(m) : undefined;
}

/**
 * Models that are their own car even though their name starts with a shorter model of the same make
 * ("Corolla Cross" is not a Corolla). Search keeps these separate instead of folding them. [make, model]
 */
const DISTINCT_MODELS: [string, string][] = [
  ['Toyota', 'Corolla Cross'],
  ['Toyota', 'Yaris Cross'],
  ['Toyota', 'Aygo X'],
  ['Toyota', 'Land Cruiser'],
  ['Citroen', 'C3 Aircross'],
  ['Citroen', 'C5 Aircross'],
  ['Citroen', 'C5 X'],
  ['Ford', 'Mustang Mach-E'],
  ['Land Rover', 'Discovery Sport'],
  ['Land Rover', 'Range Rover Evoque'],
  ['Land Rover', 'Range Rover Sport'],
  ['Land Rover', 'Range Rover Velar'],
  ['Mazda', 'MX-30'],
  ['Mazda', 'MX-5'],
  ['Volkswagen', 'T-Roc'],
  ['Volkswagen', 'T-Cross'],
  ['Volkswagen', 'ID.3'],
  ['Volkswagen', 'ID.4'],
  ['Volkswagen', 'ID.5'],
];

/**
 * If `model` is a variant of a database model of the same make ("A3 e-tron" -> "A3"),
 * returns the plain database model name; otherwise undefined.
 */
export function baseModelName(make: string, model: string): string | undefined {
  const mk = norm(make);
  const md = norm(model);
  let best: Model | undefined;
  for (const m of MODELS) {
    if (norm(m.make) !== mk) continue;
    for (const name of [m.model, ...(m.match ?? [])]) {
      const n = norm(name);
      if ((md === n || md.startsWith(n + ' ')) && (!best || n.length > norm(best.model).length)) best = m;
    }
  }
  // A distinct model (see DISTINCT_MODELS) wins when its name is longer than the database match.
  let distinct: string | undefined;
  for (const [dMake, dModel] of DISTINCT_MODELS) {
    const n = norm(dModel);
    if (norm(dMake) === mk && (md === n || md.startsWith(n + ' ')) && n.length > norm(distinct ?? best?.model ?? '').length) distinct = dModel;
  }
  return distinct ?? best?.model;
}

export type TopChoice = Ranked & { make: string; model: string; details: CarDetails; size: Size; ideal?: [number, number] };

/**
 * The best models of the database for one country, ranked with the same overall score as the
 * "best pick" on the Compare tab (reliability, comfort, power and cheap parts count equally).
 * Only models sold in that country are included. Power is the typical figure of the model.
 */
export function topChoices(country: Country, count = 10, fits: (make: string, model: string) => boolean = () => true): TopChoice[] {
  const sold = MODELS.filter((m) => !(m.notSoldIn ?? []).includes(country.code) && fits(m.make, m.model));
  const flat = (t: string) => norm(t).replace(/ /g, '');
  const byId = new Map(sold.map((m) => [`${flat(m.make)}-${flat(m.model)}`, m]));
  const inputs = sold.map((m) => {
    const d = build(m);
    return {
      id: `${flat(m.make)}-${flat(m.model)}`, // same id format as search results
      name: `${m.make} ${m.model}`,
      hp: d.hp,
      reliability: d.reliability.score,
      comfort: d.comfort.score,
      partsCost: midParts(d.parts, country),
      generic: false,
    };
  });
  return rankCars(inputs)
    .slice(0, count)
    .map((r) => {
      const m = byId.get(r.id)!;
      return { ...r, make: m.make, model: m.model, details: build(m), size: m.size, ideal: IDEAL_YEARS[`${m.make} ${m.model}`] };
    });
}

export type PriceInfo = { usedLow: number; usedHigh: number; newFrom: number };

/** Rough purchase prices in euro for Ireland (our own estimate, not live listings), or undefined if unknown. */
export function priceInfo(make: string, model: string): PriceInfo | undefined {
  const m = find(make, model);
  return m ? { usedLow: m.price[0], usedHigh: m.price[1], newFrom: m.price[2] } : undefined;
}

/** Make + model names that start with, or contain, what the user typed. Used for search suggestions. */
export function suggestModels(query: string, max = 5): string[] {
  const q = norm(query);
  if (q.length < 1) return [];
  const names = MODELS.map((m) => `${m.make} ${m.model}`);
  const starts = names.filter((n) => norm(n).startsWith(q));
  const words = names.filter((n) => !starts.includes(n) && norm(n).split(' ').some((w) => w.startsWith(q)));
  const alias = MODELS.filter((m) => (m.match ?? []).some((a) => norm(a).startsWith(q))).map((m) => `${m.make} ${m.model}`);
  return [...new Set([...starts, ...alias, ...words])].filter((n) => norm(n) !== q).slice(0, max);
}

/** Our best-buy years for a model, if we have them. */
export function idealYears(make: string, model: string): [number, number] | undefined {
  const m = find(make, model);
  return m ? IDEAL_YEARS[`${m.make} ${m.model}`] : undefined;
}
