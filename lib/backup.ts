import { type List, type Product, type State, snapshot } from './core';
import { state } from './validation';

function signature({ name, items, budget, saved }: List) {
  return JSON.stringify([
    name,
    budget,
    saved,
    items.map((i) =>
      Object.entries(i)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
  ]);
}

// Accept only plans. Prices, old notices and baselines in a file are not trusted.
export function importPlans(current: State, data: unknown, products: Product[]): State {
  const file = state.parse(data);
  const catalog = new Map(products.map((p) => [p.id, p]));
  if (new Set(file.lists.map((l) => l.id)).size !== file.lists.length) throw Error();
  const next = structuredClone(current);
  const signatures = new Set(next.lists.map(signature));
  for (const l of file.lists) {
    if (new Set(l.items.map((i) => i.id)).size !== l.items.length) throw Error();
    for (const item of l.items) {
      const p = catalog.get(item.id);
      if (
        !p ||
        (item.offer && !p.offers.some((o) => o.id === item.offer)) ||
        item.alternatives?.some((id) => !catalog.has(id))
      )
        throw Error();
    }
    const key = signature(l);
    if (signatures.has(key)) continue;
    signatures.add(key);
    const id = crypto.randomUUID();
    const row = { ...l, id };
    next.lists.push(row);
    next.prior[id] = snapshot(row, products);
    if (l.id === file.active) next.active = id;
  }
  if (next.lists.length > 100) throw Error();
  return next;
}
