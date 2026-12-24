import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { base } from '../lib/core';
import { batch, ingest } from '../lib/ingest';
import { prices, ReviewNeeded } from '../lib/prices';
import { GET } from '../app/api/cron/route';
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
test('A tarefa de coleta falha de forma fechada quando a chave não é enviada', async () => {
  assert.equal((await GET(new Request('http://localhost/api/cron'))).status, 401);
});
test('Uma reserva por loja em cinco minutos, sem acesso para visitante', async () => {
  const db = new PGlite();
  try {
    await db.exec(
      'create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;',
    );
    for (const file of ['001_buildpc', '002_claim_feed'])
      await db.exec(readFileSync('supabase/migrations/' + file + '.sql', 'utf8'));
    const claim = async (src: string) =>
      (await db.query<{ ok: boolean }>('select public.claim_feed($1) as ok', [src])).rows[0].ok;
    await db.exec('set role anon');
    await assert.rejects(claim('feed-a'));
    await db.exec('reset role;set role service_role');
    assert.equal(await claim('feed-a'), true);
    assert.equal(await claim('feed-a'), false);
    assert.equal(await claim('feed-b'), true);
    await db.exec("update public.sources set updated_at=now()-interval '6 minutes' where id='feed-a'");
    assert.equal(await claim('feed-a'), true);
  } finally {
    await db.close();
  }
});
