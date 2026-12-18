// Verifies the built site in dist/. Run after `astro build`; exits 1 on any failure.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://stejackson.com';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

const REQUIRED_ROUTES = [
  'index.html',
  '404.html',
  'projects/index.html',
  'cv/index.html',
  'architecture/index.html',
  'about/index.html',
  'blog/index.html',
  'blog/llm-security-work/index.html',
  'rss.xml',
  'sitemap-index.xml',
];

const DRAFT_MARKERS = ['draft-fixture', 'DRAFT FIXTURE DO NOT PUBLISH'];

// Third-party design source, plus internal names that must stay off the public site.
const FORBIDDEN_STRINGS = ['taniarascia', 'tania.dev', 'abelson', 'playbook fusion', 'primecraft', 'twentyfirstgroup.com', '21stclub'];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function routeOf(htmlFile) {
  const rel = relative(DIST, htmlFile).split(sep).join('/');
  return '/' + rel.replace(/index\.html$/, '');
}

function resolvesInDist(urlPath) {
  const clean = decodeURI(urlPath.split(/[?#]/)[0]);
  if (clean.endsWith('/')) return existsSync(join(DIST, clean, 'index.html'));
  return existsSync(join(DIST, clean));
}

const failures = [];
const fail = (msg) => failures.push(msg);

if (!existsSync(DIST)) {
  console.error(`dist/ not found at ${DIST}; run the build first`);
  process.exit(1);
}

const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));

for (const route of REQUIRED_ROUTES) {
  if (!existsSync(join(DIST, route))) fail(`missing route: ${route}`);
}

for (const file of htmlFiles) {
  const rel = relative(DIST, file);
  const html = readFileSync(file, 'utf8');
  const head = html.split('</head>')[0];

  if (rel !== '404.html') {
    const canonicals = [...html.matchAll(/<link[^>]*rel="canonical"[^>]*>/g)].map((m) => m[0]);
    const expected = `${SITE}${routeOf(file)}`;
    if (canonicals.length !== 1) fail(`${rel}: expected 1 canonical link, found ${canonicals.length}`);
    else if (!canonicals[0].includes(`href="${expected}"`)) fail(`${rel}: canonical should be ${expected}, got ${canonicals[0]}`);
  }

  const themeIdx = head.indexOf('data-theme-init');
  const cssIdx = head.search(/<link[^>]*rel="stylesheet"|<style/);
  if (themeIdx === -1) fail(`${rel}: theme init script missing from <head>`);
  else if (cssIdx !== -1 && themeIdx > cssIdx) fail(`${rel}: theme init script must come before stylesheets`);

  const menuButton = html.match(/<button[^>]*data-menu-toggle[^>]*>/);
  if (!menuButton) fail(`${rel}: menu toggle button missing`);
  else if (!/aria-controls="/.test(menuButton[0]) || !/aria-expanded="/.test(menuButton[0])) {
    fail(`${rel}: menu toggle needs aria-controls and aria-expanded`);
  }

  if (/<script[^>]*\ssrc=/.test(html)) fail(`${rel}: external <script src> found (no client JS bundles allowed)`);

  for (const m of html.matchAll(/[A-Za-z]<a\s[^>]*>|<\/a>[A-Za-z]/g)) {
    fail(`${rel}: word glued to a link (missing space): ${m[0].slice(0, 60)}`);
  }

  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    const alt = m[0].match(/\salt="([^"]*)"/);
    if (!alt || !alt[1].trim()) fail(`${rel}: <img> without alt text: ${m[0].slice(0, 80)}`);
  }

  for (const m of html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) {
    const target = m[1];
    if (target.startsWith('//')) continue;
    if (!resolvesInDist(target)) fail(`${rel}: broken internal link ${target}`);
  }
}

for (const file of files) {
  if (!/\.(html|xml|css|txt|svg)$/.test(file)) continue;
  const raw = readFileSync(file, 'utf8');
  for (const marker of DRAFT_MARKERS) {
    if (raw.includes(marker)) fail(`${relative(DIST, file)}: draft content leaked ("${marker}")`);
  }
  const text = raw.toLowerCase();
  for (const s of FORBIDDEN_STRINGS) {
    if (text.includes(s)) fail(`${relative(DIST, file)}: contains forbidden string "${s}"`);
  }
}

if (failures.length) {
  console.error(`verify-dist: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`verify-dist: OK (${htmlFiles.length} html files checked)`);
