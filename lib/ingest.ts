import { createHash } from 'node:crypto';
import { feed, publicFeed } from './validation';
import { prices } from './prices';
export function batch(input: unknown, src = 'approved-feed') {
  const payload = feed.parse(input);
  const run_id = createHash('sha256')
    .update(src + JSON.stringify(payload))
    .digest('hex');
  return { src, run_id, payload };
}
import { base } from './core';
export function mergePrices(input: unknown) {
  const incoming = publicFeed.parse(Array.isArray(input) ? input : prices(input).products);
  const output = structuredClone(publicFeed.parse(base));
  for (const product of incoming) {
    const p = output.find((row) => row.id === product.id);
    if (!p) {
      output.push(product);
      continue;
    }
    const { offers, ...meta } = product;
    const { offers: existing, ...previous } = p;
    if (JSON.stringify(meta) !== JSON.stringify(previous)) throw Error('Revisar identidade da peça');
    for (const offer of offers) {
      const old = existing.find((o) => o.id === offer.id);
      if (!old) {
        existing.push(offer);
        continue;
      }
      if (old.store !== offer.store || old.url !== offer.url || old.seller !== offer.seller)
        throw Error('Revisar anúncio');
      const points = new Map(old.points.map((pt) => [Date.parse(pt.at), pt]));
      for (const point of offer.points) {
        const key = Date.parse(point.at);
        if (points.has(key) && JSON.stringify(points.get(key)) !== JSON.stringify(point))
          throw Error('Conflito de preço');
        points.set(key, point);
      }
      old.points = [...points.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    }
  }
  return publicFeed.parse(output);
}
export async function ingest(input: unknown, check: boolean) {
  const payload = publicFeed.parse(Array.isArray(input) ? input : prices(input).products);
  const output = mergePrices(input);
  if (!check) {
    const { writeFile, rename } = await import('node:fs/promises');
    const target = 'lib/catalog.json',
      tmp = target + '.' + process.pid + '.tmp';
    await writeFile(tmp, JSON.stringify(output, null, 2) + '\n', { flag: 'wx' });
    await rename(tmp, target);
  }
  return {
    validated: payload.length,
    observations: payload.flatMap((p) => p.offers).reduce((n, o) => n + o.points.length, 0),
  };
}
