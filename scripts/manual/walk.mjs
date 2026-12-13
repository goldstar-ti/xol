// file: scripts/manual/walk.mjs
// Filesystem helpers for the manual sync: list pages, split frontmatter, write only what changed.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { createHash } from 'node:crypto';

export const sha = b => createHash('sha1').update(b).digest('hex');

export const walk = d => !existsSync(d) ? [] : readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))
  .flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

export const readJson = (f, fallback) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : fallback);

export const stats = { written: 0, removed: 0 };

export function writeIfChanged(file, data) {
  if (existsSync(file) && Buffer.compare(readFileSync(file), Buffer.from(data)) === 0) return;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  stats.written++;
}

export function remove(file) {
  rmSync(file, { force: true });
  stats.removed++;
}

export function listPages(docs) {
  return walk(docs).filter(f => /\.mdx?$/.test(f)).map(f => {
    const stem = relative(docs, f).replace(/\.mdx?$/, '');
    return { file: f, stem, path: stem === 'index' ? 'index' : stem.replace(/\/index$/, '') };
  });
}

const scalar = v => {
  v = v.trim();
  if (v.startsWith('"')) return JSON.parse(v);
  if (v.startsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  return v;
};

export function splitFrontmatter(src, name) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!m) throw new Error(`${name}: no frontmatter`);
  const fm = m[1].split(/\r?\n/);
  const get = key => { const l = fm.find(x => x.startsWith(`${key}:`)); return l ? scalar(l.slice(key.length + 1)) : ''; };
  const i = fm.findIndex(x => x.startsWith('sidebar:'));
  const o = i < 0 ? undefined : fm.slice(i + 1).find(x => /^\s+order:/.test(x));
  return { title: get('title'), description: get('description'), order: o ? Number(o.split(':')[1]) : null, body: src.slice(m[0].length) };
}
