import { feed } from '../../../lib/validation';
import { base, updated } from '../../../lib/core';
import { fail } from '../../../lib/server';

export async function GET() {
  try {
    const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
    const res = await fetch(
      process.env.SUPABASE_URL + '/rest/v1/catalog?select=id,item&order=id.asc&limit=1000',
      { headers: { apikey: key }, signal: AbortSignal.timeout(4500), cache: 'no-store' },
    );
    if (!res.ok) return fail(503);
    const items = feed.parse((await res.json()).map((row: { item: unknown }) => row.item));
    // A delayed replica must not replace a newer verified snapshot or trigger a price alert.
    if (Date.parse(updated(items)) < Date.parse(updated(base))) return fail(503);
    return Response.json(items, {
      headers: { 'Cache-Control': 'public,max-age=0,s-maxage=60,must-revalidate' },
    });
  } catch {
    return fail(503);
  }
}
