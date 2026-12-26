import { chromium, firefox, webkit } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

// Keep mutation tests on the local build. These calls never include credentials.
const url = 'http://127.0.0.1:4100/';
mkdirSync('evidence', { recursive: true });
const results = [];
for (const [method, endpoint] of [
  ['POST', 'auth'],
  ['PUT', 'sync'],
  ['GET', 'cron'],
]) {
  const response = await fetch(url + 'api/' + endpoint, {
    method,
    headers: { 'Content-Type': 'application/json', origin: url.slice(0, -1) },
    body: method === 'GET' ? undefined : JSON.stringify({ action: 'signup' }),
  });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('set-cookie'), null);
  assert.match(response.headers.get('content-security-policy'), /default-src 'none'/);
  results.push([endpoint, response.status]);
}
const policies = [];
for (let i = 0; i < 2; i++) {
  const r = await fetch(url);
  const csp = r.headers.get('content-security-policy');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
  assert.match(r.headers.get('permissions-policy'), /camera=\(\)/);
  assert.match(r.headers.get('cache-control'), /no-store/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /connect-src 'self'/);
  assert.doesNotMatch(csp, /script-src [^;]*unsafe/);
  const nonce = csp.match(/'nonce-([^']+)'/)[1];
  policies.push(nonce);
  const html = await r.text();
  assert.ok(html.includes('nonce="' + nonce + '"'));
  assert.doesNotMatch(html, /sb_(publishable|secret)_|type="password"/);
}
assert.notEqual(policies[0], policies[1]);
for (const engine of [chromium, firefox, webkit]) {
  const b = await engine.launch(
      engine === chromium ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {},
    ),
    name = engine.name();
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
    const violations = [];
    await ctx.addInitScript(() => {
      window.blocked = [];
      document.addEventListener('securitypolicyviolation', (e) =>
        window.blocked.push(e.effectiveDirective + ' ' + e.blockedURI.slice(0, 60)),
      );
    });
    await ctx.route('**/api/feed', (r) => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', (e) => violations.push(e.message));
    p.on('request', (r) => {
      if (/\/api\/(auth|sync)/.test(r.url())) violations.push('unexpected account request');
    });
    p.setDefaultTimeout(6000);
    await p.goto(url);
    await p.waitForSelector('main[data-ready=true]');
    await p.evaluate(() => document.fonts.ready);
    const btn = (label) => p.getByRole('button', { name: label, exact: true }).first();
    for (const width of [
      320, 360, 375, 390, 430, 600, 720, 721, 768, 844, 920, 980, 1024, 1280, 1440, 1920,
    ]) {
      await p.setViewportSize({ width, height: 900 });
      const h = await p.locator('.cover h1').evaluate((el) => {
        const line = parseFloat(getComputedStyle(el).lineHeight);
        return (el.clientHeight - parseFloat(getComputedStyle(el).paddingTop)) / line;
      });
      assert.ok(h < 2.1, name + ' headline at ' + width + ' has ' + h + ' lines');
    }
    await btn('Montar a placa de vídeo').click();
    await p.waitForTimeout(820);
    assert.equal(await p.locator('.assembly').getAttribute('data-open'), 'false');
    if (engine === chromium) await p.screenshot({ path: 'evidence/montada.png' });
    await btn('Separar as camadas da placa de vídeo').click();
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator('.ledger').getByRole('button', { name: 'Processadores' }).click();
    const prices = p.locator('.ledger');
    await prices.getByRole('button', { name: 'Cartão', exact: true }).click();
    assert.ok(await prices.locator('.credit').first().isVisible());
    await prices
      .getByRole('button', { name: /Salvar AMD/ })
      .first()
      .click();
    await btn('Dados locais').click();
    await p.getByText('Suas listas e metas', { exact: false }).waitFor();
    assert.equal(await p.locator('[type=password],[type=email]').count(), 0);
    if (engine === chromium) {
      await p.screenshot({ path: 'evidence/dados-locais.png' });
      const audit = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      assert.deepEqual(
        audit.violations.map((v) => v.id),
        [],
      );
    }
    const [file] = await Promise.all([p.waitForEvent('download'), btn('Exportar minhas listas').click()]);
    const path = await file.path();
    const expected = await p.evaluate(
      () => JSON.parse(localStorage.getItem('buildpc-v1')).lists[0].items[0].id,
    );
    assert.ok(expected);
    assert.deepEqual(await p.evaluate(() => window.blocked), []);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.waitForSelector('main[data-ready=true]');
    const input = p.locator('[type=file]');
    await input.setInputFiles({
      name: 'invalido.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{}'),
    });
    await p.getByText(/Arquivo incompatível/).waitFor();
    await input.setInputFiles(path);
    await p.getByText('Uma lista importada.').waitFor();
    await btn('Abrir minha lista').click();
    await p.locator('.entry').waitFor();
    await p.reload();
    await p.locator('.entry').waitFor();
    assert.equal(
      await p.evaluate(() => {
        const s = JSON.parse(localStorage.getItem('buildpc-v1'));
        return s.lists.find((l) => l.id === s.active).items[0].id;
      }),
      expected,
    );
    assert.deepEqual(await p.evaluate(() => window.blocked), []);
    assert.deepEqual(violations, []);
    results.push([name, 'layout, assembly, filters, no auth traffic, backup, restore, CSP']);
    console.log(results.at(-1));
  } finally {
    await b.close();
  }
}
writeFileSync('evidence/security.json', JSON.stringify(results, null, 2));
