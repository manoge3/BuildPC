import { base, type Product, latest } from './core';

export type SyncInfo = { checked?: string; refreshing: boolean; offline: boolean; refresh: () => void };
export type Revision = { items: Product[]; tag?: string };

const order = new Map(base.map((p, i) => [p.id, i]));
export async function readCatalog(previous?: Revision): Promise<Revision> {
  const res = await fetch('/api/feed', {
    signal: AbortSignal.timeout(7000),
    cache: 'no-store',
    headers: previous?.tag ? { 'If-None-Match': previous.tag } : {},
  });
  if (res.status === 304 && previous) return previous;
  if (!res.ok) throw Error('Falha ao atualizar a base');
  const { publicFeed } = await import('./validation');
  const items: Product[] = publicFeed.parse(await res.json());
  if (!Array.isArray(items) || !items.length) throw Error('Lote vazio');
  items.sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
  if (previous) {
    const points = new Map(
      items.flatMap((p) => p.offers.map((o) => [o.id, Date.parse(latest(o).at)] as const)),
    );
    for (const p of previous.items)
      for (const o of p.offers) {
        if (!points.has(o.id) || points.get(o.id)! < Date.parse(latest(o).at))
          throw Error('Lote anterior ou incompleto');
      }
    if (JSON.stringify(items) === JSON.stringify(previous.items)) return previous;
  }
  return { items, tag: res.headers.get('ETag') ?? undefined };
}
