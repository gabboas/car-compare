import { officialSpecs } from '@/server/car-official';

// GET /api/cars/official?make=Volkswagen&model=Golf
// Free official power, fuel use and CO2 for a car, from the Dutch registry (RDW).
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const make = (p.get('make') ?? '').trim().slice(0, 40);
  const model = (p.get('model') ?? '').trim().slice(0, 60);
  if (!make || !model) return Response.json({ error: 'make and model are required' }, { status: 400 });
  const fuel = ['Petrol', 'Diesel', 'Hybrid', 'Electric'].find((f) => f === p.get('fuel')) ;
  const litresRaw = Number(p.get('litres'));
  const litres = Number.isFinite(litresRaw) && litresRaw >= 0.6 && litresRaw <= 8 ? litresRaw : undefined;
  try {
    const data = await officialSpecs(make, model, fuel, litres);
    return Response.json({ data }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'RDW lookup failed' }, { status: 502 });
  }
}
