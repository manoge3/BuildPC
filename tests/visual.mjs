import { chromium, firefox, webkit } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const url = process.env.TEST_URL ?? 'http://127.0.0.1:4100';
const sizes = [
  [320, 568],
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [844, 390],
];
const report = [],
  errors = [];
mkdirSync('evidence', { recursive: true });
for (const engine of process.env.QUICK ? [chromium] : [chromium, firefox, webkit]) {
  const name = engine.name();
  const browser = await engine.launch(
      engine === chromium ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {},
    ),
    ctx = await browser.newContext({
      hasTouch: true,
      locale: 'pt-BR',
      timezoneId: 'America/Sao_Paulo',
      reducedMotion: 'reduce',
    });
  const p = await ctx.newPage();
  p.setDefaultTimeout(5500);
  const click = (t) => p.getByRole('button', { name: t, exact: true }).first().click();
  const snap = async (t) => {
    if (engine === chromium) await p.screenshot({ path: 'evidence/' + t + '.png', animations: 'disabled' });
  };
  const check = async (label) => {
    const width = await p.evaluate(() => [
      document.documentElement.clientWidth,
      document.documentElement.scrollWidth,
    ]);
    if (width[1] > width[0] + 1) errors.push([name, label, width]);
  };
  const audit = async (label) => {
    if (engine !== chromium) return;
    const a = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    if (a.violations.length)
      errors.push([label, 'axe', a.violations.map((v) => [v.id, v.nodes.map((n) => n.target).slice(0, 3)])]);
  };
  p.on('pageerror', (err) => errors.push([name, err.message.slice(0, 140)]));
  await p.route('**/api/feed', (route) => route.abort());
  await p.route('**/api/sync', (route) => route.fulfill({ json: { user: null } }));
  const run = { name, widths: [], flows: [] };
  try {
    await p.goto(url);
    await p.waitForSelector('text=Consulta salva', { timeout: 10000 });
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(75);
      await check('home' + width);
      if (name === 'chromium') await snap('home-' + width);
      run.widths.push(width);
    }
    run.flows.push('falha de API', 'paisagem');
    await p.setViewportSize({ width: 390, height: 844 });
    await audit('início');
    await p.keyboard.press('Control+k');
    await p.waitForSelector('#query:focus');
    assert(await p.locator('#query').evaluate((el) => el === document.activeElement));
    await p.keyboard.type('rtx5060');
    await p.getByRole('option').first().waitFor();
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    await p.getByText('Histórico de preço').waitFor();
    await check('produto');
    await snap('produto');
    await audit('produto');
    await p.locator('input[name=target]').fill('2100');
    await click('Acompanhar preço');
    await p.getByText('Acompanhamento salvo').waitFor();
    await p.waitForFunction(
      () => JSON.parse(localStorage.getItem('buildpc-v1')).lists[0].items[0]?.target === 210000,
    );
    await p.reload();
    await p
      .getByText(/acima da meta/)
      .first()
      .waitFor();
    await click('Abrir minha lista');
    await p.locator('label').filter({ hasText: 'Orçamento de compras' }).locator('input').fill('3000');
    await p.keyboard.press('Tab');
    await check('lista');
    await snap('lista');
    await click('Pausar alertas');
    await click('Retomar alertas');
    await click('Cancelar alertas');
    await click('Ativar alertas');
    await click('Verificar montagem');
    await p.getByText('Compatibilidade', { exact: true }).waitFor();
    await check('montagem');
    await click('Abrir FPS Lab');
    await p
      .getByText(/Sem benchmark/)
      .first()
      .waitFor();
    await check('lab');
    await snap('fps-lab');
    await p.getByRole('combobox', { name: 'Jogo', exact: true }).selectOption('CS2');
    await p.getByText('Outros cenários medidos', { exact: false }).waitFor();
    run.flows.push('teclado', 'meta', 'retorno', 'lista', 'alertas', 'montador', 'FPS');
    await click('Explorar');
    await p.getByRole('combobox', { name: 'Categoria', exact: true }).selectOption('gpu');
    await p.getByRole('button', { name: /Comparar Galax/ }).tap();
    await p.getByRole('button', { name: /Comparar ASRock/ }).tap();
    await click('Comparar 2');
    await p.getByText('Mostrar apenas diferenças').click();
    await check('comparar');
    await snap('comparacao');
    await click('Voltar');
    await p.waitForSelector('#query');
    assert.equal(await p.getByRole('combobox', { name: 'Categoria', exact: true }).inputValue(), 'gpu');
    await p.setViewportSize({ width: 320, height: 568 });
    await check('explorar');
    run.flows.push('toque', 'comparação', 'filtro ao voltar');
    await p.goto(url + '/?demo=1&p=produto&id=demo-0');
    await p.getByText('Histórico de preço').waitFor();
    await click('365d');
    await p.locator('.chart svg').tap();
    await p.getByLabel('Pagamento', { exact: true }).selectOption('card');
    await p.getByText('Tabela de preços por dia').click();
    assert.equal(await p.locator('tbody tr').count(), 365);
    await check('demo');
    await p.getByText('Tabela de preços por dia').click();
    await p
      .getByText(/TESTE ·/)
      .first()
      .click();
    await p.getByLabel('CEP para frete').fill('01001000');
    await p.setViewportSize({ width: 1366, height: 815 });
    await p.locator('.chart').scrollIntoViewIfNeeded();
    await snap('historico-demo');
    await click('90d');
    await click('Minha Lista');
    assert.equal(await p.locator('.entry').count(), 0);
    run.flows.push('histórico', 'cupom', 'CEP', 'isolamento demo');
    await p.goto(url + '/?p=explorar');
    await p.waitForSelector('#query');
    await p.setViewportSize({ width: 683, height: 384 });
    await p.evaluate(() => {
      document.body.style.zoom = '200%';
    });
    await check('zoom 200%');
    run.flows.push('zoom CSS 200%');
    await p.unroute('**/api/feed');
    await p.route('**/api/feed', async (route) => {
      await new Promise((r) => setTimeout(r, 1200));
      await route.fulfill({ status: 503, json: {} }).catch(() => {});
    });
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.locator('#query').fill('ryzen');
    await p.waitForSelector('text=Consulta salva');
    assert.equal(await p.locator('#query').inputValue(), 'ryzen');
    run.flows.push('API lenta');
  } catch (e) {
    errors.push([name, e.stack?.slice(0, 580)]);
    await p.screenshot({ path: 'evidence/error-' + name + '.png' });
  }
  report.push(run);
  console.log(name, run.flows.length, errors.slice(-2));
  await browser.close();
}
writeFileSync('evidence/e2e.json', JSON.stringify({ report, errors }, null, 2));
if (errors.length) process.exitCode = 1;
