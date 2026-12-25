import { test } from 'node:test';
import assert from 'node:assert/strict';
import { base, initial, quote } from '../lib/core';
import { importPlans } from '../lib/backup';
import { publicFeed } from '../lib/validation';

test('A vitrine só publica endereços HTTPS das lojas correspondentes', () => {
  assert.ok(publicFeed.safeParse(base).success);
  for (const url of [
    'https://example.org/',
    'https://www.terabyteshop.com.br/',
    'http://www.pichau.com.br/',
    'https://www.pichau.com.br:8443/',
  ]) {
    const items = structuredClone([base[0]]);
    items[0].offers[0].url = url;
    assert.equal(publicFeed.safeParse(items).success, false);
  }
});

test('Importação local preserva listas, recalcula preços e descarta avisos do arquivo', () => {
  const prev = initial(),
    backup = initial(),
    p = base[0];
  backup.lists[0].items.push({ id: p.id, qty: 1, status: 'Quero comprar' });
  backup.prior.primeiro = { [p.id]: { qty: 9, price: 1 } };
  backup.alerts = [
    { key: 'a', id: p.id, list: 'primeiro', msg: 'Exemplo local', at: new Date().toISOString() },
  ];
  const result = importPlans(prev, backup, base);
  assert.deepEqual(prev, initial());
  assert.equal(result.lists.length, 2);
  assert.equal(result.alerts.length, 0);
  assert.equal(result.prior[result.active][p.id].price, quote(p));
  assert.deepEqual(importPlans(result, backup, base), result);
  for (const id of ['demo-1', 'sem-referencia', 'constructor']) {
    backup.lists[0].items[0].id = id;
    assert.throws(() => importPlans(prev, backup, base));
  }
});
import { GET } from '../app/api/feed/route';
test('Catálogo local é de leitura e preserva as ofertas', async () => {
  const result = GET(new Request('http://localhost/api/feed'));
  const products = await result.json();
  assert.deepEqual(products, publicFeed.parse(base));
  assert.equal(products.flatMap((p: (typeof base)[number]) => p.offers).length, 34);
  assert.equal(
    GET(
      new Request('http://localhost/api/feed', { headers: { 'If-None-Match': result.headers.get('etag')! } }),
    ).status,
    304,
  );
});
