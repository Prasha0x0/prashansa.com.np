// Index the hand-composed backgrounds and refresh the share and touch images.
// Use --index-only to refresh the CSS and preload manifest without a browser.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdir, readFile, unlink, writeFile } from 'node:fs/promises';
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

async function indexPosters() {
  const files = await readdir(POSTERS_DIR);
  const urls = {};
  for (const { id } of SCENES) {
    urls[id] = {};
    for (const theme of ['light', 'dark']) {
      urls[id][theme] = {};
      for (const shape of ['portrait', 'landscape']) {
        const key = [id, theme, shape].join('-');
        const sources = {};
        for (const ext of ['avif', 'webp']) {
          const matches = files.filter((f) => f.startsWith(key + '.') && f.endsWith('.' + ext));
          if (matches.length !== 1) throw new Error(`Expected one ${key} ${ext}`);
          const data = await readFile(new URL(matches[0], POSTERS_DIR));
          const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
          if (matches[0] !== `${key}.${hash}.${ext}`) throw new Error('Incorrect hash for ' + matches[0]);
          sources[ext] = '/posters/' + matches[0];
        }
        urls[id][theme][shape] = sources;
      }
    }
  }
  await writeFile(CSS_FILE, posterCss(urls) + await pickerCss(urls, files));
  const preload = Object.fromEntries(
    Object.entries(urls).map(([id, t]) => [
      id,
      Object.fromEntries(Object.entries(t).map(([theme, s]) => [theme, { landscape: s.landscape.avif, portrait: s.portrait.avif }])),
    ]),
  );
  await writeFile(JSON_FILE, JSON.stringify(preload, null, 2) + '\n');
  log('src/styles/posters.css and src/scene/posters.json written');
}

// One tiny contact sheet per theme, requested only when the picker opens.
async function pickerCss(urls, files) {
  const css = [`.picker__swatch { background-size: 100% ${100 * SCENES.length}%; }`];
  for (const theme of ['light', 'dark']) {
    const width = 272;
    const height = 112;
    const strips = [];
    for (const { id } of SCENES) {
      const source = new URL('..' + urls[id][theme].landscape.avif, POSTERS_DIR);
      const input = await sharp(fileURLToPath(source)).resize(width, height, { position: 'bottom' }).png().toBuffer();
      strips.push({ input, left: 0, top: strips.length * height });
    }
    const data = await sharp({ create: { width, height: height * strips.length, channels: 3, background: '#fff' } })
      .composite(strips).webp({ quality: 78 }).toBuffer();
    const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
    const name = `picker-${theme}.${hash}.webp`;
    await writeFile(new URL(name, POSTERS_DIR), data);
    for (const f of files) {
      if (/^picker-(light|dark)\.[a-f0-9]{10}\.webp$/.test(f) && f.startsWith('picker-' + theme) && f !== name) {
        await unlink(new URL(f, POSTERS_DIR));
      }
    }
    const rule = `.picker:popover-open .picker__swatch { background-image: url('/posters/${name}'); }`;
    if (theme === 'light') css.push(rule);
    else css.push(`:root[data-theme='dark'] ${rule}`,
      `@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) ${rule} }`);
  }
  SCENES.forEach(({ id }, i) => {
    css.push(`[data-scene-choice='${id}'] .picker__swatch { background-position: center ${100 * i / (SCENES.length - 1)}%; }`);
  });
  return css.join('\n') + '\n';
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

const ogOnly = process.argv.includes('--og-only');
if (!ogOnly) await indexPosters();
if (!process.argv.includes('--index-only')) {
  const server = await startServer();
  let browser;
  try {
    browser = await chromium.launch();
    if (!ogOnly) await renderIcon(browser);
    await renderOg(browser, server.base);
  } finally {
    await browser?.close();
    server.stop();
  }
}
