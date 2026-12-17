import { carPhoto } from '@/server/car-photo';

// GET /api/cars/photo?make=Volkswagen&model=Golf
// A free photo (Wikimedia Commons) of the car model, with author and licence. data is null if none was found.
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const make = (p.get('make') ?? '').trim().slice(0, 40);
  const model = (p.get('model') ?? '').trim().slice(0, 60);
  if (!make || !model) return Response.json({ error: 'make and model are required' }, { status: 400 });
  try {
    const data = await carPhoto(make, model);
    return Response.json({ data }, { headers: { 'Cache-Control': 'public, max-age=86400' } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'photo lookup failed' }, { status: 502 });
  }
}
