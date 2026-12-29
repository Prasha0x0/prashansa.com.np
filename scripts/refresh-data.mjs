// Refreshes src/data/generated/*.json from the Medium RSS feed and the GitHub REST API.
// The build reads only the committed JSON and never uses the network.
// Rules: the two sources are independent. A source that fails or returns no items writes
// nothing, so its last good file stays. The other source still updates. A file is written
// only when its content changes. The exit code is 1 when any source failed.

import { readFile, writeFile, mkdir } from 'node:fs/promises';

const OUT = new URL('../src/data/generated/', import.meta.url);
const FEED = 'https://medium.com/feed/@prashansatuladhar';
const OWNER = 'Prasha0x0';
// Repos that the page shows with data from GitHub: the earlier work in src/data/projects.ts.
const REPOS = [
  'Lane_Research',
  'DriveAI-A-Vision-Powered-Prototype-for-Self-Driving-Car-Navigation',
  'RL-Based-Autonomous-Robot-Navigation-in-Dynamic-Environments',
];
const UA = 'prashansa.com.np data refresh (+https://prashansa.com.np)';

async function get(url, headers = {}) {
  let res;
  try {
    res = await fetch(url, { headers: { 'user-agent': UA, ...headers }, signal: AbortSignal.timeout(20_000) });
  } catch (err) {
    throw new Error(`${url}: ${err.message}`);
  }
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  if (!m) return '';
  const v = m[1].trim();
  const cdata = v.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  return cdata ? cdata[1].trim() : decodeEntities(v);
}

async function medium() {
  const xml = await (await get(FEED, { accept: 'application/rss+xml, application/xml' })).text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const title = tag(item, 'title');
    const rawLink = tag(item, 'link');
    const date = new Date(tag(item, 'pubDate'));
    if (!title || !rawLink.startsWith('https://medium.com/') || Number.isNaN(date.getTime())) {
      throw new Error(`Medium item is incomplete: ${JSON.stringify({ title, rawLink, pubDate: tag(item, 'pubDate') })}`);
    }
    const link = new URL(rawLink);
    link.search = '';
    return { title, url: link.href, date: date.toISOString().slice(0, 10) };
  });
  if (items.length === 0) throw new Error('Medium feed has no items');
  items.sort((a, b) => b.date.localeCompare(a.date));
  return { source: FEED, posts: items };
}

async function github() {
  const headers = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const repos = [];
  for (const name of REPOS) {
    const r = await (await get(`https://api.github.com/repos/${OWNER}/${name}`, headers)).json();
    if (!r || r.full_name !== `${OWNER}/${name}` || !r.pushed_at) throw new Error(`GitHub repo ${name}: unexpected answer`);
    repos.push({
      name: r.name,
      fullName: r.full_name,
      url: r.html_url,
      description: r.description ?? '',
      topics: r.topics ?? [],
      homepage: r.homepage || '',
      pushedAt: r.pushed_at.slice(0, 10),
    });
  }
  return { repos };
}

async function writeIfChanged(file, data) {
  const url = new URL(file, OUT);
  const next = `${JSON.stringify(data, null, 2)}\n`;
  let prev = '';
  try {
    prev = await readFile(url, 'utf8');
  } catch {}
  if (prev === next) {
    console.log(`refresh-data: ${file} unchanged`);
    return;
  }
  await writeFile(url, next);
  console.log(`refresh-data: ${file} updated`);
}

await mkdir(OUT, { recursive: true });
const sources = [
  ['medium.json', medium],
  ['github.json', github],
];
const results = await Promise.allSettled(sources.map(([, fn]) => fn()));
let failed = 0;
for (const [i, result] of results.entries()) {
  const file = sources[i][0];
  if (result.status === 'fulfilled') {
    await writeIfChanged(file, result.value);
  } else {
    failed++;
    console.error(`refresh-data: ${file} not changed, the source failed: ${result.reason?.message ?? result.reason}`);
  }
}
if (failed) process.exit(1);
console.log('refresh-data: done');
