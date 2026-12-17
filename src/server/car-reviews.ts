/**
 * Finds where to read trustworthy reviews for a car.
 *
 * Runs only on the server (called from /api/cars/reviews).
 *
 * What it does, and what it deliberately does NOT do:
 *   - It builds links to a short list of reputable review sources (European
 *     first). We LINK to reviews, we never copy their text (copyright).
 *   - It fetches a short factual summary of the car from Wikipedia
 *     (free licence, we show the attribution and link).
 *   - Review websites forbid or discourage scraping, so we don't scrape them.
 *     When a source offers a proper API or feed later, add it to REVIEW_SOURCES.
 */

import type { ReviewsResponse, ReviewSource } from '@/data/cars';

const UA = 'CarVsBangerApp/0.1 (https://github.com/gabboas/car-compare)';
const DAY = 24 * 60 * 60 * 1000;

// Reputable sources, in priority order: European and Irish first.
// `site` limits a web search to that one website.
type SourceDef = {
  id: string;
  name: string;
  region: 'Ireland' | 'Europe' | 'UK' | 'Global';
  kind: 'Safety' | 'Expert review' | 'Owner reliability' | 'Running costs';
  site: string;
  why: string;
};

const SOURCES: SourceDef[] = [
  { id: 'euroncap', name: 'Euro NCAP', region: 'Europe', kind: 'Safety', site: 'euroncap.com', why: 'Independent European crash-test body' },
  { id: 'adac', name: 'ADAC', region: 'Europe', kind: 'Owner reliability', site: 'adac.de', why: "Germany's motoring club: breakdown statistics and tests" },
  { id: 'carzone', name: 'Carzone', region: 'Ireland', kind: 'Expert review', site: 'carzone.ie', why: 'Irish car reviews and used-car advice' },
  { id: 'independent', name: 'Independent.ie Motors', region: 'Ireland', kind: 'Expert review', site: 'independent.ie/motoring', why: 'Irish national newspaper motoring section' },
  { id: 'whatcar', name: 'What Car?', region: 'UK', kind: 'Expert review', site: 'whatcar.com', why: 'Long-running UK magazine with independent road tests' },
  { id: 'autoexpress', name: 'Auto Express', region: 'UK', kind: 'Expert review', site: 'autoexpress.co.uk', why: 'UK magazine: reviews and used-car buying advice' },
  { id: 'honestjohn', name: 'Honest John', region: 'UK', kind: 'Owner reliability', site: 'honestjohn.co.uk', why: 'Known common faults and owner-reported problems' },
  { id: 'which', name: 'Which?', region: 'UK', kind: 'Owner reliability', site: 'which.co.uk', why: 'Consumer organisation: large owner satisfaction survey' },
];

function buildLinks(make: string, model: string): ReviewSource[] {
  return SOURCES.map((s) => {
    const q = encodeURIComponent(`site:${s.site} ${make} ${model} review`);
    return {
      id: s.id,
      name: s.name,
      region: s.region,
      kind: s.kind,
      why: s.why,
      url: `https://duckduckgo.com/?q=${q}`,
    };
  });
}

type Summary = { text: string; url: string } | null;

const cache = new Map<string, { at: number; value: ReviewsResponse }>();

async function wikipediaSummary(make: string, model: string): Promise<Summary> {
  const title = encodeURIComponent(`${make} ${model}`.replace(/\s+/g, '_'));
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}?redirect=true`, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Wikipedia answered HTTP ${res.status}`);
  const json = (await res.json()) as {
    type?: string;
    extract?: string;
    content_urls?: { desktop?: { page?: string } };
  };
  if (json.type === 'disambiguation' || !json.extract) return null;
  return { text: json.extract, url: json.content_urls?.desktop?.page ?? '' };
}

export async function carReviews(make: string, model: string): Promise<ReviewsResponse> {
  const key = `${make}|${model}`.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.value;

  let summary: Summary = null;
  let summaryError: string | null = null;
  try {
    summary = await wikipediaSummary(make, model);
  } catch (e) {
    summaryError = e instanceof Error ? e.message : 'unknown error';
  }

  const value: ReviewsResponse = {
    make,
    model,
    fetchedAt: new Date().toISOString(),
    summary: summary ? { text: summary.text, source: 'Wikipedia (CC BY-SA)', url: summary.url } : null,
    summaryError,
    sources: buildLinks(make, model),
  };
  // Only cache good answers, so a temporary failure is retried next time.
  if (!summaryError) cache.set(key, { at: Date.now(), value });
  return value;
}
