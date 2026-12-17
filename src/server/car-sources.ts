/**
 * Looks up car makes and models from several independent online sources,
 * then merges them. A car that many sources agree on is more trustworthy.
 *
 * This file only runs on the server (called from the API route), never in the
 * app itself. That avoids browser CORS problems and keeps one place to fix
 * if a source changes.
 *
 * Sources:
 *   1. Starter list   our own hand-picked list (src/data/cars.ts)
 *   2. NHTSA vPIC     US government vehicle database (free, no key)
 *   3. Wikidata       community knowledge base, free (CC0 data)
 *   4. EEA            EU registrations of new cars in Ireland (free)
 *   5. FuelEconomy    US EPA vehicle list (free)
 *
 * Every source can fail (sites go down for maintenance). A failed source is
 * reported as "failed" and the others still answer.
 */

import { CARS, type Car, type SearchResponse, type SourceReport } from '@/data/cars';

type SourceId = 'curated' | 'nhtsa' | 'wikidata' | 'eea' | 'fueleconomy';
type Candidate = { make: string; model: string };

const SOURCE_NAMES: Record<SourceId, string> = {
  curated: 'Starter list',
  nhtsa: 'NHTSA (US)',
  wikidata: 'Wikidata',
  eea: 'EEA (EU)',
  fueleconomy: 'EPA FuelEconomy (US)',
};

// Makes that are common in Ireland. Used to find the make inside a name
// like "Audi A3" and to ask NHTSA for each make's models.
const MAKES = [
  'Alfa Romeo', 'Audi', 'BMW', 'Citroen', 'Cupra', 'Dacia', 'DS', 'Fiat', 'Ford', 'Honda',
  'Hyundai', 'Jaguar', 'Jeep', 'Kia', 'Land Rover', 'Lexus', 'Mazda', 'Mercedes-Benz', 'MG',
  'MINI', 'Mitsubishi', 'Nissan', 'Opel', 'Peugeot', 'Porsche', 'Renault', 'SEAT', 'Skoda',
  'Smart', 'Subaru', 'Suzuki', 'Tesla', 'Toyota', 'Vauxhall', 'Volkswagen', 'Volvo',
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

const UA = 'CarCompareApp/0.1 (https://github.com/gabboas/car-compare)';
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
      run('nhtsa', () => fromNhtsa(tokens)),
      run('wikidata', () => fromWikidata(tokens, query)),
      run('eea', () => fromEea(tokens)),
    ]);
    // Second round: FuelEconomy needs a make, taken from what was found so far.
    const makes = [...new Set([...found.values()].map((c) => c.make))];
    await run('fueleconomy', () => fromFuelEconomy(tokens, makes));
  }

  const results = [...found.values()]
    .sort(
      (a, b) =>
        b.sources!.length - a.sources!.length ||
        `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`),
    )
    .slice(0, 25);

  return { query, fetchedAt: new Date().toISOString(), results, sources: reports };
}
