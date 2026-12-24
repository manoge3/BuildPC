import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
const base = JSON.parse(readFileSync('lib/catalog.json', 'utf8'));
const url = process.env.TEST_URL ?? 'http://127.0.0.1:4100';
const result = [];
mkdirSync('evidence', { recursive: true });
for (const engine of process.env.QUICK ? [chromium] : [chromium, firefox, webkit]) {
  const browser = await engine.launch(
      engine === chromium ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {},
    ),
    name = engine.name();
  try {
    const ctx = await browser.newContext({
      hasTouch: true,
      locale: 'pt-BR',
      viewport: { width: 390, height: 844 },
      timezoneId: 'America/Sao_Paulo',
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    const get = (s) => page.getByRole('button', { name: s, exact: true });
    const widths = [320, 360, 390, 430, 768, 1024, 1366, 1440, 1920, 2560];
    async function check(section) {
      for (const width of widths) {
        await page.setViewportSize({ width, height: width < 600 ? 844 : 980 });
        await page.waitForTimeout(45);
        const value = await page.evaluate(() => document.documentElement.scrollWidth);
        assert(value <= width + 1, name + ' ' + section + ': ' + value + 'px at ' + width + 'px');
        if (engine === chromium && [390, 1440].includes(width))
          await page.screenshot({ path: 'evidence/' + section + '-' + width + '.png' });
      }
      await page.setViewportSize({ width: 390, height: 844 });
      if (engine === chromium) {
        const a = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        assert.deepEqual(
          a.violations.map((v) => [v.id, v.nodes[0].target]),
          [],
        );
      }
    }
    page.setDefaultTimeout(5000);
    let rev = 0,
      requests = 0;
    await page.route('**/api/sync', (r) => r.fulfill({ json: { user: null } }));
    await page.route('**/api/feed', (r) => {
      requests++;
      if (rev === -1) return r.abort();
      if (rev === 2 && engine !== webkit) return r.fulfill({ status: 304 });
      const ps = structuredClone(base);
      if (rev === 1 || rev === 2) {
        const item = ps.find((p) => p.id === 'b550m-a-pro');
        item.offers[1].points.push(
          { at: '2026-12-24T19:51:00Z', stock: 'in', pix: 46500, card: 54000 },
          { at: '2026-12-24T19:54:00Z', stock: 'in', pix: 59900, card: 69900 },
        );
      }
      return r.fulfill({ json: ps, headers: { ETag: '"sample' + rev + '"' } });
    });
    await page.goto(url + '/?p=produto&id=b550m-a-pro');
    await page.waitForSelector('main[data-ready=true]');
    await page.getByLabel('Loja acompanhada').selectOption('terabyte-b550m-a-pro');
    await page.getByLabel('Pagamento da meta', { exact: true }).selectOption('card');
    await page.fill('[name=target]', '550');
    await get('Acompanhar preço').tap();
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem('buildpc-v1')).lists[0].items[0]?.pay === 'card',
    );
    await get('Alertas').tap();
    await page.locator('.watch').waitFor();
    await page.waitForTimeout(120);
    await check('alertas');
    await get('Pausar').tap();
    await get('Retomar').tap();
    await page.locator('.watch .btn').getByText('Pausar').or(get('Pausar')).first().waitFor();
    await page.goto(url + '/?p=radar');
    await page.locator('.sourceRow').first().waitFor();
    await check('radar');
    await page.goto(url + '/?p=explorar&cat=mouse');
    await page.getByRole('heading', { name: 'Explorar hardware', exact: true }).waitFor();
    await page.waitForSelector('main[data-ready=true]');
    assert.equal(await page.locator('.tile').count(), 5);
    await check('mouses');
    await page.getByLabel('Preço em mais de uma loja').check();
    assert.equal(await page.locator('.tile').count(), 0);
    await page.getByRole('combobox', { name: 'Categoria', exact: true }).selectOption('');
    assert.equal(await page.locator('.tile').count(), 2);
    await get('Alertas').tap();
    await page.locator('.watch').waitFor();
    rev = -1;
    await get('Verificar agora').tap();
    await page
      .getByText(/Sem conexão. Exibindo/)
      .first()
      .waitFor();
    assert.equal(await page.locator('.event').count(), 0);
    rev = 1;
    await get('Verificar agora').tap();
    await page.locator('.event').waitFor();
    assert.match(await page.locator('.event').innerText(), /540,00/);
    assert.match(await page.locator('.watch').innerText(), /699,00/);
    rev = 2;
    await get('Verificar agora').click();
    await page.getByText('Nenhuma nova coleta na base').waitFor();
    assert.equal(await page.locator('.event').count(), 1);
    await page.getByLabel('Remover alerta').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('buildpc-v1')).alerts.length === 0);
    if (engine === chromium) {
      rev = 0;
      await page.clock.install();
      await page.goto(url + '/?p=alertas');
      await page
        .getByText(/Base consultada às/)
        .first()
        .waitFor();
      const before = requests;
      await page.clock.fastForward(301000);
      await page.waitForTimeout(200);
      assert(requests > before);
    }
    console.log(
      name,
      'PASS',
      widths.length,
      'larguras por tela, cobertura, filtro, alerta de cartão, pausa, reconexão, repetição e remoção',
    );
    result.push({
      name,
      widths,
      views: ['alertas', 'radar', 'mouses'],
      unchanged: engine === webkit ? 200 : 304,
      autoRefresh: engine === chromium ? 'pass' : 'not tested',
      outcome: 'pass',
    });
  } finally {
    await browser.close();
  }
}
writeFileSync('evidence/watch.json', JSON.stringify(result, null, 2));
