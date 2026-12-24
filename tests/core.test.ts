import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import {
  initial,
  base,
  value,
  ranked,
  history,
  totals,
  merge,
  changes,
  search,
  score,
  reconcile,
  type Product,
  type Offer,
  type List,
} from '../lib/core';
import { batch } from '../lib/ingest';
import { state } from '../lib/validation';
import { check, lookup, perFrame } from '../lib/compat';
const offer = (pix: number, freight?: number): Offer => ({
  id: 's-' + pix,
  store: 'Teste',
  url: 'https://example.org/product',
  shipping: freight == null ? undefined : { '*': freight },
  points: [{ pix, at: '2025-01-01T14:00:00Z', stock: 'in' }],
});
const stub = (id: string, pix = 10000, cat = 'gpu', spec: Product['spec'] = {}): Product => ({
  id,
  cat,
  spec,
  brand: 'Teste',
  sku: id,
  model: id,
  variant: 'teste',
  condition: 'Novo',
  offers: [offer(pix)],
});
const item = (id: string) => ({ id, qty: 1, status: 'Quero comprar' });
const list = (...ids: string[]): List => ({ id: 'l', name: 'teste', items: ids.map(item) });
test('Frete muda a ordem e economiza 30 reais', () => {
  const [first, second] = ranked([offer(119900, 8000), offer(124900, 0)]);
  assert.equal(first.price, 124900);
  assert.equal(second.total! - first.total!, 3000);
});
test('Frete e preço desconhecidos ficam pendentes', () => {
  assert.equal(value(offer(100)).total, undefined);
  assert.equal(value(offer(100, 0), 'card').total, undefined);
});
test('Cupom exige código, piso e vigência', () => {
  const a = offer(100, 20);
  a.coupon = { code: 'A', off: 40, until: '2024-02-01T00:00:00Z', min: 100, rule: 'teste' };
  assert.equal(value(a, 'pix', '', 'A', 0).total, 80);
  assert.equal(value(a, 'pix', '', 'B', 0).total, 120);
  assert.equal(value(a, 'pix', '', 'A').total, 120);
  a.coupon.min = 200;
  assert.equal(value(a, 'pix', '', 'A', 0).total, 120);
});
test('Imposto incluído não é cobrado duas vezes', () => {
  const a = offer(10000, 300);
  a.foreign = {
    country: 'Teste',
    from: 'Teste',
    original: 1500,
    rate: 5,
    currency: 'USD',
    included: 2500,
    extra: 0,
    day: '2025-01-01',
    rule: 'Teste',
    source: 'https://example.org',
  };
  assert.equal(value(a).total, 10300);
  delete a.foreign.extra;
  assert.equal(value(a).total, undefined);
});
test('SKU separa família, Super e kit. Repetição vai para revisão', () => {
  const ps = ['rtx-2060', 'rtx-2060-super', 'rtx-2060-kit'].map((id, i) => stub(id, 100 + i));
  assert.equal(batch(ps).payload.length, 3);
  assert.throws(() => batch([...ps, ps[0]]));
  assert.throws(() => batch([{ ...ps[0], offers: [{ ...offer(250), url: 'javascript:alert(1)' }] }]));
  assert.equal(batch(base).payload.length, 16);
});
test('Normalização tolera acentos e separadores', () => {
  assert(search(stub('rtx-2060-super'), 'rtx2060 súper'));
  assert(search(stub('xyz'), 'placas de video'));
});
test('Mínimo diário, mediana, variação, estoque e lacunas', () => {
  const a = stub('a', 110);
  a.offers[0].points.push(
    { at: '2025-01-01T17:00:00Z', stock: 'in', pix: 100 },
    { at: '2025-01-02T17:00:00Z', stock: 'out', pix: 30 },
    { at: '2025-01-04T17:00:00Z', stock: 'in', pix: 80 },
  );
  const h = history(a, 4, 'pix', '', '2025-01-04T18:00:00Z');
  assert.equal(h.k, 2);
  assert.equal(h.mean, 90);
  assert.equal(h.median, 90);
  assert.equal(h.minDay, '2025-01-04');
  assert.equal(h.variation, -20);
  assert.equal(h.rows[1].n, undefined);
});
test('Pagamento registrado, quantidade, poupança e alternativas', () => {
  const l = list('a', 'b', 'c');
  l.saved = 7000;
  l.items[0].qty = 2;
  l.items[0].alternatives = ['c'];
  l.items[1].status = 'Já tenho';
  l.items[2].status = 'Comprei';
  l.items[2].paid = 8000;
  assert.deepEqual(totals(l, [stub('a'), stub('b'), stub('c')]), {
    paid: 8000,
    left: 20000,
    total: 38000,
    save: 13000,
    unknown: 0,
    unpaid: 0,
  });
});
test('Separa mudança de preço de mudança de quantidade', () => {
  assert.deepEqual(changes({ a: { qty: 2, price: 100 } }, { a: { qty: 3, price: 80 } }), {
    market: -40,
    edits: 80,
    missing: 0,
  });
});
test('Mesclagem mantém as duas listas com ids conflitantes', () => {
  const a = initial(),
    b = initial();
  b.lists[0].items = [item('gpu')];
  const s = merge(a, b);
  assert.equal(s.lists.length, 2);
  assert.notEqual(s.lists[1].id, s.active);
  assert(state.safeParse(s).success);
});
test('BIOS pendente, RAM incompatível, cooler com múltiplos encaixes', () => {
  const ps = [
    stub('proc', 100, 'cpu', { BIOS: 3, Socket: 'AM4' }),
    stub('board', 100, 'board', { RAM: 'DDR4' }),
    stub('ram', 100, 'ram', { RAM: 'DDR5' }),
    stub('fan', 100, 'cooler', { Socket: 'AM4,AM5' }),
  ];
  const l = list(...ps.map((p) => p.id)),
    x = check(l, ps);
  assert(x.some((i) => i.type === 'Pendente' && i.text.includes('BIOS')));
  assert(x.some((i) => i.type === 'Incompatível' && i.text.includes('DDR5')));
  assert(!x.some((i) => i.text.includes('fixação')));
  assert(check(l, ps, 1).some((i) => i.type === 'Atualização necessária'));
});
test('Sem cenário não há FPS ou score artificial', () => {
  assert.equal(
    lookup('GeForce RTX 5060', 'CS2', '1080p', 'Desligado', 'DLSS Quality', 'Desligada'),
    undefined,
  );
  assert.equal(
    lookup('GeForce RTX 5060', 'Cyberpunk 2077', '4K', 'Desligado', 'DLSS Quality', 'Desligada'),
    undefined,
  );
  assert.equal(perFrame(40000, 0), undefined);
  assert.equal(perFrame(40000, 20), 2000);
  assert.equal(score(stub('a')).n, null);
});
test('Pausa e reposição sem duplicação', () => {
  const s = initial();
  const it = { ...item('a'), watch: true, paused: true };
  s.lists[0].items = [it];
  const p = stub('a');
  p.offers[0].points[0].stock = 'out';
  const out = reconcile(s, [p]);
  assert.equal(reconcile(out, [stub('a')]).alerts.length, 0);
  it.paused = false;
  const back = reconcile(out, [stub('a')]);
  assert.equal(back.alerts.length, 1);
  assert.equal(reconcile(back, [stub('a')]).alerts.length, 1);
});
test('Integração SQL → importação idempotente → meta única → remoção → RLS entre duas contas', async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);grant usage on schema auth to authenticated; create function auth.uid() returns uuid language sql stable as $$select (current_setting('request.jwt.claims',true)::jsonb->>'sub')::uuid$$;",
    );
    await db.exec(readFileSync('supabase/migrations/001_buildpc.sql', 'utf8'));
    const product = stub('teste', 15000);
    const ingest = async () => {
      const b = batch([product]);
      return (
        await db.query<{ added: number }>('select public.ingest($1,$2,$3::jsonb) as added', [
          b.src,
          b.run_id,
          JSON.stringify(b.payload),
        ])
      ).rows[0].added;
    };
    const rows = async () =>
      (await db.query<{ item: Product }>('select item from public.catalog')).rows.map((x) => x.item);
    assert.equal(await ingest(), 1);
    assert.equal(await ingest(), 0);
    const first = initial();
    first.lists[0].items = [{ ...item('teste'), watch: true, target: 12000 }];
    const leave = reconcile(first, await rows());
    product.offers[0].points = [{ at: '2025-01-02T14:00:00Z', pix: 12000, stock: 'in' }];
    assert.equal(await ingest(), 1);
    assert.equal(await ingest(), 0);
    const next = reconcile(leave, await rows());
    assert.equal(next.alerts.length, 1);
    assert.match(next.alerts[0].msg, /Meta atingida/);
    next.alerts = [];
    assert.equal(reconcile(next, await rows()).alerts.length, 0);
    await db.exec(readFileSync('tests/rls.sql', 'utf8'));
  } finally {
    await db.close();
  }
});
test('Comparação entre lojas usa o mesmo SKU e preserva os prazos do cartão', () => {
  const board = base.find((p) => p.id === 'b550m-a-pro')!;
  assert.equal(board.offers.length, 2);
  assert.equal(ranked(board.offers)[1].price! - ranked(board.offers)[0].price!, 7000);
  const cooler = base.find((p) => p.id === 'r-ag200-bknnmn-g')!;
  assert.deepEqual(
    cooler.offers.map((o) => o.points[0].months),
    [9, 4],
  );
});
