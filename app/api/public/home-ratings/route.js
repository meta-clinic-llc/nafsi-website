import { getTherapists } from '../../../../lib/therapist-upstream.mjs';
import { loadTherapistDirectory } from '../../../../lib/therapist-directory.mjs';
import { lookupHomeRatings, parseIds } from '../../../../lib/home-ratings.mjs';

export const runtime = 'nodejs';
export async function GET(request) {
  const ids = parseIds(new URL(request.url).searchParams.get('ids'));
  if (!ids) return Response.json({ message: 'Invalid therapist IDs.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  try {
    const ratings = await lookupHomeRatings(ids, page => loadTherapistDirectory({ page, size: 20, get: getTherapists }));
    return Response.json({ ratings }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ message: 'Ratings are temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
