// Renders the scene posters, the Open Graph image and the Apple touch icon.
//
// Shader posters: each non-meadow motif in src/scene/registry.ts, light and dark, landscape (1600x1000) and
// portrait (900x1600), from the real shaders at the start time of the live scene, through the
// dev-only /poster page. Output: 10-bit AVIF and 8-bit WebP in public/posters/,
// with content hashes in the file names, plus src/styles/posters.css (image-set rules) and
// src/scene/posters.json (the URLs the head script preloads).
//
// Usage: npm run posters
// It starts `astro dev` on port 4399, or uses POSTER_BASE (for example http://127.0.0.1:4321).
// It needs Playwright's Chromium: npx playwright install chromium

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { SCENES } from '../src/scene/registry.ts';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const POSTERS_DIR = new URL('../public/posters/', import.meta.url);
const CSS_FILE = new URL('../src/styles/posters.css', import.meta.url);
const JSON_FILE = new URL('../src/scene/posters.json', import.meta.url);
const OG_FILE = new URL('../public/og.png', import.meta.url);
const ICON_FILE = new URL('../public/apple-touch-icon.png', import.meta.url);

const AVIF_TARGET = 15 * 1024;
// The calm area matches a typical layout, so the first live frame lines up with the poster:
// the text column on a 1440 to 1600 px wide screen (cx), and the bottom of the hero text
// on a 390x844 phone (cy). The live scene measures these from the page.
const SHAPES = {
  landscape: { w: 1600, h: 1000, cx: 0.63, cy: 0.33 },
  portrait: { w: 900, h: 1600, cx: 0.96, cy: 0.36 },
};
const THEMES = ['light', 'dark'];
const SUPERSAMPLE = 2;
// Software WebGL in headless Chromium.
const CHROMIUM_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

const log = (msg) => console.log(`render-posters: ${msg}`);

async function waitForServer(base, child) {
  const until = Date.now() + 90_000;
  while (Date.now() < until) {
    if (child && child.exitCode !== null) throw new Error('astro dev stopped');
    try {
      const res = await fetch(base + '/');
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no answer from ${base}`);
}

async function startServer() {
  if (process.env.POSTER_BASE) return { base: process.env.POSTER_BASE.replace(/\/$/, ''), stop: () => {} };
  const port = 4399;
  const base = `http://127.0.0.1:${port}`;
  const astro = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url));
  const child = spawn(process.execPath, [astro, 'dev', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: ROOT,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  await waitForServer(base, child);
  return { base, stop: () => child.kill() };
}

const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);

async function encodeAvif(png) {
  // Start high (low quality bands the soft gradients) and lower the quality until the file
  // meets the target, but not below 40.
  let best;
  for (let quality = 82; quality >= 40; quality -= 6) {
    best = await sharp(png).avif({ quality, bitdepth: 10, effort: 9, chromaSubsampling: '4:2:0' }).toBuffer();
    if (best.length <= AVIF_TARGET) return { buf: best, quality };
  }
  return { buf: best, quality: 40 };
}

async function renderPosters(browser, base) {
  await mkdir(POSTERS_DIR, { recursive: true });
  const files = await readdir(POSTERS_DIR);
  const urls = {};
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(`render-posters: page error: ${e.message}`));

  for (const scene of SCENES) {
    urls[scene.id] = {};
    for (const theme of THEMES) {
      urls[scene.id][theme] = {};
      for (const [shape, s] of Object.entries(SHAPES)) {
        // Meadow uses the four painted backgrounds directly. Its live geometry is
        // transparent and would be drawn twice if it were baked into the poster.
        if (scene.id === 'meadow') {
          const file = (ext) => {
            const matches = files.filter((f) => f.startsWith(`meadow-${theme}-${shape}.`) && f.endsWith('.' + ext));
            if (matches.length !== 1) throw new Error(`Expected one meadow ${theme} ${shape} ${ext}`);
            return '/posters/' + matches[0];
          };
          urls[scene.id][theme][shape] = { avif: file('avif'), webp: file('webp') };
          continue;
        }
        // Render at twice the size with the live dither, then reduce in 16 bits per channel.
        // The dither averages out into a smooth gradient with more than 8 bits of detail,
        // which the 10-bit AVIF keeps, without visible dither or banding.
        const w = s.w * SUPERSAMPLE;
        const h = s.h * SUPERSAMPLE;
        await page.setViewportSize({ width: w, height: h });
        const q = new URLSearchParams({ scene: scene.id, theme, w, h, cx: s.cx, cy: s.cy });
        await page.goto(`${base}/poster/?${q}`, { waitUntil: 'load' });
        await page.waitForFunction(() => window.__posterReady || window.__posterError, null, { timeout: 120_000 });
        const error = await page.evaluate(() => window.__posterError);
        if (error) throw new Error(`${scene.id} ${theme} ${shape}: ${error}`);
        const big = await page.locator('canvas').screenshot({ type: 'png' });
        const deep = await sharp(big).toColourspace('rgb16').png().toBuffer();
        const png = await sharp(deep).resize(s.w, s.h, { kernel: 'cubic' }).png().toBuffer();

        const name = `${scene.id}-${theme}-${shape}`;
        const avif = await encodeAvif(png);
        const webp = await sharp(png).webp({ quality: 82, effort: 6, smartSubsample: true }).toBuffer();
        const avifName = `${name}.${hash(avif.buf)}.avif`;
        const webpName = `${name}.${hash(webp)}.webp`;
        await writeFile(new URL(avifName, POSTERS_DIR), avif.buf);
        await writeFile(new URL(webpName, POSTERS_DIR), webp);
        for (const old of files) {
          if (old.startsWith(name + '.') && old !== avifName && old !== webpName && /\.[0-9a-f]{10}\.(avif|webp)$/.test(old)) {
            await unlink(new URL(old, POSTERS_DIR));
          }
        }
        urls[scene.id][theme][shape] = { avif: `/posters/${avifName}`, webp: `/posters/${webpName}` };
        const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
        log(`${name}: AVIF ${kb(avif.buf.length)} (quality ${avif.quality}), WebP ${kb(webp.length)}`);
        if (avif.buf.length > AVIF_TARGET) log(`warning: ${name}.avif is over the ${kb(AVIF_TARGET)} target`);
      }
    }
  }
  await page.close();
  return urls;
}

function posterCss(urls) {
  const image = ({ avif, webp }) =>
    `background-image: url('${webp}');\n    background-image: image-set(url('${avif}') type('image/avif'), url('${webp}') type('image/webp'));`;
  const out = ['/* Written by scripts/render-posters.mjs. Do not edit by hand. Run npm run posters. */', ''];
  for (const [id, t] of Object.entries(urls)) {
    const s = `:root[data-scene='${id}']`;
    out.push(
      `${s} .scene {\n    ${image(t.light.landscape)}\n}`,
      `${s}[data-theme='dark'] .scene {\n    ${image(t.dark.landscape)}\n}`,
      `@media (prefers-color-scheme: dark) {\n  ${s}:not([data-theme='light']) .scene {\n    ${image(t.dark.landscape)}\n  }\n}`,
      `@media (orientation: portrait) {\n  ${s} .scene {\n    ${image(t.light.portrait)}\n  }\n\n  ${s}[data-theme='dark'] .scene {\n    ${image(t.dark.portrait)}\n  }\n}`,
      `@media (orientation: portrait) and (prefers-color-scheme: dark) {\n  ${s}:not([data-theme='light']) .scene {\n    ${image(t.dark.portrait)}\n  }\n}`,
      '',
    );
  }
  return out.join('\n');
}

async function renderOg(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce', bypassCSP: true });
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.addStyleTag({
    content: `.topbar,.hero__actions,.hero__social,.clock,main>:not(.hero),.footer{display:none!important}
      .hero{min-height:630px!important;padding-block:118px 0!important}
      .hero .wrap{max-width:none!important;padding-inline:32px!important}
      .hero .hero__name{font-size:96px!important}`,
  });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: 'png' });
  // Keep full colour for the textured sky.
  await writeFile(OG_FILE, await sharp(png).png({ compressionLevel: 9, effort: 10 }).toBuffer());
  await ctx.close();
  log('public/og.png written');
}

async function renderIcon(browser) {
  // The favicon design (public/favicon.svg) in its light colours, square, for iOS.
  const page = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await page.setContent(
    `<html><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="180" height="180"><rect fill="#d2e7f7" width="32" height="32"/><path stroke="#1b2232" d="M12 24V8h5.5a5 5 0 0 1 0 10H12" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></body></html>`,
  );
  const png = await page.screenshot({ type: 'png' });
  await writeFile(ICON_FILE, await sharp(png).png({ palette: true, effort: 10 }).toBuffer());
  await page.close();
  log('public/apple-touch-icon.png written');
}

const server = await startServer();
let browser;
try {
  browser = await chromium.launch({ args: CHROMIUM_ARGS });
  if (!process.argv.includes('--og-only')) {
    const urls = await renderPosters(browser, server.base);
    await writeFile(CSS_FILE, posterCss(urls));
    const preload = Object.fromEntries(
      Object.entries(urls).map(([id, t]) => [
        id,
        Object.fromEntries(Object.entries(t).map(([theme, s]) => [theme, { landscape: s.landscape.avif, portrait: s.portrait.avif }])),
      ]),
    );
    await writeFile(JSON_FILE, `${JSON.stringify(preload, null, 2)}\n`);
    log('src/styles/posters.css and src/scene/posters.json written');
    await renderIcon(browser);
  }
  await renderOg(browser, server.base);
} finally {
  await browser?.close();
  server.stop();
}
