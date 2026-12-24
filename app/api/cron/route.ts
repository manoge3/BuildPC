import { ingest, reserve } from '../../../lib/ingest';
import { ReviewNeeded } from '../../../lib/prices';
import { fail } from '../../../lib/server';

async function readLimited(res: Response) {
  const reader = res.body?.getReader();
  if (!reader) throw new SyntaxError();
  const decoder = new TextDecoder();
  let size = 0,
    text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > 5000000) {
      await reader.cancel();
      throw new RangeError();
    }
    text += decoder.decode(value, { stream: true });
  }
}
export async function GET(r: Request) {
  const { CRON_SECRET, FEED_URL, FEED_TOKEN, FEED_STORE } = process.env;
  if (!CRON_SECRET || r.headers.get('authorization') !== 'Bearer ' + CRON_SECRET) return fail(401);
  if (!FEED_URL?.startsWith('https://') || !FEED_STORE) return fail(503);
  try {
    if (!(await reserve(FEED_STORE))) return fail(429);
  } catch {
    return fail(503);
  }
  for (let i = 0; i < 3; i++)
    try {
      const res = await fetch(FEED_URL, {
        headers: FEED_TOKEN ? { Authorization: 'Bearer ' + FEED_TOKEN } : {},
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (res.status >= 400 && res.status < 500) return fail(res.status === 429 ? 429 : 502);
      if (!res.ok) throw Error();
      const payload = await readLimited(res);
      const report = await ingest(payload, false, FEED_STORE);
      console.info('Importação', report);
      return Response.json(report, { headers: { 'Cache-Control': 'private,no-store' } });
    } catch (e) {
      console.warn('Falha de importação', i + 1);
      if (
        e instanceof ReviewNeeded ||
        e instanceof SyntaxError ||
        (e instanceof Error && e.name === 'ZodError')
      )
        return fail(422);
      if (e instanceof RangeError) return fail(413);
      if (i < 2) await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
    }
  return fail(502);
}
