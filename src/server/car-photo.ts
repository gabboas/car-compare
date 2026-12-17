// Finds a free photo of a car model: Wikidata knows each model's picture (property P18),
// Wikimedia Commons hosts the file and tells us who took it and under which licence.
// Runs on the server only. Results are cached for 24 hours.

export type CarPhoto = { url: string; page: string; author: string; license: string };

const HEADERS = { 'User-Agent': 'CarVsBanger/0.1 (hobby app; free data)' };
const DAY_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; photo: CarPhoto | null }>();

async function getJson(url: string) {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const stripTags = (s: string) => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

// Lookups run one at a time, so a page with 10 cars does not hammer Wikimedia (it rate-limits busy clients).
let queue: Promise<unknown> = Promise.resolve();
export function carPhoto(make: string, model: string): Promise<CarPhoto | null> {
  const run = queue.then(() => lookup(make, model));
  queue = run.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 300)));
  return run;
}

async function lookup(make: string, model: string): Promise<CarPhoto | null> {
  const key = `${make} ${model}`.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < DAY_MS) return hit.photo;

  const search = await getJson(
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(`${make} ${model}`)}&language=en&type=item&limit=6&format=json&origin=*`,
  );
  const carLike = /car|automobile|vehicle|suv|hatchback|saloon|sedan|estate|crossover|model/i;
  const ids: string[] = (search.search ?? [])
    .filter((r: { description?: string }) => carLike.test(r.description ?? ''))
    .map((r: { id: string }) => r.id);
  if (ids.length === 0) {
    cache.set(key, { at: Date.now(), photo: null });
    return null;
  }

  const entities = await getJson(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=claims&format=json&origin=*`,
  );
  let file: string | undefined;
  for (const id of ids) {
    file = entities.entities?.[id]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    if (file) break;
  }
  if (!file) {
    cache.set(key, { at: Date.now(), photo: null });
    return null;
  }

  const page = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;
  let photo: CarPhoto = {
    url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=480`,
    page,
    author: 'Wikimedia Commons',
    license: '',
  };
  try {
    const info = await getJson(
      `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${file}`)}&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=480&format=json&origin=*`,
    );
    const ii = Object.values(info.query?.pages ?? {}).map((p) => (p as { imageinfo?: unknown[] }).imageinfo?.[0])[0] as
      | { thumburl?: string; extmetadata?: Record<string, { value?: string }> }
      | undefined;
    if (ii?.thumburl) photo.url = ii.thumburl;
    const meta = ii?.extmetadata;
    photo = {
      ...photo,
      author: meta?.Artist?.value ? stripTags(meta.Artist.value).slice(0, 60) : photo.author,
      license: meta?.LicenseShortName?.value ? stripTags(meta.LicenseShortName.value) : '',
    };
  } catch {
    // Commons did not answer: show the basic photo and credit link, but do not cache it so the licence is fetched next time.
    return photo;
  }
  cache.set(key, { at: Date.now(), photo });
  return photo;
}
