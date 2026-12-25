import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
const results = [];
mkdirSync('evidence', { recursive: true });
for (const [width, height] of [
  [390, 844],
  [1440, 900],
])
  for (let n = 0; n < 3; n++) {
    const page = await b.newPage({ viewport: { width, height }, locale: 'pt-BR' });
    await page.addInitScript(() => {
      window.perf = { lcp: null, cls: 0, events: [] };
      new PerformanceObserver((l) => {
        window.perf.lcp = l.getEntries().at(-1).startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => {
        for (let e of l.getEntries()) if (!e.hadRecentInput) window.perf.cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => {
        for (let e of l.getEntries()) if (e.interactionId) window.perf.events.push(e.duration);
      }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
    });
    await page.goto(process.env.TEST_URL ?? 'http://127.0.0.1:4100/');
    await page.waitForTimeout(1200);
    const bytes = await page.evaluate(() =>
      performance.getEntriesByType('resource').reduce((a, b) => a + b.transferSize, 0),
    );
    await page.locator('#query').click();
    await page.keyboard.type('ryzen', { delay: 70 });
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.photo');
    await page.waitForTimeout(500);
    const m = await page.evaluate(() => window.perf);
    results.push({
      width,
      bytes,
      lcpMs: m.lcp,
      cls: m.cls,
      eventMaxMs: m.events.length ? Math.max(...m.events) : null,
    });
    await page.close();
  }
writeFileSync('evidence/perf.json', JSON.stringify(results, null, 2));
console.log(results);
await b.close();
for (const run of results) {
  assert.ok(run.cls <= 0.1, 'Mudança de layout excessiva a ' + run.width + ' px');
}
