import { officialVersions } from '@/server/car-official';

// GET /api/cars/versions?make=Hyundai&model=Ioniq%206
// The fuel types and engine sizes that really exist for a model (free RDW registry data).
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const make = (p.get('make') ?? '').trim().slice(0, 40);
  const model = (p.get('model') ?? '').trim().slice(0, 60);
  if (!make || !model) return Response.json({ error: 'make and model are required' }, { status: 400 });
  try {
    const data = await officialVersions(make, model);
    return Response.json({ data }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'RDW lookup failed' }, { status: 502 });
  }
}
