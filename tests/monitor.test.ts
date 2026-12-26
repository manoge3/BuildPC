import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initial, base, quote, history, reconcile, type State, type Product, type Point } from '../lib/core';
import { state } from '../lib/validation';
import { readCatalog } from '../lib/catalog-client';
function point(day: number, pix?: number, stock = 'in', card?: number): Point {
  return { at: '2025-08-' + String(day).padStart(2, '0') + 'T13:12:00Z', pix, card, stock };
}
function product(points: Point[], other?: Point[]): Product {
  const p: Product = {
    ...base[0],
    offers: [{ id: 'shop-a', store: 'Pichau', url: 'https://www.pichau.com.br/a', points }],
  };
  if (other)
    p.offers.push({
      id: 'shop-b',
      store: 'TerabyteShop',
      url: 'https://www.terabyteshop.com.br/b',
      points: other,
    });
  return p;
}
function watch(p: Product, settings: Partial<State['lists'][number]['items'][number]> = {}): State {
  const s = initial();
  s.lists[0].items = [
    { id: p.id, qty: 1, status: 'Quero comprar', watch: true, target: 100000, ...settings },
  ];
  return reconcile(s, [p]);
}
test('Reproduz uma meta atingida temporariamente entre visitas e preserva o último valor', () => {
  const p = product([point(1, 120000)]);
  const s = watch(p);
  p.offers[0].points.push(point(2, 99999), point(3, 120000));
  const next = reconcile(s, [p]);
  assert.equal(next.alerts.length, 1);
  assert.equal(next.alerts[0].reason, 'Meta atingida');
  assert.equal(next.alerts[0].amount, 99999);
  assert.equal(next.alerts[0].was, 120000);
  assert.equal(next.prior.primeiro[p.id].price, 120000);
  const stored = state.parse(JSON.parse(JSON.stringify(next)));
  assert.equal(reconcile(stored, [p]).alerts.length, 1);
  stored.alerts = [];
  assert.equal(reconcile(stored, [p]).alerts.length, 0);
});
test('Um instante compartilhado por duas lojas gera um único aviso pelo menor preço', () => {
  const p = product([point(1, 120000)], [point(1, 115000)]);
  const s = watch(p);
  p.offers[0].points.push(point(2, 98000));
  p.offers[1].points.push(point(2, 95000));
  const { alerts } = reconcile(s, [p]);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].store, 'TerabyteShop');
  assert.equal(alerts[0].amount, 95000);
});
test('Uma oferta fixada no cartão ignora queda de Pix ou de outra loja', () => {
  const p = product([point(1, 104000, 'in', 115000)], [point(1, 121000, 'in', 130000)]);
  const s = watch(p, { offer: 'shop-a', pay: 'card' });
  p.offers[1].points.push(point(3, 85000, 'in', 89000));
  p.offers[0].points.push(point(2, 91000, 'in', 115000));
  const interim = reconcile(s, [p]);
  assert.equal(interim.alerts.length, 0);
  p.offers[0].points.push(point(4, 91000, 'in', 97000));
  const last = reconcile(interim, [p]);
  assert.equal(last.alerts[0].amount, 97000);
  assert.equal(last.alerts[0].pay, 'card');
});
test('Reposição temporária e queda posterior são preservadas mesmo que a peça esgote novamente', () => {
  const p = product([point(1, undefined, 'out')]);
  const s = watch(p, { target: undefined });
  p.offers[0].points.push(point(2, 150000), point(3, 130000), point(4, undefined, 'out'));
  const result = reconcile(s, [p]);
  assert.deepEqual(
    result.alerts.map((n) => n.reason),
    ['Queda de preço', 'Voltou ao estoque'],
  );
  assert.equal(quote(p), undefined);
});
test('O cursor não regride após atraso ou ausência de cotação', () => {
  const p = product([point(5, 150000)]);
  const s = watch(p);
  for (const ps of [[], [product([point(1, 50000)])]]) {
    const n = reconcile(s, ps);
    assert.deepEqual(n.prior, s.prior);
    assert.equal(n.alerts.length, 0);
  }
});
test('Pausa, peças próprias e compras encerradas não notificam nem acumulam alertas antigos', () => {
  for (const settings of [{ paused: true }, { status: 'Comprei' }, { status: 'Já tenho' }]) {
    const p = product([point(1, 150000)]),
      s = watch(p, settings);
    p.offers[0].points.push(point(2, 90000));
    const next = reconcile(s, [p]);
    assert.equal(next.alerts.length, 0);
    Object.assign(next.lists[0].items[0], { status: 'Quero comprar', paused: false });
    assert.equal(reconcile(next, [p]).alerts.length, 0);
  }
});
test('Revisão condicional respeita 304 e rejeita resposta incompleta ou regressiva', async (t) => {
  const p = product([point(3, 170000)], [point(3, 172000)]);
  const source = { items: [p], tag: '"v1"' };
  const spy = t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    assert.equal(new Headers(init.headers).get('If-None-Match'), source.tag);
    return new Response(null, { status: 304 });
  });
  assert.strictEqual(await readCatalog(source), source);
  spy.mock.mockImplementation(async () => Response.json([product([point(4, 11111)])]));
  await assert.rejects(readCatalog(source), /incompleto/);
  spy.mock.mockImplementation(async () => Response.json([product([point(4, 11111)], [point(2, 55000)])]));
  await assert.rejects(readCatalog(source), /anterior/);
});
test('Mínimo diário não funde garantia, kit ou revisão de switch', () => {
  assert.equal(base.filter((p) => p.model === 'NV3' && p.spec.Capacidade === '1 TB').length, 2);
  assert.equal(new Set(base.filter((p) => p.model === 'Kumara RGB').map((p) => p.sku)).size, 2);
  assert.equal(new Set(base.filter((p) => p.model === 'Fury Beast DDR5').map((p) => p.spec.Kit)).size, 2);
  const p = base.find((p) => p.id === '90-ga41zz-00uanf')!;
  const hist = history(p, 30, 'pix', 'TerabyteShop', '2026-12-24T23:00:00Z');
  assert.equal(hist.k, 0);
});
