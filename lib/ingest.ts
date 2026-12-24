import { createHash } from 'node:crypto';
import { feed } from './validation';
export function batch(input: unknown, src = 'approved-feed') {
  const payload = feed.parse(input);
  const run_id = createHash('sha256')
    .update(src + JSON.stringify(payload))
    .digest('hex');
  return { src, run_id, payload };
}
export async function ingest(input: unknown, validate = false) {
  const data = batch(input);
  if (validate) return { validated: data.payload.length };
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) throw Error('Configure a chave de importação no servidor');
  const res = await fetch(url + '/rest/v1/rpc/ingest', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error('Revisão necessária. Lote rejeitado ' + res.status);
  return { added: await res.json(), batch: data.run_id };
}
