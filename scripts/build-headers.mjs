// Writes dist/_headers after the build: a CSP with hashes of the inline scripts and styles,
// security headers and cache rules. Fails when the HTML has a style="" attribute or an
// inline event handler, because the CSP would block them.

import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith('.html')) out.push(path);
  }
  return out;
}

const hash = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

// Script types that a browser runs. Data blocks such as application/ld+json do not run.
const RUNNABLE = new Set(['', 'module', 'text/javascript', 'application/javascript']);

const scriptHashes = new Set();
const styleHashes = new Set();
const problems = [];

for (const file of await htmlFiles(DIST)) {
  const html = await readFile(file, 'utf8');
  const name = relative(DIST, file);

  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\bsrc\s*=/.test(attrs)) continue;
    const type = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i)?.[1] ?? '').toLowerCase();
    if (RUNNABLE.has(type)) scriptHashes.add(hash(m[2]));
  }
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) styleHashes.add(hash(m[1]));

  // Look at tags only, not at text or inline code.
  for (const tag of html.matchAll(/<[a-z][^>]*>/gi)) {
    if (/\sstyle\s*=/i.test(tag[0])) problems.push(`${name}: style attribute in ${tag[0].slice(0, 80)}`);
    if (/\son[a-z]+\s*=/i.test(tag[0])) problems.push(`${name}: inline event handler in ${tag[0].slice(0, 80)}`);
    if (/\bhref\s*=\s*["']?\s*javascript:/i.test(tag[0])) problems.push(`${name}: javascript: URL in ${tag[0].slice(0, 80)}`);
  }
}

if (problems.length) {
  console.error('build-headers: the CSP would block these:');
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}

const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...scriptHashes].sort().join(' ')}`.trim(),
  `style-src 'self' ${[...styleHashes].sort().join(' ')}`.trim(),
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');

const headers = `/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000
  Referrer-Policy: strict-origin-when-cross-origin
  X-Content-Type-Options: nosniff
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cache-Control: public, max-age=0, must-revalidate

/_astro/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable

/posters/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
`;

await writeFile(join(DIST, '_headers'), headers);
console.log(
  `build-headers: wrote dist/_headers (${scriptHashes.size} script and ${styleHashes.size} style hashes)`,
);
