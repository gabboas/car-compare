/**
 * Looks up car makes and models from several independent online sources,
 * then merges them. A car that many sources agree on is more trustworthy.
 *
 * This file only runs on the server (called from the API route), never in the
 * app itself. That avoids browser CORS problems and keeps one place to fix
 * if a source changes.
 *
 * Sources, European ones first (they count for more when ranking results):
 *   1. Starter list   our own hand-picked list of cars popular in Ireland
 *   2. RDW            Dutch national vehicle registry, every car on Dutch roads (free)
 *   3. EEA            EU registrations of new cars in Ireland (free)
 *   4. Wikidata       community knowledge base, worldwide, free (CC0 data)
 *   5. NHTSA vPIC     US government vehicle database (free, no key)
 *   6. FuelEconomy    US EPA vehicle list (free)
 *
 * Every source can fail (sites go down for maintenance). A failed source is
 * reported as "failed" and the others still answer.
 */

import { baseModelName } from '@/data/car-database';
import { CARS, type Car, type SearchResponse, type SourceReport } from '@/data/cars';

type SourceId = 'curated' | 'rdw' | 'eea' | 'wikidata' | 'nhtsa' | 'fueleconomy';
type Candidate = { make: string; model: string };

const SOURCE_NAMES: Record<SourceId, string> = {
  curated: 'Starter list',
  rdw: 'RDW (Netherlands)',
  eea: 'EEA (EU)',
  wikidata: 'Wikidata',
  nhtsa: 'NHTSA (US)',
  fueleconomy: 'EPA FuelEconomy (US)',
};

// How much each source counts when ranking results. European sources count
// double, because that's the market this app is for. Lower number = less weight.
const WEIGHT: Record<SourceId, number> = {
  curated: 2,
  rdw: 2,
  eea: 2,
  wikidata: 1,
  nhtsa: 0.5,
  fueleconomy: 0.5,
};
const ORDER: SourceId[] = ['curated', 'rdw', 'eea', 'wikidata', 'nhtsa', 'fueleconomy'];
const sourceWeight = (name: string) => {
  const id = ORDER.find((i) => SOURCE_NAMES[i] === name);
  return id ? WEIGHT[id] : 0;
};

// Makes that are common in Ireland. Used to find the make inside a name
// like "Audi A3" and to ask NHTSA for each make's models.
const MAKES = [
  'Abarth', 'Alfa Romeo', 'Aston Martin', 'Audi', 'Bentley', 'BMW', 'BYD', 'Chevrolet', 'Citroen',
  'Cupra', 'Dacia', 'DS', 'Ferrari', 'Fiat', 'Ford', 'Genesis', 'Honda', 'Hyundai', 'Isuzu',
  'Jaecoo', 'Jaguar', 'Jeep', 'Kia', 'Lamborghini', 'Land Rover', 'Leapmotor', 'Lexus', 'Lotus',
  'Maserati', 'Mazda', 'Mercedes-Benz', 'MG', 'MINI', 'Mitsubishi', 'Nissan', 'Omoda', 'Opel',
  'Peugeot', 'Polestar', 'Porsche', 'Renault', 'SEAT', 'Skoda', 'Smart', 'SsangYong', 'Subaru',
  'Suzuki', 'Tesla', 'Toyota', 'Vauxhall', 'Volkswagen', 'Volvo', 'XPeng',
];

// Other spellings sources use for the same make.
const ALIASES: Record<string, string> = {
  vw: 'Volkswagen',
  mercedes: 'Mercedes-Benz',
  'mercedes benz': 'Mercedes-Benz',
  citroën: 'Citroen',
  škoda: 'Skoda',
  seat: 'SEAT',
  mini: 'MINI',
  ds: 'DS',
  mg: 'MG',
};

const UA = 'CarVsBangerApp/0.1 (https://github.com/gabboas/car-compare)';
const DAY = 24 * 60 * 60 * 1000;
const FAIL_RETRY = 10 * 60 * 1000; // after a failure, don't retry that call for 10 minutes

// ---------- helpers ----------

function squash(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // é -> e
    .replace(/[^a-z0-9]/g, '');
}

// "Audi A3 Sportback" -> { make: "Audi", model: "A3 Sportback" } (or null if no known make)
function splitMakeModel(name: string): Candidate | null {
  const clean = name.trim().replace(/\s+/g, ' ');
  const lower = clean.toLowerCase();
  const names = [...MAKES, ...Object.keys(ALIASES)].sort((a, b) => b.length - a.length);
  for (const candidate of names) {
    const c = candidate.toLowerCase();
    if (lower === c || lower.startsWith(c + ' ')) {
      const make = ALIASES[c] ?? candidate;
      const model = clean.slice(c.length).trim();
      return model ? { make, model } : null;
    }
  }
  return null;
}

function canonicalMake(raw: string) {
  const key = raw.trim().toLowerCase();
  return (
    ALIASES[key] ??
    MAKES.find((m) => m.toLowerCase() === key) ??
    raw.trim().toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase())
  );
}

// A car matches when every word the user typed is the START of a word in
// "make model" ("a3" matches "Audi A3" but not "Cota 300RR"). Typing the
// start of the whole name without spaces also works ("mazda3").
function matches(candidate: Candidate, tokens: string[]) {
  const words = `${candidate.make} ${candidate.model}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const startsWordMatch = tokens.every((t) => {
    const token = squash(t);
    return words.some((w) => w.startsWith(token));
  });
  if (startsWordMatch) return true;
  const joined = squash(tokens.join(''));
  return (
    squash(`${candidate.make} ${candidate.model}`).startsWith(joined) ||
    squash(candidate.model).startsWith(joined)
  );
}

// In-memory cache. Good enough for one server; on hosting that restarts often
// the cache simply starts empty again.
const cache = new Map<string, { at: number; ttl: number; value?: unknown; error?: string }>();

async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < hit.ttl) {
    if (hit.error) throw new Error(hit.error);
    return hit.value as T;
  }
  try {
    const value = await load();
    cache.set(key, { at: Date.now(), ttl, value });
    return value;
  } catch (e) {
    const error = e instanceof Error ? e.message : 'failed';
    cache.set(key, { at: Date.now(), ttl: FAIL_RETRY, error });
    throw e;
  }
}

async function fetchJson(url: string, timeoutMs = 7000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('not JSON (site may be down)'); // maintenance pages are HTML
    }
  } finally {
    clearTimeout(timer);
  }
}

// ---------- the sources ----------

async function fromCurated(tokens: string[]): Promise<Candidate[]> {
  return CARS.map((c) => ({ make: c.make, model: c.model })).filter((c) => matches(c, tokens));
}

// NHTSA only lists models by make, so we download the models of our common
// makes once a day and search that list.
async function nhtsaIndex(): Promise<Candidate[]> {
  return cached('nhtsa-index', DAY, async () => {
    const results = await Promise.allSettled(
      MAKES.map(async (make) => {
        const json = await fetchJson(
          `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMake/${encodeURIComponent(make)}?format=json`,
          10000,
        );
        return (json.Results ?? []).map((r: { Model_Name: string }) => ({
          make,
          model: String(r.Model_Name),
        })) as Candidate[];
      }),
    );
    const ok = results.filter((r) => r.status === 'fulfilled');
    if (ok.length === 0) throw new Error('no response');
    return ok.flatMap((r) => (r as PromiseFulfilledResult<Candidate[]>).value);
  });
}

async function fromNhtsa(tokens: string[]): Promise<Candidate[]> {
  const index = await nhtsaIndex();
  return index.filter((c) => matches(c, tokens));
}

// Wikidata: search for items that are an "automobile model" (Q3231690),
// then read their English names.
async function fromWikidata(tokens: string[], query: string): Promise<Candidate[]> {
  return cached(`wikidata:${tokens.join(' ')}`, DAY, async () => {
    const search = await fetchJson(
      'https://www.wikidata.org/w/api.php?' +
        new URLSearchParams({
          action: 'query',
          list: 'search',
          srsearch: `${query} haswbstatement:P31=Q3231690`,
          srlimit: '20',
          format: 'json',
        }),
    );
    const ids: string[] = (search.query?.search ?? []).map((r: { title: string }) => r.title);
    if (ids.length === 0) return [];
    const entities = await fetchJson(
      'https://www.wikidata.org/w/api.php?' +
        new URLSearchParams({
          action: 'wbgetentities',
          ids: ids.join('|'),
          props: 'labels',
          languages: 'en',
          format: 'json',
        }),
    );
    const out: Candidate[] = [];
    for (const id of ids) {
      const label: string | undefined = entities.entities?.[id]?.labels?.en?.value;
      const parsed = label ? splitMakeModel(label) : null;
      if (parsed) {
        // Wikidata lists each generation separately ("Octavia III", "Octavia (1959)").
        // Fold them into one model so other sources can agree on it.
        const model = parsed.model
          .replace(/\s*\([^)]*\)\s*/g, ' ')
          .replace(/\s+(?:I{1,3}|IV|VI{0,3}|IX|X)$/, '') // generation: "III"
          .replace(/\s+\d[A-Z]$/, '') // chassis code: "8P"
          .trim();
        const folded = { make: parsed.make, model: model || parsed.model };
        if (matches(folded, tokens)) out.push(folded);
      }
    }
    return out;
  });
}

// EEA: every new car registered in the EU is reported, including Ireland (MS = 'IE').
// Words are stripped to letters and digits, so nothing can break out of the SQL text.
async function fromEea(tokens: string[]): Promise<Candidate[]> {
  const words = tokens.map((t) => t.replace(/[^a-zA-Z0-9]/g, '')).filter(Boolean);
  if (words.length === 0) return [];
  return cached(`eea:${words.join(' ')}`, DAY, async () => {
    const like = words.map((w) => `(Mk + ' ' + Cn) LIKE '%${w}%'`).join(' AND ');
    const sql =
      `SELECT TOP 60 Mk, Cn FROM [CO2Emission].[latest].[co2cars] ` +
      `WHERE MS = 'IE' AND ${like} GROUP BY Mk, Cn`;
    const json = await fetchJson(
      'https://discodata.eea.europa.eu/sql?' +
        new URLSearchParams({ query: sql, p: '1', nrOfHits: '60' }),
      10000,
    );
    const rows: { Mk?: string; Cn?: string }[] = json.results ?? [];
    return rows
      .filter((r) => r.Mk && r.Cn)
      .map((r) => ({ make: canonicalMake(r.Mk!), model: r.Cn!.trim() }))
      .filter((c) => matches(c, words));
  });
}

// RDW: the Dutch vehicle registry publishes every registered car as open data.
// We ask it for the most common make/model names that start with the typed words.
// Words are stripped to letters and digits, so nothing can break out of the query.
const BODY_WORDS = new Set([
  'SPORTBACK', 'LIMOUSINE', 'CABRIOLET', 'CABRIO', 'COMBI', 'AVANT', 'TOURING', 'SEDAN',
  'HATCHBACK', 'ESTATE', 'COUPE', 'VARIANT', 'WAGON', 'SPORTSVAN', 'SW',
]);

function tidyRdwModel(raw: string) {
  const words = raw.trim().split(/\s+/);
  // Drop body-style words at the end ("A3 SPORTBACK" -> "A3") so cars group together.
  while (words.length > 1 && BODY_WORDS.has(words[words.length - 1].toUpperCase())) words.pop();
  return words
    .map((w) => (w.length <= 3 || /\d/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

async function fromRdw(tokens: string[]): Promise<Candidate[]> {
  const words = tokens.map((t) => t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()).filter(Boolean);
  if (words.length === 0) return [];
  return cached(`rdw:${words.join(' ')}`, DAY, async () => {
    const perWord = words
      .map(
        (w) =>
          `(upper(merk) like '${w}%' OR upper(merk) like '% ${w}%' OR upper(handelsbenaming) like '${w}%' OR upper(handelsbenaming) like '% ${w}%')`,
      )
      .join(' AND ');
    const json = await fetchJson(
      'https://opendata.rdw.nl/resource/m9d7-ebf2.json?' +
        new URLSearchParams({
          $select: 'merk,handelsbenaming,count(*) as n',
          $where: `voertuigsoort='Personenauto' AND datum_eerste_toelating>'20120101' AND ${perWord}`, // recent cars only
          $group: 'merk,handelsbenaming',
          $having: 'count(*) > 100', // ignore one-off typos, rare imports and old oddities
          $order: 'n DESC',
          $limit: '60',
        }),
      10000,
    );
    const rows: { merk?: string; handelsbenaming?: string }[] = Array.isArray(json) ? json : [];
    return rows
      .filter((r) => r.merk && r.handelsbenaming)
      .map((r) => ({ make: canonicalMake(r.merk!), model: tidyRdwModel(r.handelsbenaming!) }))
      .filter((c) => matches(c, words));
  });
}

// EPA FuelEconomy: lists models by make and year, so we only ask about makes
// the other sources already found, for two sample years.
async function fromFuelEconomy(tokens: string[], makes: string[]): Promise<Candidate[]> {
  if (makes.length === 0) return [];
  const out: Candidate[] = [];
  let failures = 0;
  let attempts = 0;
  for (const make of makes.slice(0, 3)) {
    for (const year of [2017, 2021]) {
      attempts++;
      try {
        const json = await cached(`fe:${year}:${make}`, DAY, () =>
          fetchJson(
            `https://www.fueleconomy.gov/ws/rest/vehicle/menu/model?year=${year}&make=${encodeURIComponent(make)}`,
          ),
        );
        const items = json.menuItem ? [].concat(json.menuItem) : [];
        for (const item of items as { text: string }[]) {
          const c = { make, model: String(item.text) };
          if (matches(c, tokens)) out.push(c);
        }
      } catch {
        failures++;
      }
    }
  }
  if (failures === attempts) throw new Error('no response');
  return out;
}

// ---------- merge ----------

// Words that are a trim, badge, drivetrain, fuel or body style and not a different model.
// Search must only ever show "Brand Model": these are stripped from the end of a name.
const VARIANT_WORDS = new Set([
  ...BODY_WORDS,
  // fuel and engine
  'HYBRID', 'PHEV', 'DM-I', 'DMI', 'PLUG-IN', 'MHEV', 'DIESEL', 'PETROL', 'ELECTRIC', 'EV', 'TDI', 'TSI', 'TFSI', 'FSI', 'CDTI', 'HDI', 'DCI', 'CRDI', 'CDI', 'TDCI', 'KOMPRESSOR', 'BLUETEC', 'MULTIJET', 'VTEC', 'GDI', 'T-GDI', 'DTI', 'PURETECH', 'BLUEHDI', 'ECOBOOST', 'TURBO', 'E-TRON',
  // performance badges
  'N', 'M', 'R', 'S', 'ST', 'RS', 'GT', 'GTI', 'GTD', 'GTE', 'GTS', 'GTX', 'AMG', 'CSL', 'COMPETITION', 'PERFORMANCE', 'NISMO', 'ABARTH', 'CUPRA', 'TYPE-R', 'MPOWER',
  // drivetrain
  'AWD', '4WD', '4X4', 'XDRIVE', 'SDRIVE', 'QUATTRO', '4MATIC', 'ALLROAD',
  // trims and editions
  'SE', 'SEL', 'LE', 'LX', 'EX', 'SPORT', 'LINE', 'EDITION', 'LIMITED', 'PREMIUM', 'BASE', 'LONG', 'RANGE', 'MAX', 'LR', 'SR', 'PRO', 'LUXURY', 'ADVANCE', 'ACTIVE',
]);
const isTrimWord = (w: string) =>
  VARIANT_WORDS.has(w.toUpperCase()) || /^\d\.\d[a-z]{0,3}$/i.test(w) || /^\d[a-z]{1,3}$/i.test(w) || /^\d{2}[a-z]{1,2}$/i.test(w) || /^\d{2,3}(kw|kwh|hp|ps)$/i.test(w);

// Sources we trust on their own for a model name. Wikidata, NHTSA and EPA are only believed
// when another source agrees, because they carry many trims, one-offs and motorbikes.
const TRUSTED_ALONE = new Set([SOURCE_NAMES.curated, SOURCE_NAMES.rdw, SOURCE_NAMES.eea]);

// One entry per plain model: "A3 e-tron" and "A3 Sportback" fold into "A3".
// A variant folds into a shorter model of the same make when that model is a whole-word start of it
// (the shorter one comes from the database or from the other results); otherwise trailing variant words are dropped.
function collapseVariants(input: Map<string, Car>): Map<string, Car> {
  // Tidy names first: some sources repeat the make or add junk ("Audi Audi A3", "155221 Golf", "BMW 318i").
  const cars: Car[] = [];
  for (const original of input.values()) {
    const car = { ...original, make: original.make.replace(/\s+motors$/i, '') };
    let model = car.model.trim();
    const makeRe = new RegExp(`^${car.make.replace(/[^a-z0-9 ]/gi, '.')}\\s+`, 'i');
    while (makeRe.test(model) && model.replace(makeRe, '').length > 0) model = model.replace(makeRe, '');
    // Two-word makes: RDW says "Alfa Giulietta" for Alfa Romeo, so drop the first word of the make too.
    const firstWord = car.make.split(' ')[0];
    if (car.make.includes(' ')) {
      const firstRe = new RegExp(`^${firstWord}\\s+`, 'i');
      if (firstRe.test(model) && model.replace(firstRe, '').length > 0) model = model.replace(firstRe, '');
    }
    if (/^\d{5,}\b/.test(model) || /^model$/i.test(model) || model.includes('/') || /^[a-z] \d{3}\b/i.test(model)) continue; // junk
    if (car.make === 'BMW' && /^[1-8]\d{2}[a-z]{0,3}(\s|$)/i.test(model)) model = `${model[0]} Series`; // 318i Cabrio -> 3 Series
    if (car.make === 'Tesla') model = model.replace(/^motors\s+/i, '');
    cars.push({ ...car, model, id: `${squash(car.make)}-${squash(model)}` });
  }
  const baseOf = (car: Car): string => {
    const own = baseModelName(car.make, car.model);
    if (own) return own;
    // Strip trailing trims and badges ("Ioniq 6 N" -> "Ioniq 6"), keeping at least one word.
    const words = car.model.split(' ');
    while (words.length > 1 && /^(AMG|M|RS|GT)$/i.test(words[0])) words.shift(); // leading badge ("AMG C 63")
    // Trailing trims, then trailing 2 to 3 digit numbers that are engine or trim codes ("CLA 180", "Defender 110").
    while (words.length > 1 && (isTrimWord(words[words.length - 1]) || /^\d{2,3}$/.test(words[words.length - 1]) || (/^[a-z]$/i.test(words[words.length - 1]) && /\d/.test(words[words.length - 2]) ))) words.pop();
    // Mercedes letter classes: "C" -> "C-Class".
    if (car.make === 'Mercedes-Benz' && words.length === 1 && /^[A-Z]$/i.test(words[0])) words[0] = `${words[0].toUpperCase()}-Class`;
    const stripped = words.join(' ');
    const lower = stripped.toLowerCase();
    const shorter = cars
      .filter((o) => o !== car && o.make === car.make && lower.startsWith(o.model.toLowerCase() + ' ') && !/^\d+$/.test(lower.slice(o.model.length + 1)))
      .sort((a, b) => a.model.length - b.model.length)[0];
    return shorter ? shorter.model : stripped;
  };

  const out = new Map<string, Car>();
  for (const car of cars) {
    const model = baseOf(car);
    const key = squash(`${car.make} ${model}`);
    const existing = out.get(key);
    if (existing) {
      existing.sources = [...new Set([...(existing.sources ?? []), ...(car.sources ?? [])])];
      if (car.model === model && existing.model !== model) {
        // The plain entry wins (it may carry starter-list details like engine and years).
        out.set(key, { ...car, sources: existing.sources });
      }
    } else {
      out.set(key, car.model === model ? car : { id: `${squash(car.make)}-${squash(model)}`, make: car.make, model, sources: car.sources });
    }
  }
  // Strict final check: only clean "Brand Model" names survive.
  for (const [key, car] of out) {
    const words = car.model.split(' ');
    const clean =
      /^[\p{L}\p{N}][\p{L}\p{N} .-]{0,24}$/u.test(car.model) && // letters, digits, space, dot, hyphen only
      words.length <= 3 &&
      !/^\d+\.\d+/.test(car.model) && // "3.0" is an engine size, not a model
      !(words.length > 1 && words.some((w) => /^\d{3,}$/.test(w))) && // "1300 Cooper", "Special 1100"
      (baseModelName(car.make, car.model) === car.model || !words.some((w, i) => i > 0 && isTrimWord(w))); // no trim left in the middle either (a known model name like "Range Rover Sport" is fine)
    const knownMake = [...MAKES, ...Object.values(ALIASES)].some((m) => m.toLowerCase() === car.make.toLowerCase());
    const known = !!baseModelName(car.make, car.model);
    const believed = known || (car.sources ?? []).some((n) => TRUSTED_ALONE.has(n)) || (car.sources ?? []).length >= 2;
    if (!clean || !believed || !knownMake || /^model$/i.test(car.model)) out.delete(key);
  }
  return out;
}


export async function searchCars(query: string): Promise<SearchResponse> {
  const tokens = (query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 5);
  const reports: SourceReport[] = [];
  const found = new Map<string, Car>();

  function add(source: SourceId, list: Candidate[]) {
    const seen = new Set<string>();
    for (const c of list) {
      const key = squash(`${c.make} ${c.model}`);
      if (seen.has(key)) continue; // one source counts once per car
      seen.add(key);
      const car =
        found.get(key) ??
        ({ id: `${squash(c.make)}-${squash(c.model)}`, make: c.make, model: c.model, sources: [] } as Car);
      car.sources!.push(SOURCE_NAMES[source]);
      found.set(key, car);
    }
    reports.push({ id: source, name: SOURCE_NAMES[source], status: 'ok', count: seen.size });
  }

  async function run(source: SourceId, job: () => Promise<Candidate[]>) {
    try {
      add(source, await job());
    } catch {
      reports.push({ id: source, name: SOURCE_NAMES[source], status: 'failed', count: 0 });
    }
  }

  if (tokens.length > 0) {
    // First round: these sources can answer on their own, in parallel.
    await Promise.all([
      run('curated', () => fromCurated(tokens)),
      run('rdw', () => fromRdw(tokens)),
      run('eea', () => fromEea(tokens)),
      run('wikidata', () => fromWikidata(tokens, query)),
      run('nhtsa', () => fromNhtsa(tokens)),
    ]);
    // Second round: FuelEconomy needs a make, taken from what was found so far.
    const makes = [...new Set([...found.values()].map((c) => c.make))];
    await run('fueleconomy', () => fromFuelEconomy(tokens, makes));
  }

  // Rank by weighted agreement (European sources count more), then by name.
  const score = (c: Car) => c.sources!.reduce((sum, name) => sum + sourceWeight(name), 0);
  for (const car of found.values()) {
    car.sources!.sort((a, b) => sourceWeight(b) - sourceWeight(a));
  }
  // Best matches first: a model name that starts with what was typed ("ion" -> Ioniq 6) comes before
  // cars that only match through the make or a later word. Then source agreement decides.
  const typed = squash(tokens.join(''));
  const tier = (c: Car) => (squash(c.model).startsWith(typed) ? 0 : squash(`${c.make} ${c.model}`).startsWith(typed) ? 1 : 2);
  const results = [...collapseVariants(found).values()]
    .sort(
      (a, b) =>
        tier(a) - tier(b) ||
        score(b) - score(a) ||
        b.sources!.length - a.sources!.length ||
        `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`),
    )
    .slice(0, 25);
  reports.sort((a, b) => ORDER.indexOf(a.id as SourceId) - ORDER.indexOf(b.id as SourceId));

  return { query, fetchedAt: new Date().toISOString(), results, sources: reports };
}
