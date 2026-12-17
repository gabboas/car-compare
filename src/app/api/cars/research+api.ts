import { COUNTRIES, DEFAULT_COUNTRY } from '@/data/countries';
import { ResearchError, researchCar } from '@/server/car-research';

// GET /api/cars/research?make=Volkswagen&model=Golf&engine=1.6 TDI&fuel=Diesel&years=2013-2019&country=IE
// Claude searches the web for this car and returns scores, parts prices and sources.
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const get = (k: string, max: number) => (p.get(k) ?? '').trim().slice(0, max);
  const make = get('make', 40);
  const model = get('model', 60);
  if (!make || !model) {
    return Response.json({ error: 'make and model are required', code: 'bad_request' }, { status: 400 });
  }
  const country = COUNTRIES[get('country', 2).toUpperCase()] ?? DEFAULT_COUNTRY;
  const currency = country.currency === '£' ? 'GBP' : 'EUR';

  try {
    const data = await researchCar({
      make,
      model,
      engine: get('engine', 40),
      fuel: get('fuel', 20),
      years: get('years', 20),
      country: { code: country.code, name: country.name, currency },
    });
    return Response.json(data, { headers: { 'Cache-Control': 'public, max-age=3600' } });
  } catch (e) {
    const err = e instanceof ResearchError ? e : new ResearchError('Research failed.', 'failed');
    const status = err.code === 'no_key' ? 503 : err.code === 'limit' ? 429 : 502;
    return Response.json({ error: err.message, code: err.code }, { status });
  }
}
