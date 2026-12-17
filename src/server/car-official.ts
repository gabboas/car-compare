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

export type OfficialSpecs = {
  make: string;
  model: string;
  fetchedAt: string;
  sampleSize: number;
  kw: number;
  hp: number;
  fuel: string; // most common fuel in the sample, in English
  litresPer100km: number | null;
  co2: number | null; // g/km, combined
  source: string;
};

const FUELS: Record<string, string> = { benzine: 'Petrol', diesel: 'Diesel', elektriciteit: 'Electric', lpg: 'LPG', cng: 'CNG', waterstof: 'Hydrogen' };

const cache = new Map<string, { at: number; value: OfficialSpecs | null }>();

// RDW spells some models differently (e.g. "3-SERIE"), so try a few spellings.
function modelCandidates(model: string): string[] {
  const up = model.toUpperCase();
  const set = new Set([
    up,
    up.replace(/ SERIES$/, '-SERIE'),
    up.replace(/-CLASS$/, '-KLASSE'),
    up.replace(/ /g, ''),
    up.replace(/ /g, '-'),
    up.replace(/-/g, ' '),
  ]);
  return [...set];
}

async function rdw(dataset: string, params: Record<string, string>): Promise<Record<string, string>[]> {
  const url = `${BASE}/${dataset}.json?${new URLSearchParams(params)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`RDW answered HTTP ${res.status}`);
  return (await res.json()) as Record<string, string>[];
}

const esc = (s: string) => s.replace(/'/g, "''");

function median(nums: number[]): number | null {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

export async function officialSpecs(make: string, model: string): Promise<OfficialSpecs | null> {
  const key = `${make}|${model}`.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.value;

  const models = modelCandidates(model).map((m) => `'${esc(m)}'`).join(',');
  const plates = await rdw('m9d7-ebf2', {
    $select: 'kenteken',
    $where: `merk='${esc(make.toUpperCase())}' AND handelsbenaming in(${models}) AND voertuigsoort='Personenauto' AND datum_eerste_toelating>'20150101'`,
    $limit: String(SAMPLE),
  });
  let value: OfficialSpecs | null = null;
  if (plates.length) {
    const list = plates.map((p) => `'${esc(p.kenteken)}'`).join(',');
    const fuel = await rdw('8ys7-d773', {
      $select: 'brandstof_omschrijving,nettomaximumvermogen,brandstofverbruik_gecombineerd,co2_uitstoot_gecombineerd',
      $where: `kenteken in(${list}) AND brandstof_volgnummer='1'`,
      $limit: String(SAMPLE),
    });
    const n = (v?: string) => (v && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);
    const kw = median(fuel.map((f) => n(f.nettomaximumvermogen)).filter((v): v is number => v !== null));
    if (kw) {
      const counts: Record<string, number> = {};
      for (const f of fuel) counts[f.brandstof_omschrijving?.toLowerCase()] = (counts[f.brandstof_omschrijving?.toLowerCase()] ?? 0) + 1;
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
      value = {
        make,
        model,
        fetchedAt: new Date().toISOString(),
        sampleSize: fuel.length,
        kw: Math.round(kw),
        hp: Math.round(kw * 1.341),
        fuel: FUELS[top] ?? top,
        litresPer100km: median(fuel.map((f) => n(f.brandstofverbruik_gecombineerd)).filter((v): v is number => v !== null)),
        co2: median(fuel.map((f) => n(f.co2_uitstoot_gecombineerd)).filter((v): v is number => v !== null)),
        source: 'RDW open data (Netherlands vehicle registry), cars first registered since 2015',
      };
    }
  }
  cache.set(key, { at: Date.now(), value });
  return value;
}
