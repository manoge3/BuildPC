import { initial, type State, type Product, type List, type Item } from './core';
import { state, localState } from './validation';

export function restore(raw: string | null, demo = false): State {
  if (!raw) return initial();
  const s = (demo ? localState : state).parse(JSON.parse(raw));
  if (
    new Set(s.lists.map((l) => l.id)).size !== s.lists.length ||
    s.lists.some((l) => new Set(l.items.map((i) => i.id)).size !== l.items.length)
  )
    throw Error('Listas duplicadas');
  return s;
}
export function readState(key: string): State {
  try {
    const raw = localStorage.getItem(key);
    try {
      return restore(raw, key.endsWith('-demo'));
    } catch {
      if (raw) localStorage.setItem(key + '-recuperar', raw);
      return initial();
    }
  } catch {
    return initial();
  }
}
export function parseShare(text: string, ps: Product[]): Item[] {
  if (!text || text.length > 3000) return [];
  const seen = new Set<string>();
  const items: Item[] = [];
  for (const pair of text.split(',')) {
    if (!/^[a-z0-9-]{1,96}:[1-9]\d?$/i.test(pair)) return [];
    const [id, n] = pair.split(':');
    if (seen.has(id) || !ps.some((p) => p.id === id) || items.length >= 40) return [];
    seen.add(id);
    items.push({ id, qty: Number(n), status: 'Quero comprar' });
  }
  return items;
}
export function shareList(list: List) {
  return list.items.map((i) => i.id + ':' + i.qty).join(',');
}
export function getIDs(key: string, session = false): string[] {
  try {
    const raw = JSON.parse((session ? sessionStorage : localStorage).getItem(key) ?? '[]');
    return Array.isArray(raw)
      ? raw.filter((id) => typeof id === 'string' && /^[a-z0-9-]{1,96}$/i.test(id)).slice(0, 1000)
      : [];
  } catch {
    return [];
  }
}
