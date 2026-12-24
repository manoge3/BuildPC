import { chromium, firefox, webkit } from 'playwright';
for (const b of [chromium, firefox, webkit])
  try {
    const browser = await b.launch(
        b === chromium ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {},
      ),
      page = await browser.newPage();
    page.on('pageerror', (e) => console.log(String(e).slice(0, 150)));
    await page.goto('http://127.0.0.1:4100/');
    for (const width of [1440, 390, 320, 768]) {
      await page.setViewportSize({ width, height: width > 500 ? 1080 : 900 });
      await page.waitForTimeout(400);
      console.log(b.name(), width, await page.evaluate(() => document.documentElement.scrollWidth));
      if (b === chromium) await page.screenshot({ path: 'evidence/snap' + width + '.png' });
    }
    await browser.close();
  } catch (e) {
    console.log(String(e).slice(0, 480));
  }
