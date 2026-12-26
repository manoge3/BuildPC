import { chromium, webkit, firefox } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const url = process.env.TEST_URL ?? 'http://127.0.0.1:4100';
mkdirSync('evidence', { recursive: true });
for (const engine of [chromium, webkit, firefox]) {
  const browser = await engine.launch(
    engine === chromium ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {},
  );
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      locale: 'pt-BR',
      hasTouch: true,
    });
    const errors = [];
    p.setDefaultTimeout(5500);
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('response', (r) => {
      if (r.status() >= 400 && r.url().endsWith('webp')) errors.push(r.url());
    });
    const click = async (name) => p.getByRole('button', { name, exact: true }).first().tap();
    const capture = async (label) => {
      await p.waitForTimeout(100);
      const w = p.viewportSize().width;
      const status = await p.evaluate(() => [
        document.documentElement.scrollWidth,
        ...[...document.querySelectorAll('main img')]
          .filter((x) => x.complete && x.currentSrc && !x.naturalWidth)
          .map((x) => x.src),
      ]);
      if (status[0] > w + 1 || status.length > 1) errors.push([label, w, ...status]);
      if (engine === chromium && [320, 390, 1440].includes(w))
        await p.screenshot({ path: 'evidence/art-' + label + w + '.png', animations: 'disabled' });
    };
    for (const width of [320, 390, 720, 768, 1440]) {
      await p.setViewportSize({ width, height: width === 320 ? 568 : width === 390 ? 844 : 900 });
      await p.goto(url);
      await p.waitForSelector('main[data-ready=true]');
      await capture('gpu');
      await click('CPU');
      await p
        .locator('.scene img')
        .last()
        .evaluate((el) => el.decode());
      await capture('cpu');
      await click('Juntar camadas');
      await p.waitForSelector('.assembly[data-open=false]');
      await click('PC');
      await click('Ver interior');
      await p
        .locator('.scene img')
        .last()
        .evaluate((el) => el.decode());
      await capture('tower');
      await p.goto(url + '/produto/hv-h2002wp');
      await p.waitForSelector('main[data-ready=true]');
      await click('Outro ângulo');
      await p.locator('.zoomArt img').evaluate((el) => el.decode());
      await capture('phones');
      await click('Ampliar ilustração');
      await p.waitForSelector('dialog[open]');
      await p.keyboard.press('Escape');
      await p.waitForSelector('dialog', { state: 'hidden' });
      await p.goto(url + '/produto/56nsn8mddxbo');
      await p.waitForSelector('main[data-ready=true]');
      await click('Montagem');
      await click('CPU');
      await capture('layers');
    }
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.goto(url + '/?p=guias');
    await p.waitForSelector('.lessonArt');
    await click('Avançar passo');
    await p.waitForSelector('.lessonArt img[src="/cpu.webp"]');
    await click('Localização');
    await p.waitForSelector('svg.diagram');
    await click('Peça em foco');
    assert.equal(
      await p.evaluate(() => document.querySelectorAll('.lessonArt img')[0].getAnimations().length),
      0,
    );
    console.log(engine.name(), JSON.stringify(errors));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
