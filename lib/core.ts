import catalog from './catalog.json';
export const categories: Record<string, string> = {
  gpu: 'Placas de vídeo',
  cpu: 'Processadores',
  ram: 'Memória RAM',
  ssd: 'SSDs',
  monitor: 'Monitores',
  headset: 'Headsets',
  board: 'Placas-mãe',
  hd: 'HDs',
  psu: 'Fontes',
  box: 'Gabinetes',
  cooler: 'Refrigeração',
  keyboard: 'Teclados',
  mouse: 'Mouses',
  mic: 'Microfones',
  cam: 'Webcams',
  pad: 'Controles',
  audio: 'Áudio',
  desk: 'Mobiliário',
  other: 'Acessórios',
};
export type Pay = 'pix' | 'card';
export type Point = {
  at: string;
  pix?: number;
  card?: number;
  months?: number;
  part?: number;
  stock: string;
};
export type Offer = {
  id: string;
  store: string;
  url?: string;
  seller?: string;
  reputation?: string;
  returns?: string;
  shipping?: Record<string, number>;
  coupon?: { code: string; off: number; min: number; until: string; rule: string };
  foreign?: {
    country: string;
    from: string;
    currency: string;
    original: number;
    rate: number;
    day: string;
    included: number;
    extra?: number;
    rule: string;
    source: string;
  };
  points: Point[];
};
export type Product = {
  id: string;
  cat: string;
  brand: string;
  model: string;
  variant: string;
  sku: string;
  condition: string;
  warranty?: number;
  spec: Record<string, string | number>;
  offers: Offer[];
  evidence?: Partial<Record<Criterion, number>>;
};
export const base: Product[] = catalog as unknown as Product[];
export const brl = (n?: number | null) =>
  n == null ? 'Sem preço' : (n / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const delta = (n: number) => (n > 0 ? '+' : '') + brl(n);
export const day = (d: string) => new Date(new Date(d).getTime() - 10800000).toISOString().slice(0, 10);
export const local = (d: string) => d.split('-').reverse().join('/');
export const stamp = (d: string) =>
  new Date(d).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  }) + ' BRT';
export const title = (p: Product) => [p.brand, p.model, p.variant].join(' ');
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
export function search(p: Product, q: string) {
  const v = norm([title(p), categories[p.cat], p.cat, p.sku, ...Object.values(p.spec)].join(' '));
  return q
    .trim()
    .split(/\s+/)
    .every((w) => v.includes(norm(w)));
}
export function latest(o: Offer) {
  return o.points.at(-1)!;
}
export function value(o: Offer, pay: Pay = 'pix', cep = '', coupon = '', now = Date.now()) {
  const a = latest(o),
    base = a.stock === 'out' ? undefined : a[pay],
    c = o.coupon;
  const off =
    base != null && c && coupon === c.code && Date.parse(c.until) >= now && base >= c.min
      ? Math.min(base, c.off)
      : 0;
  const freight = o.shipping?.[cep.replace(/\D/g, '')] ?? o.shipping?.['*'];
  const price = base == null ? undefined : base - off,
    extra = o.foreign ? o.foreign.extra : 0;
  return {
    price,
    off,
    freight,
    extra,
    total: price != null && freight != null && extra != null ? price + freight + extra : undefined,
  };
}
export function ranked(os: Offer[], pay: Pay = 'pix', cep = '', code = '') {
  return os
    .map((o) => ({ o, ...value(o, pay, cep, code) }))
    .sort(
      (a, b) =>
        (a.total ?? Infinity) - (b.total ?? Infinity) || (a.price ?? Infinity) - (b.price ?? Infinity),
    );
}
export const quote = (p?: Product, oid?: string, pay: Pay = 'pix') =>
  p
    ? ranked(
        p.offers.filter((o) => !oid || o.id === oid),
        pay,
      )
        .map((r) => r.price)
        .filter((n): n is number => n != null)
        .sort((a, b) => a - b)[0]
    : undefined;
export const updated = (ps: Product[]) =>
  ps.flatMap((p) => p.offers.map((o) => latest(o).at)).sort((a, b) => Date.parse(b) - Date.parse(a))[0];
export function history(
  p: Product,
  days: number,
  pay: Pay = 'pix',
  store = '',
  now = new Date().toISOString(),
) {
  const start = Date.parse(day(now)) - 86400000 * (days - 1);
  const prices = new Map<string, number>();
  for (const o of p.offers)
    if (!store || o.store === store)
      for (const point of o.points) {
        const d = day(point.at),
          n = point[pay];
        if (
          n != null &&
          point.stock !== 'out' &&
          Date.parse(d) >= start &&
          Date.parse(point.at) <= Date.parse(now)
        )
          prices.set(d, Math.min(prices.get(d) ?? Infinity, n));
      }
  const rows = Array.from({ length: days }, (_, i) => {
    const date = new Date(start + i * 86400000).toISOString().slice(0, 10);
    return { date, n: prices.get(date), i };
  });
  const valid = rows.flatMap((r) => (r.n == null ? [] : [{ ...r, n: r.n }]));
  const vs = valid.map((r) => r.n).sort((a, b) => a - b),
    k = vs.length;
  const median = k ? Math.round((vs[Math.floor(k / 2)] + vs[Math.floor((k - 1) / 2)]) / 2) : undefined;
  const mean = k ? Math.round(vs.reduce((a, b) => a + b) / k) : undefined;
  const variation = k > 1 ? (100 * (valid[k - 1].n - valid[0].n)) / valid[0].n : undefined;
  return {
    rows,
    valid,
    median,
    mean,
    variation,
    min: vs[0],
    max: vs[k - 1],
    minDay: valid.find((r) => r.n === vs[0])?.date,
    k,
  };
}
export type Item = {
  id: string;
  status: string;
  qty: number;
  paid?: number;
  priority?: string;
  target?: number;
  watch?: boolean;
  paused?: boolean;
  drop?: number;
  offer?: string;
  pay?: Pay;
  alternatives?: string[];
};
export type List = { id: string; name: string; budget?: number; saved?: number; items: Item[] };
export type Snapshot = Record<
  string,
  { qty: number; price?: number; stock?: boolean; offer?: string; pay?: Pay }
>;
export type Notice = { key: string; msg: string; at: string; id: string; list: string };
export type State = { lists: List[]; active: string; prior: Record<string, Snapshot>; alerts: Notice[] };
export function initial(): State {
  return {
    lists: [{ id: 'primeiro', name: 'Meu primeiro PC', items: [] }],
    active: 'primeiro',
    prior: {},
    alerts: [],
  };
}
export function snapshot(list: List, ps: Product[]): Snapshot {
  const out: Snapshot = {};
  for (const i of list.items) {
    const p = ps.find((p) => p.id === i.id),
      os = p?.offers.filter((o) => !i.offer || i.offer === o.id) ?? [];
    out[i.id] = {
      qty: i.qty,
      price: quote(p, i.offer, i.pay),
      offer: i.offer,
      pay: i.pay,
      stock: os.some((o) => latest(o).stock === 'in')
        ? true
        : os.length && os.every((o) => latest(o).stock === 'out')
          ? false
          : undefined,
    };
  }
  return out;
}
export function changes(old: Snapshot, cur: Snapshot) {
  let market = 0,
    edits = 0,
    missing = 0;
  for (const id of new Set([...Object.keys(old), ...Object.keys(cur)])) {
    const a = old[id],
      b = cur[id];
    if ((a && a.price == null) || (b && b.price == null)) {
      missing++;
      continue;
    }
    const common =
      a && b && a.offer === b.offer && (a.pay ?? 'pix') === (b.pay ?? 'pix') ? Math.min(a.qty, b.qty) : 0;
    market += common * ((b?.price ?? 0) - (a?.price ?? 0));
    edits += ((b?.qty ?? 0) - common) * (b?.price ?? 0) - ((a?.qty ?? 0) - common) * (a?.price ?? 0);
  }
  return { market, edits, missing };
}
export function totals(list: List, ps: Product[]) {
  let paid = 0,
    left = 0,
    owned = 0,
    unknown = 0,
    unpaid = 0;
  const s = snapshot(list, ps);
  for (const i of list.items) {
    const n = i.status === 'Comprei' ? i.paid : s[i.id].price;
    if (n == null) {
      unknown++;
      if (i.status === 'Quero comprar') unpaid++;
      continue;
    }
    if (i.status === 'Comprei') paid += n * i.qty;
    else if (i.status === 'Já tenho') owned += n * i.qty;
    else left += n * i.qty;
  }
  return {
    paid,
    left,
    total: owned + paid + left,
    save: Math.max(0, left - (list.saved ?? 0)),
    unknown,
    unpaid,
  };
}
export function reconcile(s: State, ps: Product[]): State {
  const alerts = [...s.alerts],
    prior = { ...s.prior };
  for (const l of s.lists) {
    const cur = snapshot(l, ps);
    for (const i of l.items) {
      const a = s.prior[l.id]?.[i.id],
        b = cur[i.id],
        p = ps.find((p) => p.id === i.id);
      if (!p || !a || !i.watch || i.paused || b.price == null || a.offer !== b.offer || a.pay !== b.pay)
        continue;
      const msg =
        i.target && b.price <= i.target && (a.price == null || a.price > i.target)
          ? 'Meta atingida'
          : a.stock === false && b.stock
            ? 'Voltou ao estoque'
            : a.price && b.price <= a.price * (1 - (i.drop ?? 5) / 100)
              ? 'Queda de preço'
              : '';
      const key = [l.id, i.id, updated([p]), msg].join(':');
      if (msg && !alerts.some((a) => a.key === key))
        alerts.unshift({
          key,
          id: i.id,
          list: l.id,
          msg: msg + ' · ' + title(p) + ' por ' + brl(b.price),
          at: updated([p]),
        });
    }
    prior[l.id] = cur;
  }
  return { ...s, alerts: alerts.slice(0, 100), prior };
}
export function merge(remote: State, guest: State): State {
  const out = structuredClone(remote);
  for (const l of guest.lists) {
    if (
      (!l.items.length && !l.budget && !l.saved) ||
      out.lists.some((x) => JSON.stringify(x) === JSON.stringify(l))
    )
      continue;
    const id = out.lists.some((x) => x.id === l.id) ? crypto.randomUUID() : l.id;
    out.lists.push({ ...l, id, name: l.name + (id === l.id ? '' : ' (local)') });
    if (guest.prior[l.id]) out.prior[id] = guest.prior[l.id];
    out.alerts.push(...guest.alerts.filter((a) => a.list === l.id).map((a) => ({ ...a, list: id })));
  }
  return out;
}
export const weights = {
  preço: 30,
  desempenho: 30,
  construção: 15,
  garantia: 10,
  suporte: 10,
  avaliações: 5,
};
type Criterion = keyof typeof weights;
export function score(p: Product) {
  const w =
    p.cat === 'monitor'
      ? { ...weights, preço: 25, construção: 20 }
      : p.cat === 'headset'
        ? { ...weights, desempenho: 20, construção: 25 }
        : weights;
  let coverage = 0,
    sum = 0;
  for (const k of Object.keys(w) as Criterion[]) {
    const n = p.evidence?.[k];
    if (n != null) {
      coverage += w[k];
      sum += n * w[k];
    }
  }
  return { w, coverage, n: coverage === 100 ? Math.round(sum / 100) : null };
}
