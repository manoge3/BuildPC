import { ingest } from '../../../lib/ingest';
import { fail } from '../../../lib/server';
let last = 0;
export async function GET(r: Request) {
  const { CRON_SECRET, FEED_URL, FEED_TOKEN } = process.env;
  if (!CRON_SECRET || r.headers.get('authorization') !== 'Bearer ' + CRON_SECRET) return fail(401);
  if (!FEED_URL?.startsWith('https://')) return fail(503);
  if (Date.now() - last < 300000) return fail(429);
  last = Date.now();
  for (let i = 0; i < 3; i++)
    try {
      const res = await fetch(FEED_URL, {
        headers: FEED_TOKEN ? { Authorization: 'Bearer ' + FEED_TOKEN } : {},
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(9000),
      });
      if (res.status === 429 || (res.status >= 400 && res.status < 500)) return fail(502);
      if (!res.ok) throw Error();
      const payload = await res.text();
      if (payload.length > 5e6) return fail(413);
      const report = await ingest(JSON.parse(payload));
      console.info('import', report);
      return Response.json(report);
    } catch (e) {
      console.warn('Falha na coleta', i + 1);
      if (e instanceof Error && e.name === 'ZodError') return fail(422);
      if (i < 2) await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
    }
  return fail(502);
}
