// Exercise the production assets with Cloudflare's generated CSP, entirely offline.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const dist = new URL('../dist/', import.meta.url);
const headers = await readFile(new URL('_headers', dist), 'utf8');
const csp = headers.match(/Content-Security-Policy: (.+)/)?.[1];
assert.ok(csp);
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  args: ['--enable-unsafe-swiftshader'],
});

async function check(width, height, colorScheme) {
  const touch = width < 600;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, colorScheme });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://portfolio.test') return route.abort();
    const file = new URL(url.pathname.slice(1) || 'index.html', dist);
    assert.ok(file.href.startsWith(dist.href));
    await route.fulfill({ path: fileURLToPath(file), headers: { 'Content-Security-Policy': csp } });
  });

  try {
    await page.goto('https://portfolio.test/?gl=software');
    await page.mouse.move(60, 140);
    const canvas = page.locator('#scene canvas.is-on');
    await canvas.waitFor({ timeout: 20000 });
    assert.equal(await page.locator('html').getAttribute('data-scene'), 'meadow');
    assert.equal(await page.locator('.ridge').isVisible(), true);
    const bounds = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      return {
        navRight: box('#theme-toggle').right,
        textBottom: box('.hero__social').bottom,
        heroBottom: box('.hero').bottom,
        width: document.documentElement.scrollWidth,
      };
    });
    console.log(width, height, colorScheme, bounds);
    assert.ok(bounds.navRight <= width && bounds.width <= width);
    assert.ok(bounds.textBottom < bounds.heroBottom);
    await page.waitForTimeout(900);
    const sharp = (await import('sharp')).default;
    const shot = await sharp(await page.screenshot()).resize({ width: Math.min(width, 860) }).webp({ quality: 68 }).toBuffer();
    console.log('Preview image ' + width + ' ' + shot.toString('base64'));
    if (touch) await page.touchscreen.tap(width / 2, height * .85);
    else await page.mouse.move(width / 2, height * .85);

    const toggle = page.locator('#scene-motion');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-label'), 'Resume animation');
    await page.locator('#theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), colorScheme === 'dark' ? 'light' : 'dark');
    await toggle.click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#scene canvas').waitFor({ state: 'detached' });
    await page.locator('[data-scene-choice="water"]').click();
    assert.equal(await page.locator('.ridge').isVisible(), false);
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-scene'), 'water');
    assert.equal(await page.locator('#scene canvas').count(), 0);
    assert.equal(await toggle.isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    if (errors.length) console.error(errors);
    await page.close();
  }
}

try {
  await check(1440, 900, 'light');
  await check(390, 844, 'dark');
  await check(320, 568, 'light');
} finally {
  await browser.close();
}
