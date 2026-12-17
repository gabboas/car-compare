/** Shape of the live research the server returns (see src/server/car-research.ts). */

export type ResearchPart = {
  label: string;
  low: number;
  high: number;
  // A page the price came from, when the research found one.
  url: string | null;
};

export type ResearchSource = { title: string; url: string; usedFor: string };

export type CarResearch = {
  make: string;
  model: string;
  country: string; // ISO code the research was done for
  currency: 'EUR' | 'GBP';
  fetchedAt: string; // ISO date
  model_used: string;
  summary: string;
  hp: number | null;
  kw: number | null;
  parts: ResearchPart[];
  reliability: { score: number; opinion: string; recalls: string[] };
  comfort: { score: number; opinion: string };
  notes: { title: string; text: string }[];
  sources: ResearchSource[];
};

export type ResearchError = { error: string; code: 'no_key' | 'limit' | 'refused' | 'failed' | 'bad_request' };
