import { z } from 'zod';
import { base, type Product, type Offer } from './core';
import { point } from './validation';

const priceFile = z.strictObject({
  format: z.literal('buildpc.prices.v1'),
  store: z.string().trim().min(1).max(120),
  observations: z
    .array(
      z.strictObject({
        offerId: z.string().max(96),
        sku: z.string().max(180),
        url: z.url(),
        point,
      }),
    )
    .min(1)
    .max(10000),
});
export class ReviewNeeded extends Error {}
export function sourceId(store: string) {
  const id = store === 'KaBuM!' ? 'kabum' : store.trim().toLowerCase();
  if (!/^[a-z0-9-]{1,80}$/.test(id)) throw new ReviewNeeded('Loja sem identificação de fonte');
  return 'feed-' + id;
}
// Approved partners supply observations, never product identity, links or store metadata.
export function prices(input: unknown, allowedStore?: string, catalog: Product[] = base) {
  const data = priceFile.parse(input);
  if (allowedStore && data.store !== allowedStore) throw new ReviewNeeded('Fonte diferente da autorizada');
  const index = new Map(catalog.flatMap((p) => p.offers.map((o) => [o.id, { p, o }] as const)));
  const groups = new Map<string, Product>();
  const dedup = new Map<string, string>();
  for (const row of data.observations) {
    const source = index.get(row.offerId);
    if (!source || source.p.sku !== row.sku || source.o.store !== data.store || source.o.url !== row.url)
      throw new ReviewNeeded('Oferta, SKU ou URL em revisão');
    const { o, p } = source;
    if (o.foreign) throw new ReviewNeeded('Envio internacional exige nova validação de impostos e câmbio');
    const key = o.id + '@' + Date.parse(row.point.at),
      value = JSON.stringify(row.point);
    if (dedup.has(key)) {
      if (dedup.get(key) !== value) throw new ReviewNeeded('Preços conflitantes no mesmo horário');
      continue;
    }
    dedup.set(key, value);
    let target = groups.get(p.id);
    if (!target) {
      target = { ...p, offers: [] };
      groups.set(p.id, target);
    }
    let offer: Offer | undefined = target.offers.find((x) => x.id === o.id);
    if (!offer) {
      offer = { ...o, points: [] };
      target.offers.push(offer);
    }
    offer.points.push(row.point);
  }
  const products = [...groups.values()].sort((a, b) => a.id.localeCompare(b.id));
  for (const p of products) {
    p.offers.sort((a, b) => a.id.localeCompare(b.id));
    for (const o of p.offers) o.points.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  }
  return { src: sourceId(data.store), products };
}
