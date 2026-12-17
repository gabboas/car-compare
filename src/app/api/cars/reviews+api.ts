import { carReviews } from '@/server/car-reviews';

// GET /api/cars/reviews?make=Volkswagen&model=Golf
// Returns links to reputable reviews plus a short factual summary.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const make = params.get('make')?.trim() ?? '';
  const model = params.get('model')?.trim() ?? '';
  if (!make || !model || make.length > 40 || model.length > 60) {
    return Response.json({ error: 'make and model are required' }, { status: 400 });
  }
  const data = await carReviews(make, model);
  return Response.json(data, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
