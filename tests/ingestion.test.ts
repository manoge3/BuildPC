import { test } from 'node:test';
import assert from 'node:assert/strict';
import { base } from '../lib/core';
import { batch, ingest, mergePrices } from '../lib/ingest';
import { prices, ReviewNeeded } from '../lib/prices';
const p = base[0],
  o = p.offers[0];
const obs = { offerId: o.id, url: o.url, sku: p.sku, point: o.points[0] };
const input = { format: 'buildpc.prices.v1', store: o.store, observations: [obs] };
test('O adaptador de preço reconhece apenas anúncios previamente validados', async () => {
  const a = prices(input);
  assert.equal(a.products[0].id, p.id);
  assert.equal(a.src, 'feed-pichau');
  for (const override of [
    { offerId: 'nao-cadastrado' },
    { sku: 'super' },
    { url: 'https://example.org/item' },
  ]) {
    assert.throws(() => prices({ ...input, observations: [{ ...obs, ...override }] }), ReviewNeeded);
  }
  assert.throws(() => prices(input, 'Outra loja'), ReviewNeeded);
  assert.throws(() => prices({ ...input, observations: [{ ...obs, point: { ...obs.point, pix: -5 } }] }));
  assert.deepEqual(await ingest(input, true), { validated: 1, observations: 1 });
});
test('Lotes incrementais ordenam, removem duplicatas e recusam conflitos', () => {
  const previous = { ...obs, point: { ...obs.point, at: '2025-01-03T12:34:00.000Z' } };
  const data = prices({ ...input, observations: [obs, previous, obs] });
  const same = prices({ ...input, observations: [previous, obs] });
  assert.equal(batch(data.products).run_id, batch(same.products).run_id);
  assert.equal(data.products[0].offers[0].points.length, 2);
  assert.throws(
    () => prices({ ...input, observations: [obs, { ...obs, point: { ...obs.point, pix: 44 } }] }),
    ReviewNeeded,
  );
});
test('Atualização local preserva a série e rejeita alterações conflitantes', () => {
  const first = mergePrices(input);
  assert.deepEqual(mergePrices(first), first);
  assert.throws(() => mergePrices({ ...input, observations: [{ ...obs, point: { ...obs.point, pix: 1 } }] }));
});
