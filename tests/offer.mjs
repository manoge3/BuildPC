import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
mkdirSync('evidence', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
try {
  const p = await browser.newPage({ viewport: { width: 1320, height: 850 }, locale: 'pt-BR' });
  p.setDefaultTimeout(5500);
  await p.route('**/api/feed', (r) => r.abort());
  await p.route('**/api/sync', (r) => r.fulfill({ json: { user: null } }));
  await p.goto((process.env.TEST_URL ?? 'http://127.0.0.1:4100') + '/?p=produto&id=b550m-a-pro');
  await p.locator('.callout').waitFor();
  assert.equal(await p.locator('.offer').count(), 2);
  await p.locator('.callout').evaluate((e) => e.closest('section').scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(450);
  await p.screenshot({ path: 'evidence/duas-lojas.png' });
  await p.locator('.offer').last().getByRole('button').click();
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem('buildpc-v1')).lists[0].items[0]?.offer === 'terabyte-b550m-a-pro',
  );
  await p.reload();
  const button = p.locator('.offer').first().getByRole('button');
  assert.match(await button.innerText(), /-R\$\s?70,00/);
  await button.click();
  await p.getByRole('button', { name: /Minha Lista/ }).click();
  await p.locator('.entry').waitFor();
  assert.match(await p.locator('.stats').innerText(), /499,99/);
  console.log('PASS - duas lojas, escolha recuperada, diferença de 70 reais e troca confirmada');
} finally {
  await browser.close();
}
