// Imports the project cards into the site.
//
//   node scripts/import-projects.mjs <cards folder>
//
// The cards folder has one folder for each project: card.json, poster.webp and loop.mp4.
// The order of the site is src/data/project-order.json. This script writes
//   src/data/generated/projects.json, src/assets/projects/<slug>.webp and public/loops/<slug>.mp4.
// It stops on a missing or invalid field, so a half finished card cannot reach the site.
// A project without a card is left out until its card is there.

import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const cards = process.argv[2];
if (!cards) {
  console.error('Usage: node scripts/import-projects.mjs <cards folder>');
  process.exit(1);
}

const LINKS = ['site', 'repo', 'lab', 'paper', 'talk', 'colab'];
const MAX_LOOP = 2.5 * 1024 * 1024;
const problems = [];
const waiting = []; // In the order, but without a card yet. They are left out.

const exists = async (path) => (await stat(path).catch(() => null))?.isFile() ?? false;

function text(card, slug, field, max) {
  const value = card[field];
  if (typeof value !== 'string' || !value.trim()) problems.push(`${slug}: "${field}" is missing`);
  else if (max && value.length > max) problems.push(`${slug}: "${field}" has ${value.length} characters, the limit is ${max}`);
  return typeof value === 'string' ? value.trim() : '';
}

const order = JSON.parse(await readFile(join(root, 'src/data/project-order.json'), 'utf8'));
const out = [];
await mkdir(join(root, 'src/assets/projects'), { recursive: true });
await mkdir(join(root, 'public/loops'), { recursive: true });

for (const slug of order) {
  const dir = join(cards, slug);
  if (!(await exists(join(dir, 'card.json')))) {
    waiting.push(slug);
    continue;
  }
  const card = JSON.parse(await readFile(join(dir, 'card.json'), 'utf8'));
  if (card.slug !== slug) problems.push(`${slug}: the card has the slug "${card.slug}"`);

  const links = {};
  for (const key of LINKS) {
    const url = card.links?.[key];
    if (!url) continue;
    if (!/^https:\/\//.test(url)) problems.push(`${slug}: the link "${key}" is not an https address`);
    links[key] = url;
  }
  if (!links.site || !links.repo) problems.push(`${slug}: "site" and "repo" links are required`);

  const facts = (card.facts ?? []).slice(0, 3).map(({ label, value }) => ({ label, value: String(value) }));
  if (facts.length === 0 || facts.some((f) => !f.label || !f.value)) problems.push(`${slug}: facts need a label and a value`);

  const poster = join(dir, 'poster.webp');
  if (await exists(poster)) await copyFile(poster, join(root, `src/assets/projects/${slug}.webp`));
  else problems.push(`${slug}: no poster.webp`);

  const loop = join(dir, 'loop.mp4');
  const hasLoop = await exists(loop);
  if (hasLoop) {
    const { size } = await stat(loop);
    if (size > MAX_LOOP) problems.push(`${slug}: loop.mp4 has ${(size / 1048576).toFixed(1)} MB`);
    else await copyFile(loop, join(root, `public/loops/${slug}.mp4`));
  }

  out.push({
    slug,
    title: text(card, slug, 'title', 70),
    tagline: text(card, slug, 'tagline', 100),
    summary: text(card, slug, 'summary', 480),
    facts,
    stack: card.stack ?? [],
    links,
    alt: text(card, slug, 'alt', 260),
    loop: hasLoop,
  });
}

if (problems.length) {
  console.error('import-projects: nothing was written to projects.json:');
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
await writeFile(join(root, 'src/data/generated/projects.json'), `${JSON.stringify(out, null, 2)}\n`);
console.log(`import-projects: ${out.length} projects${waiting.length ? `, no card yet: ${waiting.join(', ')}` : ''}`);
