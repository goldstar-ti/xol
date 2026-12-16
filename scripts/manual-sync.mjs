// file: scripts/manual-sync.mjs
// Copies the WM Keyboard manual into manual/ and public/manual/ as JSON trees and screenshots.
// Usage: node scripts/manual-sync.mjs <path to a checkout of wasi-master/wmkeyboard>
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { listPages, walk, readJson, writeIfChanged, remove, stats } from './manual/walk.mjs';
import { buildPage } from './manual/tree.mjs';
import { copyShots, writeShotsJson } from './manual/shots.mjs';
import { snapshot, compare } from './manual/changes.mjs';
import { searchIndex } from './manual-search.mjs';

const root = new URL('..', import.meta.url).pathname;
const src = process.argv[2];
const docs = src && join(src, 'docs/src/content/docs');
if (!docs || !existsSync(docs)) { console.error('Give the path to a wmkeyboard checkout: it must contain docs/src/content/docs.'); process.exit(1); }
const out = join(root, 'public/manual'), man = join(root, 'manual');
const json = (f, v, indent) => writeIfChanged(f, `${JSON.stringify(v, null, indent)}\n`);
const git = (...a) => execFileSync('git', ['-C', src, ...a], { encoding: 'utf8' }).trim();

const from = readJson(join(man, 'SOURCE.json'), {}).commit ?? null;
const before = snapshot(join(out, 'pages'), join(out, 'shots'));
const shared = { unsupported: new Map(), links: new Set() };
const refs = new Map(), pages = [];
for (const p of listPages(docs)) {
  const r = buildPage(p, shared);
  pages.push(r.page);
  for (const id of r.refs) if (!refs.has(id)) refs.set(id, p.path);
}
pages.sort((a, b) => (a.path < b.path ? -1 : 1));

for (const pg of pages) writeIfChanged(join(out, 'pages', `${pg.path}.json`), JSON.stringify(pg));
const keep = new Set(pages.map(pg => join(out, 'pages', `${pg.path}.json`)));
for (const f of walk(join(out, 'pages')).filter(f => !keep.has(f))) remove(f);

const manifest = JSON.parse(readFileSync(join(src, 'docs/screenshots/manifest.json'), 'utf8'));
const { shots, missing, copied, bytes } = copyShots({ site: join(src, 'docs'), out, refs, manifest });
const keepShots = new Set(shots.flatMap(s => Object.values(s.files).map(f => join(out, 'shots', f))));
for (const f of walk(join(out, 'shots')).filter(f => !keepShots.has(f))) remove(f);
writeShotsJson(join(man, 'shots.json'), shots, missing);

json(join(out, 'index.json'), pages.map(({ path, title, description, order, sections }) => ({ path, title, description, order: order ?? 9999, sections })));
const search = `${JSON.stringify(searchIndex(pages))}\n`;
writeIfChanged(join(out, 'search.json'), search);
for (const f of ['settings-links.json', 'settings-since.json']) writeIfChanged(join(man, f), readFileSync(join(src, 'docs/src/data', f)));
const to = git('rev-parse', 'HEAD');
json(join(man, 'SOURCE.json'), { upstream: 'https://github.com/wasi-master/wmkeyboard', commit: to, date: git('log', '-1', '--format=%cI', to), pages: pages.length, shots: shots.length }, 2);
const licence = readFileSync(join(src, 'LICENSE'), 'utf8').trimEnd();
writeIfChanged(join(man, 'LICENSE.md'), `# WM Keyboard manual licence\n\nThis licence covers the manual text and screenshots in the \`manual/\` and \`public/manual/\` folders.\n\n${licence}\n`);

const { changes, same } = compare(before, snapshot(join(out, 'pages'), join(out, 'shots')), from, to);
if (!same || from !== to) json(join(man, 'changes.json'), changes, 2);

const ids = new Set(pages.map(p => p.path));
const dead = [...shared.links].filter(l => !ids.has(l.split('#')[0]));
console.log(`pages ${pages.length}, shots referenced ${refs.size}, copied ${copied} files for ${shots.length} shots, missing ${missing.length}, ${bytes} bytes, search.json ${Buffer.byteLength(search)} bytes`);
if (missing.length) console.log(`missing shots: ${missing.join(', ')}`);
console.log(`unsupported components: ${[...shared.unsupported].sort().map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`);
console.log(`internal links to pages that are not in the manual: ${dead.length}${dead.length ? ` (${dead.slice(0, 8).join(', ')}...)` : ''}`);
console.log(stats.written || stats.removed ? `Wrote ${stats.written} files, removed ${stats.removed}.` : 'No changes');
