import { searchCars } from '@/server/car-sources';

// GET /api/cars/search?q=audi%20a3
// The app calls this instead of contacting the car-data websites itself.
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (q.length < 2 || q.length > 60) {
    return Response.json({ error: 'Type 2 to 60 characters' }, { status: 400 });
  }
  const data = await searchCars(q);
  return Response.json(data, {
    headers: { 'Cache-Control': 'public, max-age=3600' },
  });
}
