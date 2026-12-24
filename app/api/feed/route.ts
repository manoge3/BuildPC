import { feed } from '../../../lib/validation';
import { base, latest } from '../../../lib/core';
import { fail } from '../../../lib/server';

import { createHash } from 'node:crypto';
export async function GET(request: Request) {
  try {
    const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
    const res = await fetch(
      process.env.SUPABASE_URL + '/rest/v1/catalog?select=id,item&order=id.asc&limit=1000',
      { headers: { apikey: key }, signal: AbortSignal.timeout(4500), cache: 'no-store' },
    );
    if (!res.ok) return fail(503);
    const items = feed.parse((await res.json()).map((row: { item: unknown }) => row.item));
    // A delayed replica must not replace a newer verified snapshot or trigger a price alert.
    const index = new Map(
      items.flatMap((p) => p.offers.map((o) => [o.id, Date.parse(latest(o).at)] as const)),
    );
    if (
      base.some((p) => p.offers.some((o) => !index.has(o.id) || index.get(o.id)! < Date.parse(latest(o).at)))
    )
      return fail(503);
    const content = JSON.stringify(items);
    const etag = '"' + createHash('sha256').update(content).digest('base64url') + '"';
    const headers = {
      'Cache-Control': 'public,max-age=0,s-maxage=60,must-revalidate',
      ETag: etag,
      'Content-Type': 'application/json',
    };
    if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
    return new Response(content, { headers });
  } catch {
    return fail(503);
  }
}
