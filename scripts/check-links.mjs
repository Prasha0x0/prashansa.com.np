// Checks internal links and #anchors in the built site (dist). External links are checked by lychee in CI.

import { access, readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const ORIGIN = 'https://prashansa.com.np';

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

const exists = (p) =>
  access(p).then(
    () => true,
    () => false,
  );

/** URL path to the built file, as the static asset server resolves it. */
async function resolveFile(pathname) {
  const clean = decodeURIComponent(pathname).replace(/^\/+/, '');
  const candidates = clean === '' ? ['index.html'] : [clean, `${clean}.html`, join(clean, 'index.html')];
  for (const c of candidates) {
    const p = join(DIST, c);
    if (!p.startsWith(DIST)) continue;
    if ((await exists(p)) && !(await readdir(p).then(() => true, () => false))) return p;
  }
  return null;
}

function idsOf(html) {
  const ids = new Set();
  for (const m of html.matchAll(/\sid\s*=\s*["']([^"']+)["']/gi)) ids.add(m[1]);
  return ids;
}

const files = (await walk(DIST)).filter((f) => f.endsWith('.html'));
const idCache = new Map();
const errors = [];
let checked = 0;

for (const file of files) {
  const html = await readFile(file, 'utf8');
  idCache.set(file, idsOf(html));
  const page = '/' + relative(DIST, file).split(sep).join('/').replace(/index\.html$/, '').replace(/\.html$/, '');
  const base = new URL(page, ORIGIN);

  const refs = [...html.matchAll(/<(?:a|link|img|source|script)\b[^>]*?\s(?:href|src|srcset)\s*=\s*["']([^"']+)["']/gi)]
    .flatMap((m) => (m[0].includes('srcset') ? m[1].split(',').map((s) => s.trim().split(/\s+/)[0]) : [m[1]]))
    .filter(Boolean);

  for (const ref of refs) {
    if (/^(mailto:|tel:|data:)/i.test(ref)) continue;
    const url = new URL(ref, base);
    if (url.origin !== ORIGIN) continue; // external: lychee checks these
    checked++;
    const target = await resolveFile(url.pathname);
    if (!target) {
      errors.push(`${relative(DIST, file)}: broken link ${ref}`);
      continue;
    }
    if (url.hash && url.hash !== '#') {
      if (!idCache.has(target)) idCache.set(target, idsOf(await readFile(target, 'utf8')));
      const id = decodeURIComponent(url.hash.slice(1));
      if (!idCache.get(target).has(id)) errors.push(`${relative(DIST, file)}: missing anchor ${ref}`);
    }
  }
}

if (errors.length) {
  console.error(`check-links: ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(`check-links: ${checked} internal links in ${files.length} pages are fine`);
