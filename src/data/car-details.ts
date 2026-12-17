/**
 * Hand-written details for the starter cars: power, rough parts prices,
 * a short summary of general public opinion, and extra things worth knowing.
 *
 * IMPORTANT: these are our own rough estimates (Dec 2026), NOT live prices
 * and NOT copied from review sites. Prices are parts only, in euro, for the
 * Irish market. The screen says so. Real data comes in roadmap step 4.
 */

export type Range = [low: number, high: number];

export type CarDetails = {
  hp: number;
  kw: number;
  // Rough parts prices in EUR: [label, low-high range]
  parts: [string, Range][];
  reliability: { score: number; opinion: string };
  comfort: { score: number; opinion: string };
  // Anything else the user should know to understand the results.
  notes: { title: string; text: string }[];
};

const HYBRID_NOTE = {
  title: 'Hybrid battery',
  text: 'The big hybrid battery rarely fails, but a replacement outside warranty can cost well over 1,000 euro. Ask for the service history.',
};

export const CAR_DETAILS: Record<string, CarDetails> = {
  'vw-golf-16-tdi': {
    hp: 105, kw: 77,
    parts: [['Front brake pads', [35, 60]], ['Front brake discs (pair)', [70, 130]], ['Tyre (each)', [70, 110]], ['Battery', [100, 160]], ['Clutch kit', [300, 600]]],
    reliability: { score: 7, opinion: 'Generally well regarded and long-lasting. Short town trips can clog the diesel particulate filter, and early cars were part of the diesel emissions recall.' },
    comfort: { score: 7, opinion: 'Quiet and composed, with supportive seats. Larger wheels make the ride firmer.' },
    notes: [{ title: 'Diesel and short trips', text: 'Diesels need regular longer drives to keep the particulate filter clean. Not ideal for mostly short city trips.' }],
  },
  'toyota-corolla-18-hybrid': {
    hp: 122, kw: 90,
    parts: [['Front brake pads', [35, 60]], ['Front brake discs (pair)', [60, 120]], ['Tyre (each)', [75, 115]], ['12V battery', [120, 190]], ['Clutch kit', [0, 0]]],
    reliability: { score: 9, opinion: 'Toyota hybrids have a strong reputation for lasting a very long time with few faults. No clutch or timing belt to replace.' },
    comfort: { score: 7, opinion: 'Smooth and quiet around town. The engine gets noisy when accelerating hard.' },
    notes: [HYBRID_NOTE, { title: 'Low running costs', text: 'Hybrids use little fuel in town, which often matters more than parts prices.' }],
  },
  'skoda-octavia-20-tdi': {
    hp: 150, kw: 110,
    parts: [['Front brake pads', [40, 70]], ['Front brake discs (pair)', [80, 140]], ['Tyre (each)', [75, 120]], ['Battery', [110, 170]], ['Clutch kit', [350, 650]]],
    reliability: { score: 7, opinion: 'Mechanically close to the VW Golf, so similar reputation: solid when serviced on time. The automatic gearbox is the usual thing to check.' },
    comfort: { score: 8, opinion: 'Praised for space: big boot and lots of rear legroom. Comfortable on long drives.' },
    notes: [{ title: 'Estate practicality', text: 'The estate body gives much more load space than a hatchback for the same running costs.' }],
  },
  'ford-focus-10-ecoboost': {
    hp: 125, kw: 92,
    parts: [['Front brake pads', [30, 55]], ['Front brake discs (pair)', [60, 110]], ['Tyre (each)', [70, 110]], ['Battery', [100, 160]], ['Timing belt kit', [150, 300]]],
    reliability: { score: 6, opinion: 'Fun to drive and economical, but the 1.0 EcoBoost uses a rubber belt running in oil. If it is not changed on time it can fail, so service history matters.' },
    comfort: { score: 7, opinion: 'Sharp handling, a bit firmer ride than rivals.' },
    notes: [{ title: 'Belt in oil', text: 'Check when the timing belt was last replaced. A missed change can cost far more than the kit price shown.' }],
  },
  'hyundai-tucson-16': {
    hp: 132, kw: 97,
    parts: [['Front brake pads', [35, 60]], ['Front brake discs (pair)', [70, 120]], ['Tyre (each)', [90, 140]], ['Battery', [110, 180]], ['Clutch kit', [300, 550]]],
    reliability: { score: 7, opinion: 'Owners report few major faults. Bigger tyres make a set more expensive than on a small car.' },
    comfort: { score: 7, opinion: 'Comfortable and easy to get in and out of, with a high seating position.' },
    notes: [{ title: 'SUV tyres', text: 'SUV tyres cost more and wear faster than hatchback tyres.' }],
  },
  'nissan-qashqai-15-dci': {
    hp: 110, kw: 81,
    parts: [['Front brake pads', [35, 60]], ['Front brake discs (pair)', [60, 110]], ['Tyre (each)', [80, 125]], ['Battery', [110, 170]], ['Clutch kit', [300, 550]]],
    reliability: { score: 7, opinion: 'A popular family SUV, usually reliable. The diesel is economical; check clutch and flywheel on high-mileage cars.' },
    comfort: { score: 7, opinion: 'Soft ride and comfortable seats, well suited to everyday driving.' },
    notes: [{ title: 'Very common in Ireland', text: 'Plenty on the market, so parts are easy to find and prices to compare are good.' }],
  },
  'toyota-yaris-15-hybrid': {
    hp: 100, kw: 74,
    parts: [['Front brake pads', [30, 55]], ['Front brake discs (pair)', [50, 100]], ['Tyre (each)', [55, 90]], ['12V battery', [110, 180]], ['Clutch kit', [0, 0]]],
    reliability: { score: 9, opinion: 'Same hybrid technology as other Toyotas, known for very few problems over many years.' },
    comfort: { score: 6, opinion: 'Fine for the city. Small inside, and road noise is noticeable on the motorway.' },
    notes: [HYBRID_NOTE],
  },
  'kia-sportage-16-crdi': {
    hp: 136, kw: 100,
    parts: [['Front brake pads', [35, 60]], ['Front brake discs (pair)', [70, 120]], ['Tyre (each)', [90, 140]], ['Battery', [110, 180]], ['Clutch kit', [300, 550]]],
    reliability: { score: 7, opinion: 'Generally dependable. Kia offers a long new-car warranty, which can still transfer to a second owner on newer cars.' },
    comfort: { score: 7, opinion: 'Comfortable ride and roomy cabin, some road noise at speed.' },
    notes: [{ title: 'Remaining warranty', text: 'Ask whether any manufacturer warranty is left. It can save a lot.' }],
  },
  'bmw-3-series-320d': {
    hp: 184, kw: 135,
    parts: [['Front brake pads', [50, 90]], ['Front brake discs (pair)', [110, 200]], ['Tyre (each)', [90, 150]], ['Battery (needs coding)', [130, 220]], ['Clutch kit', [350, 700]]],
    reliability: { score: 6, opinion: 'Great to drive, but parts cost more than average. Some early diesel engines had timing chain problems, so check the engine type and service history.' },
    comfort: { score: 8, opinion: 'Refined and strong on long journeys. Cars with run-flat tyres ride harder.' },
    notes: [{ title: 'Premium parts costs', text: 'Premium brands usually cost more to maintain, and tyres can be pricier, especially run-flats.' }],
  },
  'audi-a4-20-tdi': {
    hp: 150, kw: 110,
    parts: [['Front brake pads', [45, 80]], ['Front brake discs (pair)', [90, 170]], ['Tyre (each)', [90, 140]], ['Battery', [130, 200]], ['Clutch kit', [400, 750]]],
    reliability: { score: 7, opinion: 'Mostly solid, with a good cabin build. Premium parts costs apply.' },
    comfort: { score: 8, opinion: 'Quiet, well built and comfortable on long drives.' },
    notes: [{ title: 'Premium parts costs', text: 'Expect higher prices than for a Golf-class car.' }],
  },
  'vw-passat-20-tdi': {
    hp: 150, kw: 110,
    parts: [['Front brake pads', [45, 75]], ['Front brake discs (pair)', [90, 150]], ['Tyre (each)', [90, 140]], ['Battery', [110, 170]], ['Clutch kit', [400, 700]]],
    reliability: { score: 7, opinion: 'A common taxi and company car for good reason: it takes high mileage well when serviced regularly.' },
    comfort: { score: 8, opinion: 'A relaxed long-distance car with lots of space.' },
    notes: [{ title: 'High mileage', text: 'Many are ex-company cars with high mileage. Mileage matters less than service history.' }],
  },
  'skoda-fabia-10': {
    hp: 75, kw: 55,
    parts: [['Front brake pads', [25, 45]], ['Front brake discs (pair)', [45, 80]], ['Tyre (each)', [55, 85]], ['Battery', [80, 130]], ['Clutch kit', [150, 300]]],
    reliability: { score: 7, opinion: 'Simple, proven mechanics with cheap parts. Not fast, but few things go wrong.' },
    comfort: { score: 6, opinion: 'Comfortable around town; the small engine feels strained on the motorway.' },
    notes: [{ title: 'Cheapest to run', text: 'Small cars have the cheapest tyres, brakes and insurance of the list.' }],
  },
};

// Used only for cars we have no data for (for example cars found by online search)
// when a car is not in the curated database. It is built from the car's make, body type
// and fuel, NOT from this exact car, and the screen labels it that way.
const PREMIUM = ['bmw', 'audi', 'mercedes', 'mercedes-benz', 'lexus', 'volvo', 'porsche', 'land rover', 'jaguar', 'mini', 'tesla'];
const CHEAP = ['dacia', 'fiat', 'suzuki', 'skoda', 'seat', 'citroen', 'peugeot', 'renault', 'opel', 'vauxhall', 'ford', 'nissan', 'volkswagen', 'kia', 'hyundai', 'toyota', 'honda', 'mazda'];
const RELIABILITY_BY_MAKE: Record<string, number> = {
  toyota: 9, lexus: 9, honda: 8, mazda: 8, suzuki: 8, kia: 7, hyundai: 7, skoda: 7, seat: 6, volkswagen: 7, ford: 6, nissan: 6,
  dacia: 6, renault: 5, peugeot: 6, citroen: 6, opel: 6, vauxhall: 6, fiat: 5, bmw: 6, audi: 7, mercedes: 6, 'mercedes-benz': 6,
  volvo: 7, 'land rover': 4, jaguar: 5, mini: 5, porsche: 7, tesla: 6,
};

export function estimateDetails(make: string, body?: string, fuel?: string): CarDetails {
  const m = make.toLowerCase();
  const premium = PREMIUM.includes(m);
  const big = body === 'SUV' || body === 'Estate' || body === 'Saloon';
  const hybridOrEv = fuel === 'Hybrid' || fuel === 'Electric';
  const k = (premium ? 1.45 : CHEAP.includes(m) ? 1 : 1.1) * (body === 'SUV' ? 1.2 : 1);
  const r = (n: number) => Math.round(n * k);
  const reliability = Math.min(10, Math.max(3, RELIABILITY_BY_MAKE[m] ?? 6));
  return {
    hp: premium ? 150 : big ? 130 : 105,
    kw: premium ? 110 : big ? 96 : 77,
    parts: [
      ['Front brake pads', [r(35), r(70)]],
      ['Front brake discs (pair)', [r(70), r(150)]],
      ['Tyre (each)', [r(70), r(130)]],
      ['Battery', [r(100), r(180)]],
      ['Clutch kit', hybridOrEv ? [0, 0] : [r(300), r(650)]],
    ],
    reliability: { score: reliability, opinion: `No data for this exact car yet. This score reflects the general reputation of ${make}, not this model.` },
    comfort: { score: premium ? 8 : big ? 7 : 6, opinion: 'No data for this exact car yet. Based only on the car size and brand class.' },
    notes: [],
  };
}
