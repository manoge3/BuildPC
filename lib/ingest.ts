import { createHash } from 'node:crypto';
import { feed } from './validation';
import { prices, sourceId } from './prices';
export function batch(input: unknown, src = 'approved-feed') {
  const payload = feed.parse(input);
  const run_id = createHash('sha256')
    .update(src + JSON.stringify(payload))
    .digest('hex');
  return { src, run_id, payload };
}
async function rpc(name: 'claim_feed' | 'ingest', args: unknown) {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) throw Error('Configure a chave de importação no servidor');
  const res = await fetch(url + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: {
      apikey: key,
      ...(key.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + key }),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
  });
  if (!res.ok) throw Error('Revisão necessária. Operação rejeitada ' + res.status);
  return res.json();
}
export async function reserve(store: string) {
  const result = await rpc('claim_feed', { source_id: sourceId(store) });
  return result === true;
}
export async function ingest(input: unknown, validate = false, allowedStore?: string) {
  const delta = allowedStore || !Array.isArray(input) ? prices(input, allowedStore) : null;
  const data = delta ? batch(delta.products, delta.src) : batch(input);
  if (validate)
    return {
      validated: data.payload.length,
      observations: data.payload.reduce((n, p) => n + p.offers.reduce((a, o) => a + o.points.length, 0), 0),
    };
  return { added: await rpc('ingest', data), batch: data.run_id };
}
