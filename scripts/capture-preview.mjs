// Browser installation is a separate, explicitly documented setup step.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.PREVIEW_BROWSER ? { executablePath: process.env.PREVIEW_BROWSER } : {})
  });
  const context = await browser.newContext({ offline: true });
  const page = await context.newPage();
  for (const width of [1440, 1024, 390, 320]) {
    for (const colorScheme of ['dark', 'light']) {
      await page.setViewportSize({ width, height: 960 });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(new URL('preview/index.html', root).href);
      await page.evaluate(async () => {
        await Promise.all([...document.images].map(image => image.decode()));
        if (document.documentElement.scrollWidth > innerWidth) throw Error('Horizontal overflow');
        for (const image of document.images) {
          if (!image.alt || !image.naturalWidth) throw Error('Broken image or missing alt');
          const box = image.getBoundingClientRect();
          if (box.left < 0 || box.right > innerWidth) throw Error('Clipped image');
        }
      });
      const name = width === 1440 ? `profile-${colorScheme}` :
        width === 390 && colorScheme === 'dark' ? 'profile-mobile' : `check-${width}-${colorScheme}`;
      await page.screenshot({ path: fileURLToPath(new URL(`preview/${name}.png`, root)), fullPage: true });
      console.log(`PASS ${width} ${colorScheme}`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  for (const colorScheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme });
    await page.goto(new URL('preview/desktop.html', root).href);
    await page.evaluate(async () => Promise.all([...document.images].map(image => image.decode())));
    await page.screenshot({
      path: fileURLToPath(new URL(`preview/profile-desktop-${colorScheme}.png`, root)), fullPage: true
    });
  }
} catch (error) {
  console.error(`Screenshot check failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
}
