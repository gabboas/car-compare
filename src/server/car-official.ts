/**
 * Free official specs from the Dutch vehicle registry (RDW open data).
 *
 * The RDW registers every car sold in the Netherlands, so it covers most models
 * sold across Europe. We ask for recent cars of one make and model, then work out
 * the typical (median) power, fuel use and CO2 from their official type approval.
 * Runs on the server only. Results are cached for 24 hours.
 *
 * Datasets: m9d7-ebf2 (vehicles) and 8ys7-d773 (fuel, power, CO2). Both free, no key.
 */

const BASE = 'https://opendata.rdw.nl/resource';
const DAY = 24 * 60 * 60 * 1000;
const SAMPLE = 300; // how many recent cars of this model we look at
const VERSION_SAMPLE = 300; // the version lookup looks at more cars so rarer engines show up

export type OfficialSpecs = {
  make: string;
  model: string;
  fetchedAt: string;
  sampleSize: number;
  kw: number; // typical (median)
  hp: number;
  kwRange: [number, number]; // 10th to 90th percentile of the cars found
  hpRange: [number, number];
  fuel: string; // fuel asked for, or the most common one in the sample
  litresPer100km: number | null;
  co2: number | null; // g/km, combined
  source: string;
};


const cache = new Map<string, { at: number; value: OfficialSpecs | null }>();

// RDW spells some models differently (e.g. "3-SERIE"), so try a few spellings.
function modelCandidates(model: string, make = ''): string[] {
  const up = model.toUpperCase();
  // The registry files MINI models under the trim, e.g. "COOPER S COUNTRYMAN" and "COOPER D COUNTRYMAN".
  const mini = make.toUpperCase() === 'MINI' ? ['COOPER', 'COOPER S', 'COOPER D', 'COOPER SD', 'ONE', 'ONE D', 'JOHN COOPER WORKS', 'COOPER SE'].map((t) => `${t} ${up}`) : [];
  const set = new Set([
    ...mini,
    up,
    up.replace(/ SERIES$/, '-SERIE'),
    up.replace(/-CLASS$/, '-KLASSE'),
    up.replace(/ /g, ''),
    up.replace(/ /g, '-'),
    up.replace(/-/g, ' '),
  ]);
  return [...set];
}

async function rdw(dataset: string, params: Record<string, string>, opts: { tries?: number; timeoutMs?: number } = {}): Promise<Record<string, string>[]> {
  const { tries = 2, timeoutMs = 8000 } = opts;
  const url = `${BASE}/${dataset}.json?${new URLSearchParams(params)}`;
  // The open-data server sometimes stalls on one request, so give each one a second chance.
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`RDW answered HTTP ${res.status}`);
      return (await res.json()) as Record<string, string>[];
    } catch (e) {
      if (attempt >= tries) throw e;
    }
  }
}

const esc = (s: string) => s.replace(/'/g, "''");

function percentile(nums: number[], p: number): number | null {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * p))];
}
const median = (nums: number[]) => percentile(nums, 0.5);

// One car's fuel type from its RDW fuel rows: electricity next to petrol/diesel means hybrid.
function kindOf(fuels: string[]): string {
  const f = fuels.map((x) => x?.toLowerCase());
  const electric = f.includes('elektriciteit');
  if (electric && f.length > 1) return 'Hybrid';
  if (electric) return 'Electric';
  if (f.includes('diesel')) return 'Diesel';
  if (f.includes('benzine')) return 'Petrol';
  return 'Other';
}

export async function officialSpecs(make: string, model: string, wantFuel?: string, litres?: number): Promise<OfficialSpecs | null> {
  const key = `${make}|${model}|${wantFuel ?? ''}|${litres ?? ''}`.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.value;

  const models = modelCandidates(model, make).map((m) => `'${esc(m)}'`).join(',');
  const plateRows = await rdw('m9d7-ebf2', {
    $select: 'kenteken,cilinderinhoud',
    $where: `merk='${esc(make.toUpperCase())}' AND handelsbenaming in(${models}) AND voertuigsoort='Personenauto' AND datum_eerste_toelating>'20150101'`,
    $limit: String(SAMPLE),
  });
  // Engine size filter: within 0.1 L of what was asked (1.6 L = 1500 to 1700 cc).
  const plates = plateRows.filter((p) => {
    if (!litres) return true;
    const cc = Number(p.cilinderinhoud);
    return Number.isFinite(cc) && Math.abs(cc - litres * 1000) <= 100;
  });
  let value: OfficialSpecs | null = null;
  if (plates.length) {
    const list = plates.map((p) => `'${esc(p.kenteken)}'`).join(',');
    const rows = await rdw('8ys7-d773', {
      $select: 'kenteken,brandstof_volgnummer,brandstof_omschrijving,nettomaximumvermogen,brandstofverbruik_gecombineerd,co2_uitstoot_gecombineerd',
      $where: `kenteken in(${list})`,
      $limit: String(SAMPLE * 3),
    });
    const byPlate = new Map<string, Record<string, string>[]>();
    for (const r of rows) byPlate.set(r.kenteken, [...(byPlate.get(r.kenteken) ?? []), r]);
    const cars = [...byPlate.values()].map((rs) => ({
      kind: kindOf(rs.map((r) => r.brandstof_omschrijving)),
      main: rs.find((r) => r.brandstof_volgnummer === '1') ?? rs[0],
    }));
    const kinds: Record<string, number> = {};
    for (const c of cars) kinds[c.kind] = (kinds[c.kind] ?? 0) + 1;
    const top = wantFuel || Object.entries(kinds).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    const chosen = cars.filter((c) => c.kind.toLowerCase() === top.toLowerCase()).map((c) => c.main);

    const n = (v?: string) => (v && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);
    const kws = chosen.map((f) => n(f.nettomaximumvermogen)).filter((v): v is number => v !== null);
    const kw = median(kws);
    if (kw) {
      const lo = percentile(kws, 0.1)!;
      const hi = percentile(kws, 0.9)!;
      value = {
        make,
        model,
        fetchedAt: new Date().toISOString(),
        sampleSize: chosen.length,
        kw: Math.round(kw),
        hp: Math.round(kw * 1.341),
        kwRange: [Math.round(lo), Math.round(hi)],
        hpRange: [Math.round(lo * 1.341), Math.round(hi * 1.341)],
        fuel: top,
        litresPer100km: median(chosen.map((f) => n(f.brandstofverbruik_gecombineerd)).filter((v): v is number => v !== null)),
        co2: median(chosen.map((f) => n(f.co2_uitstoot_gecombineerd)).filter((v): v is number => v !== null)),
        source: 'RDW open data (Netherlands vehicle registry), cars first registered since 2015',
      };
    }
  }
  cache.set(key, { at: Date.now(), value });
  return value;
}

export type VersionOptions = {
  make: string;
  model: string;
  fetchedAt: string;
  // Fuels that exist for this model, each with the engine sizes (litres) found for it. Electric has none.
  // years: engine size (as text, e.g. "1.6") -> first and last year of registration found.
  fuels: { fuel: string; litres: number[]; years: Record<string, [number, number]> }[];
};

const versionCache = new Map<string, { at: number; value: VersionOptions | null }>();

/**
 * Which fuel types and engine sizes really exist for a model, from the same RDW sample.
 * A size must show up on at least 2% of the cars (and 2 cars) so one-off oddities are ignored.
 */
export async function officialVersions(make: string, model: string): Promise<VersionOptions | null> {
  const key = `${make}|${model}`.toLowerCase();
  const hit = versionCache.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.value;

  const models = modelCandidates(model, make).map((m) => `'${esc(m)}'`).join(',');
  const where = `merk='${esc(make.toUpperCase())}' AND handelsbenaming in(${models}) AND voertuigsoort='Personenauto' AND datum_eerste_toelating>'20050101'`;
  let plates: Record<string, string>[];
  if (make.toUpperCase() === 'MINI') {
    // MINI trims are separate names in the registry, and a mixed sample is mostly petrol: sample each name on its own
    // so diesel, hybrid and the rarer engines are not missed.
    plates = [];
    const counts = await rdw(
      'm9d7-ebf2',
      { $select: 'handelsbenaming,count(*) as n', $where: where, $group: 'handelsbenaming', $limit: '50' },
      { tries: 2, timeoutMs: 8000 },
    );
    for (const { handelsbenaming: name } of counts.filter((c) => Number(c.n) > 0)) {
      const rows = await rdw(
        'm9d7-ebf2',
        {
          $select: 'kenteken,cilinderinhoud',
          $where: `merk='MINI' AND handelsbenaming='${esc(name)}' AND voertuigsoort='Personenauto' AND datum_eerste_toelating>'20050101'`,
          $limit: '40',
        },
        { tries: 1, timeoutMs: 6000 },
      ).catch(() => []); // a slow name is skipped rather than failing the whole lookup
      plates.push(...rows);
    }
  } else {
    plates = await rdw('m9d7-ebf2', { $select: 'kenteken,cilinderinhoud', $where: where, $limit: String(VERSION_SAMPLE) });
  }
  // Optional extra (years per size): one quick try, skipped if the registry is slow (very common models can be).
  const spanRows = await rdw('m9d7-ebf2', {
    $select: 'cilinderinhoud,min(datum_eerste_toelating) as first,max(datum_eerste_toelating) as last,count(*) as n',
    $where: where,
    $group: 'cilinderinhoud',
    $having: 'count(*) >= 3',
    $limit: '200',
  }, { tries: 1, timeoutMs: 5000 }).catch(() => [] as Record<string, string>[]);
  // The years each engine size was registered in, over every car of the model (not just the sample above).
  // Sizes seen on fewer than 3 cars are ignored as registry noise.
  const spans = new Map<number, [number, number]>();
  for (const r of spanRows) {
    const cc = Number(r.cilinderinhoud);
    if (!Number.isFinite(cc) || cc <= 0) continue;
    const l = Math.round(cc / 100) / 10;
    const from = Number(String(r.first).slice(0, 4));
    const to = Number(String(r.last).slice(0, 4));
    const old = spans.get(l);
    spans.set(l, old ? [Math.min(old[0], from), Math.max(old[1], to)] : [from, to]);
  }
  let value: VersionOptions | null = null;
  if (plates.length) {
    // Ask in batches, one after the other (many parallel requests made RDW time out).
    const rows: Record<string, string>[] = [];
    for (let i = 0; i < plates.length; i += 300) {
      const chunk = plates.slice(i, i + 300);
      rows.push(
        ...(await rdw('8ys7-d773', {
          $select: 'kenteken,brandstof_omschrijving',
          $where: `kenteken in(${chunk.map((p) => `'${esc(p.kenteken)}'`).join(',')})`,
          $limit: String(chunk.length * 3),
        })),
      );
    }
    const fuelsByPlate = new Map<string, string[]>();
    for (const r of rows) fuelsByPlate.set(r.kenteken, [...(fuelsByPlate.get(r.kenteken) ?? []), r.brandstof_omschrijving]);

    const perFuel = new Map<string, Map<number, number>>(); // fuel -> litres -> how many cars
    const total = new Map<string, number>();
    for (const p of plates) {
      const fuels = fuelsByPlate.get(p.kenteken);
      if (!fuels) continue;
      const kind = kindOf(fuels);
      if (kind === 'Other') continue;
      total.set(kind, (total.get(kind) ?? 0) + 1);
      const cc = Number(p.cilinderinhoud);
      if (kind === 'Electric' || !Number.isFinite(cc) || cc <= 0) continue;
      const litres = Math.round(cc / 100) / 10; // 1598 cc -> 1.6 L
      const sizes = perFuel.get(kind) ?? new Map<number, number>();
      sizes.set(litres, (sizes.get(litres) ?? 0) + 1);
      perFuel.set(kind, sizes);
    }
    const fuels = [...total.entries()]
      .filter(([, n]) => n >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([fuel, n]) => {
        const litres = [...(perFuel.get(fuel) ?? new Map<number, number>()).entries()]
          .filter(([, c]) => c >= 2 && c >= n * 0.02)
          .map(([l]) => l)
          .sort((a, b) => a - b);
        const years: Record<string, [number, number]> = {};
        for (const l of litres) years[String(l)] = spans.get(l) ?? [0, 9999];
        return { fuel, litres, years };
      });
    if (fuels.length) value = { make, model, fetchedAt: new Date().toISOString(), fuels };
  }
  versionCache.set(key, { at: Date.now(), value });
  return value;
}
