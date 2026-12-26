import catalog from './catalog.json';
export const categories: Record<string, string> = {
  pc: 'PCs prontos',
  fan: 'Ventoinhas',
  mousepad: 'Mousepads',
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
  archive?: boolean;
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
  source?: string;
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
const words = new WeakMap<Product, { line: string; parts: string[] }>();
function indexed(p: Product) {
  const cached = words.get(p);
  if (cached) return cached;
  const raw = [
    title(p),
    categories[p.cat],
    p.sku,
    p.cat,
    p.condition,
    ...Object.entries(p.spec).flat(),
    ...p.offers.map((o) => o.store),
    p.cat === 'pc' ? 'computador desktop pc gamer' : '',
    p.cat === 'board' ? 'placa mae mobo' : '',
    p.cat === 'gpu' ? 'placa de video vga' : '',
    p.cat === 'monitor'
      ? p.spec.Hz +
        'hz ' +
        (p.spec.Resolução === 'Full HD' ? '1080p' : p.spec.Resolução === 'QHD' ? '1440p' : '')
      : '',
    p.cat === 'ram' ? p.spec.GB + 'gb' : '',
    p.cat === 'headset' ? 'fone headset' : '',
  ].join(' ');
  const x = { line: norm(raw), parts: raw.split(/\s+/).map(norm) };
  words.set(p, x);
  return x;
}
function near(a: string, b: string) {
  if (a.length < 4 || /\d/.test(a + b) || Math.abs(a.length - b.length) > 1) return false;
  if (b.length > a.length) return near(b, a);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + (a.length === b.length ? 1 : 0)) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
export function search(p: Product, q: string) {
  let s = q
    .slice(0, 180)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const budget = s.match(/(?:ate|maximo|menos de)\s*(?:r\$\s*)?(\d[\d.]*(?:,\d{1,2})?)/);
  if (budget) {
    if ((quote(p) ?? Infinity) > Math.round(+budget[1].replace(/\./g, '').replace(',', '.') * 100))
      return false;
    s = s.replace(budget[0], '');
  }
  const slots = s.match(/\b(dois|duas|\d+)\s*(?:slots?\s*(?:de\s*)?)?(nvme|m\.2|ram)\b/);
  if (slots) {
    if (Number(p.spec[slots[2] === 'ram' ? 'Slots' : 'NVMe'] || 0) < (Number(slots[1]) || 2)) return false;
    s = s.replace(slots[0], '');
  }
  const x = indexed(p);
  if (/\brtx\s*20[678]0\b/.test(s) && !/\b(super|ti)\b/.test(s) && /\b(super|ti)\b/i.test(p.model))
    return false;
  return s
    .replace(/\b(para|com|em|de|e|da|do)\b/g, ' ')
    .replace(/\bhevit\b/g, 'havit')
    .replace(/\bplaca[\s-]+mae\b/g, 'mobo')
    .replace(/(\d+)\s+hz/g, '$1hz')
    .split(/\s+/)
    .map(norm)
    .every((t) => !t || x.line.includes(t) || x.parts.some((w) => near(t, w)));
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
  { qty: number; price?: number; stock?: boolean; offer?: string; pay?: Pay; observed?: string }
>;
export type Notice = {
  key: string;
  msg: string;
  at: string;
  id: string;
  list: string;
  reason?: string;
  was?: number;
  amount?: number;
  store?: string;
  pay?: Pay;
};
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
      observed: os.map((o) => latest(o).at).sort((x, y) => Date.parse(y) - Date.parse(x))[0],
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
// Each time stamp is a single observation across the eligible stores.
// Carry forward the most recent observation per offer, not a product-wide low.
export function transitions(l: List, i: Item, a: Snapshot[string], p: Product): Notice[] {
  const os = p.offers.filter((o) => !i.offer || o.id === i.offer);
  const pay = i.pay ?? 'pix';
  const seen = a.observed ? Date.parse(a.observed) : undefined;
  const changes = new Map<number, { o: Offer; v: Point }[]>();
  const present = new Map<string, { o: Offer; v: Point }>();
  const alerts: Notice[] = [];
  const end = Math.max(...os.map((o) => Date.parse(latest(o).at)));
  if (!os.length || (seen != null && end < seen)) return alerts;
  for (const o of os) {
    for (const v of o.points) {
      const time = Date.parse(v.at);
      if (seen == null ? time < end : time <= seen) present.set(o.id, { o, v });
      else {
        if (!changes.has(time)) changes.set(time, []);
        changes.get(time)!.push({ o, v });
      }
    }
  }
  // Compatibility with saved snapshots from the first release.
  if (!changes.size && seen === end) changes.set(end, []);
  let before = a.price,
    available = a.stock;
  for (const [time, rows] of [...changes].sort((x, y) => x[0] - y[0])) {
    for (const row of rows) present.set(row.o.id, row);
    const offers = [...present.values()];
    const pick = offers
      .filter((r) => r.v.stock !== 'out' && r.v[pay] != null)
      .sort((x, y) => x.v[pay]! - y.v[pay]!)[0];
    const price = pick?.v[pay];
    const stock = offers.some((x) => x.v.stock === 'in')
      ? true
      : offers.every((x) => x.v.stock === 'out')
        ? false
        : undefined;
    const at = new Date(time).toISOString();
    const reason =
      price != null && i.target && price <= i.target && (before == null || before > i.target)
        ? 'Meta atingida'
        : available === false && stock === true
          ? 'Voltou ao estoque'
          : before && price != null && price * 100 <= before * (100 - (i.drop ?? 5))
            ? 'Queda de preço'
            : '';
    if (reason) {
      const vendor = reason === 'Voltou ao estoque' ? offers.find((x) => x.v.stock === 'in') : pick;
      const amount = vendor?.v[pay];
      const msg = reason + ' · ' + title(p) + (amount != null ? ' por ' + brl(amount) : '');
      alerts.push({
        key: [l.id, i.id, i.offer ?? '*', pay, time, reason].join(':'),
        id: i.id,
        list: l.id,
        msg,
        at,
        was: before,
        amount,
        reason,
        store: vendor?.o.store,
        pay,
      });
    }
    before = price;
    available = stock;
  }
  return alerts;
}
export function reconcile(s: State, ps: Product[]): State {
  const alerts = new Map(s.alerts.map((a) => [a.key, a]));
  const prior: State['prior'] = {};
  const index = new Map(ps.map((p) => [p.id, p]));
  for (const l of s.lists) {
    const cur = snapshot(l, ps);
    for (const i of l.items) {
      const a = s.prior[l.id]?.[i.id],
        b = cur[i.id],
        p = index.get(i.id);
      if (!a || a.offer !== b.offer || (a.pay ?? 'pix') !== (b.pay ?? 'pix')) continue;
      if (!p || !b.observed || (a.observed && Date.parse(b.observed) < Date.parse(a.observed))) {
        cur[i.id] = { ...a, qty: i.qty };
        continue;
      }
      if (!i.watch || i.paused || i.status !== 'Quero comprar') continue;
      for (const notice of transitions(l, i, a, p)) alerts.set(notice.key, notice);
    }
    prior[l.id] = cur;
  }
  return {
    ...s,
    alerts: [...alerts.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 100),
    prior,
  };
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
