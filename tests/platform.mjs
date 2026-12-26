import { chromium, webkit, firefox } from 'playwright';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import AxeBuilder from '@axe-core/playwright';
const base = process.env.TEST_URL || 'http://127.0.0.1:4100';
mkdirSync('evidence', { recursive: true });
for (const engine of process.env.QUICK ? [chromium] : [chromium, firefox, webkit]) {
  const chrome = engine === chromium;
  const browser = await engine.launch(
    chrome
      ? {
          executablePath: process.env.CHROME,
          args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
        }
      : {},
  );
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: 'pt-BR',
      reducedMotion: 'reduce',
    });
    const p = await ctx.newPage(),
      errors = [],
      warnings = [];
    p.setDefaultTimeout(8500);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error') warnings.push(e.text().slice(0, 110));
    });
    const go = async (path) => {
      await p.goto(base + path);
      await p.waitForSelector('main[data-ready=true]');
    };
    const click = (name) => p.getByRole('button', { name, exact: true }).first().click();
    const capture = async (label) => {
      if (chrome) {
        const violations = (
          await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        ).violations;
        if (violations.length) errors.push([label, violations.map((v) => [v.id, v.nodes[0].target])]);
      }
      for (const width of [1440, 1024, 844, 768, 430, 390, 375, 360, 320, 1280]) {
        await p.setViewportSize({ width, height: width < 500 ? 844 : width === 844 ? 390 : 900 });
        await p.waitForTimeout(42);
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 1) errors.push([label, width, overflow]);
        if (chrome && [1440, 390].includes(width))
          await p.screenshot({ path: 'evidence/new-' + label + width + '.png' });
      }
    };
    await go('/');
    await capture('inicio');
    await p.fill('#query', 'hevit h2002d branco e roxo');
    await p.press('#query', 'Enter');
    await p.locator('.tile').first().waitFor();
    assert.equal(await p.locator('.tile').count(), 1);
    await p.locator('.tile button[aria-label^=Favoritar]').click();
    await p.locator('.tileLink').click();
    await p.waitForURL('**/produto/hv-h2002wp');
    await p.reload();
    await p.getByText('Havit H2002D Branco e roxo', { exact: true }).first().waitFor();
    await click('Favoritos');
    await p.locator('.tile').waitFor();
    assert.equal(await p.locator('.tile').count(), 1);
    await go('/?p=pcs');
    assert.equal(await p.locator('.tile').count(), 3);
    await capture('pcs');
    await go('/?p=montar');
    await p.getByText('Começar com uma sugestão').click();
    await p.getByText('Base AM4 · DDR4').first().click();
    await p.getByLabel('Escolher Placas de vídeo').selectOption('56nsn8mddxbo');
    await p.getByLabel('Escolher Gabinetes').selectOption('ca-603b');
    await p.getByLabel('Escolher Fontes').selectOption('cp-9020278-br');
    await p.getByLabel('Escolher SSDs').selectOption('snv3s-1000g');
    await p.getByLabel('Escolher Processadores').selectOption('100-100001015box-br');
    await click('Trocar peça');
    assert.equal(await p.locator('.entry').count(), 7);
    await p.getByText('Incompatível', { exact: true }).first().waitFor();
    await p.evaluate(() => scrollTo(0, 0));
    await capture('montar');
    if (chrome) {
      await click('Explorar em 3D');
      await p.waitForTimeout(1200);
      const cv = p.locator('canvas');
      if (!(await cv.count())) console.log('WebGL unavailable', warnings);
      else {
        await cv.scrollIntoViewIfNeeded();
        await p.locator('.bench').screenshot({ path: 'evidence/new-rig.png' });
        await click('Vista explodida');
        await click('Girar à direita');
        await click('Aproximar');
        await p.waitForTimeout(500);
        await p.locator('.bench').screenshot({ path: 'evidence/new-spread.png' });
        const lost = await cv.evaluate((c) => {
          const ext = c.getContext('webgl2')?.getExtension('WEBGL_lose_context');
          ext?.loseContext();
          return !!ext;
        });
        if (lost) await p.getByText(/O 3D ficou indisponível/).waitFor();
        console.log('WebGL2 render + loss', lost);
      }
    }
    await p.getByText('Organizar, comparar e compartilhar').click();
    await p.locator('details.smart input[type=checkbox]').first().check();
    const url = await p.getByLabel('Link da montagem').inputValue();
    assert(url.startsWith(base + '/?p=lista#') && !url.includes('budget'));
    await go(url.slice(base.length));
    await click('Salvar uma cópia sem alterar meus PCs');
    await p.waitForFunction(() => document.querySelectorAll('.entry').length === 1);
    await go('/?p=guias');
    await p.getByText('Concluir módulo').waitFor();
    await click('Demonstrar');
    await click('Pausar');
    await click('Concluir módulo');
    await click('Próximo');
    await p.reload();
    await p.getByText('1 de 14 módulos concluídos').waitFor();
    await capture('curso');
    await go('/?p=explorar&cat=gpu');
    await p.locator('button.compare').nth(0).click();
    await p.locator('button.compare').nth(1).click();
    await click('Comparar 2');
    await p.reload();
    await p.getByText('Mostrar apenas diferenças').waitFor();
    await capture('comparar');
    console.log(engine.name(), JSON.stringify({ errors, warnings }));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
