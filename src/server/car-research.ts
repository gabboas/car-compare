/**
 * Live research on a used car, done by Claude with web search.
 *
 * Runs only on the server (called from /api/cars/research), so the API key
 * stays secret. The key is read from the ANTHROPIC_API_KEY environment variable.
 *
 * How it works:
 *   1. We ask Claude to search the web (European sources first) for reviews,
 *      recalls, reliability, comfort and parts prices for this exact car.
 *   2. Claude answers with one JSON object. We check its shape ourselves.
 *   3. We only keep source links that really appeared in the search results,
 *      so a made-up link can never reach the screen.
 *   4. Results are cached for 24 hours per car + country, because each
 *      research run costs a little money.
 */

import Anthropic from '@anthropic-ai/sdk';

import type { CarResearch, ResearchPart, ResearchSource } from '@/data/car-research';

const DAY = 24 * 60 * 60 * 1000;
// Set CLAUDE_MODEL to try a cheaper model (e.g. claude-sonnet-5-5).
const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
// Safety net so a bug or a crawler can't run up the bill. Resets each day.
const DAILY_LIMIT = Number(process.env.RESEARCH_DAILY_LIMIT || 200);

export class ResearchError extends Error {
  constructor(
    message: string,
    public code: 'no_key' | 'limit' | 'refused' | 'failed',
  ) {
    super(message);
  }
}

export type ResearchInput = {
  make: string;
  model: string;
  engine?: string;
  fuel?: string;
  years?: string;
  country: { code: string; name: string; currency: 'EUR' | 'GBP' };
};

const cache = new Map<string, { at: number; value: CarResearch }>();
const inFlight = new Map<string, Promise<CarResearch>>();
let usage = { day: '', count: 0 };

const SYSTEM = `You are a used-car research assistant for people buying a second-hand car.
Search the web for the exact car given and report what reputable sources say.

Source rules:
- Prefer European and local sources (for Ireland: Carzone, Independent.ie Motors, Irish parts shops such as Micks Garage; for Europe: ADAC, Euro NCAP, Autodoc, TÜV reports; then UK: What Car?, Auto Express, Honest John, Which?).
- Use US sources only if nothing European exists.
- Parts prices: find real prices on parts shops for this car, in the requested currency, parts only (no labour). Give a realistic low-high range across aftermarket and OEM.
- Recalls and common faults: use official recall databases or well-known owner-fault sources.
- Write everything in your own words. Never copy sentences from reviews.
- Never invent numbers or links. If you could not find something, say so in plain words and use null for unknown numbers.

Scores are whole numbers from 1 to 10. Reliability must reflect real fault and recall evidence you found. Comfort must reflect ride, noise, seats and space as reviewers report them.

Reply with ONE JSON object and nothing else (no markdown fences), exactly this shape:
{
  "summary": "2-3 sentence plain-language overview for a buyer",
  "hp": number or null,
  "kw": number or null,
  "parts": [ { "label": string, "low": number, "high": number, "url": string or null } ],
  "reliability": { "score": number, "opinion": string, "recalls": [string] },
  "comfort": { "score": number, "opinion": string },
  "notes": [ { "title": string, "text": string } ],
  "sources": [ { "title": string, "url": string, "usedFor": string } ]
}
"parts" must have exactly these 5: Front brake pads, Front brake discs (pair), Tyre (each), Battery, and Clutch kit (or Timing belt kit if the car has no clutch kit; use low 0 and high 0 for a part the car does not have).`;

function userPrompt(i: ResearchInput) {
  const car = [i.make, i.model, i.engine, i.fuel, i.years && `(${i.years})`].filter(Boolean).join(' ');
  return `Research this used car for a buyer in ${i.country.name}: ${car}.
Give parts prices in ${i.country.currency}. Include any recalls and typical faults for these years, plus anything specific to owning it in ${i.country.name}.`;
}

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
}
function text(v: unknown, max = 600): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}
function score(v: unknown): number {
  const n = typeof v === 'number' ? Math.round(v) : NaN;
  return Number.isFinite(n) ? Math.min(10, Math.max(1, n)) : 5;
}

// Pull the JSON object out of the model's answer, even if it added stray words.
function parseJson(raw: string): Record<string, unknown> {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new ResearchError('The research answer had no data in it.', 'failed');
  try {
    return JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    throw new ResearchError('The research answer could not be read.', 'failed');
  }
}

function arr(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : [];
}

function buildResult(
  input: ResearchInput,
  raw: Record<string, unknown>,
  seen: Map<string, string>, // url -> title of every page the search really returned
): CarResearch {
  const verified = (u: unknown) => (typeof u === 'string' && seen.has(u) ? u : null);

  const parts: ResearchPart[] = arr(raw.parts)
    .map((p) => ({ label: text(p.label, 60), low: num(p.low), high: num(p.high), url: verified(p.url) }))
    .filter((p): p is ResearchPart => !!p.label && p.low !== null && p.high !== null)
    .map((p) => ({ ...p, high: Math.max(p.low, p.high) }))
    .slice(0, 8);

  const sources: ResearchSource[] = arr(raw.sources)
    .map((s) => ({ url: verified(s.url), title: text(s.title, 120), usedFor: text(s.usedFor, 160) }))
    .filter((s): s is ResearchSource => !!s.url)
    .map((s) => ({ ...s, title: s.title || seen.get(s.url) || s.url }))
    .slice(0, 10);

  const rel = (raw.reliability ?? {}) as Record<string, unknown>;
  const com = (raw.comfort ?? {}) as Record<string, unknown>;

  return {
    make: input.make,
    model: input.model,
    country: input.country.code,
    currency: input.country.currency,
    fetchedAt: new Date().toISOString(),
    model_used: MODEL,
    summary: text(raw.summary, 700),
    hp: num(raw.hp),
    kw: num(raw.kw),
    parts,
    reliability: {
      score: score(rel.score),
      opinion: text(rel.opinion, 700),
      recalls: Array.isArray(rel.recalls) ? rel.recalls.map((r) => text(r, 200)).filter(Boolean).slice(0, 6) : [],
    },
    comfort: { score: score(com.score), opinion: text(com.opinion, 700) },
    notes: arr(raw.notes)
      .map((n) => ({ title: text(n.title, 60), text: text(n.text, 400) }))
      .filter((n) => n.title && n.text)
      .slice(0, 5),
    sources,
  };
}

async function runResearch(input: ResearchInput): Promise<CarResearch> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new ResearchError('No ANTHROPIC_API_KEY is set on the server.', 'no_key');
  }
  const today = new Date().toISOString().slice(0, 10);
  if (usage.day !== today) usage = { day: today, count: 0 };
  if (usage.count >= DAILY_LIMIT) {
    throw new ResearchError('Daily research limit reached. Try again tomorrow.', 'limit');
  }
  usage.count++;

  const client = new Anthropic(); // reads ANTHROPIC_API_KEY itself
  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: userPrompt(input) }];
  const seen = new Map<string, string>();
  let finalText = '';

  try {
    // A long search can pause; we send it back so it continues (max 4 times).
    for (let turn = 0; turn < 5; turn++) {
      const res = await client.messages.create({
        model: MODEL,
        max_tokens: 16000,
        system: SYSTEM,
        output_config: { effort: 'medium' },
        tools: [
          {
            type: 'web_search_20260318',
            name: 'web_search',
            max_uses: 8,
            user_location: { type: 'approximate', country: input.country.code },
          },
        ],
        messages,
      });

      if (res.stop_reason === 'refusal') {
        throw new ResearchError('The AI declined to research this car.', 'refused');
      }
      for (const block of res.content) {
        if (block.type === 'web_search_tool_result' && Array.isArray(block.content)) {
          for (const r of block.content) seen.set(r.url, r.title ?? r.url);
        }
      }
      if (res.stop_reason === 'pause_turn') {
        messages.push({ role: 'assistant', content: res.content });
        continue;
      }
      finalText = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
      break;
    }
  } catch (e) {
    if (e instanceof ResearchError) throw e;
    if (e instanceof Anthropic.AuthenticationError) {
      throw new ResearchError('The ANTHROPIC_API_KEY on the server was rejected.', 'no_key');
    }
    if (e instanceof Anthropic.RateLimitError) {
      throw new ResearchError('The AI service is busy. Try again in a minute.', 'failed');
    }
    throw new ResearchError(e instanceof Error ? e.message : 'Research failed.', 'failed');
  }

  return buildResult(input, parseJson(finalText), seen);
}

export async function researchCar(input: ResearchInput): Promise<CarResearch> {
  const key = [input.make, input.model, input.engine, input.fuel, input.years, input.country.code]
    .map((s) => (s ?? '').toLowerCase())
    .join('|');
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.value;

  // Two people asking for the same car at once share one research run.
  let pending = inFlight.get(key);
  if (!pending) {
    pending = runResearch(input)
      .then((value) => {
        cache.set(key, { at: Date.now(), value });
        return value;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
  }
  return pending;
}
