import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(4500);
  let dropped = false;
  const sample = {
    id: 'test-ui',
    model: 'Placa para teste',
    sku: 'test-ui',
    brand: 'Teste local',
    variant: '8 GB',
    spec: {},
    condition: 'Novo',
    cat: 'gpu',
  };
  const offer = {
    id: 'qa',
    store: 'Teste',
    url: 'https://example.org/',
    points: [{ at: '2025-01-01T14:00:00Z', pix: 150000, stock: 'in' }],
  };
  await p.route('**/api/sync', (r) => r.fulfill({ json: { user: null } }));
  await p.route('**/api/feed', (r) =>
    r.fulfill({
      json: [
        {
          ...sample,
          offers: [
            {
              ...offer,
              points: dropped
                ? [...offer.points, { at: '2025-01-02T14:00:00Z', pix: 120000, stock: 'in' }]
                : offer.points,
            },
          ],
        },
      ],
    }),
  );
  await p.goto((process.env.TEST_URL ?? 'http://127.0.0.1:4100') + '/?p=produto&id=test-ui');
  await p.fill('[name=target]', '1200');
  await p.getByRole('button', { name: 'Acompanhar preço' }).click();
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem('buildpc-v1')).lists[0].items[0]?.target === 120000,
  );
  dropped = true;
  await p.reload();
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('buildpc-v1')).alerts.length === 1);
  await p.reload();
  await p.getByRole('button', { name: 'Alertas', exact: true }).click();
  assert.equal(await p.locator('.line').count(), 1);
  await p.getByLabel('Remover alerta').click();
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('buildpc-v1')).alerts.length === 0);
  await p.reload();
  await p.waitForSelector('text=Nenhuma nova ocorrência');
  assert.equal(await p.locator('.line').count(), 0);
  console.log('PASS - meta após queda, duas visitas, um alerta, remoção persistida');
} finally {
  await b.close();
}
