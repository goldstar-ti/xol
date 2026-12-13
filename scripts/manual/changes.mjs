// file: scripts/manual/changes.mjs
// Section and shot hashes before and after a run, and the diff written to manual/changes.json.
import { readFileSync, existsSync } from 'node:fs';
import { sha, walk } from './walk.mjs';

export function sectionHashes(page) {
  const chunks = { '(page)': [page.title, page.description, page.order], '': [] };
  let key = '';
  for (const n of page.body) {
    if (n.t === 'h' && (n.d === 2 || n.d === 3)) { key = n.id; chunks[key] = []; }
    chunks[key].push(n);
  }
  return Object.fromEntries(Object.entries(chunks).map(([k, v]) => [k, sha(JSON.stringify(v))]));
}

export function snapshot(pagesDir, shotsDir) {
  const pages = {}, shots = {};
  if (existsSync(pagesDir)) for (const f of walk(pagesDir)) { const p = JSON.parse(readFileSync(f, 'utf8')); pages[p.path] = sectionHashes(p); }
  if (existsSync(shotsDir)) for (const f of walk(shotsDir)) shots[f.slice(shotsDir.length + 1)] = sha(readFileSync(f));
  return { pages, shots };
}

const diff = (a, b) => ({
  added: Object.keys(b).filter(k => !(k in a)).sort(),
  removed: Object.keys(a).filter(k => !(k in b)).sort(),
  changed: Object.keys(b).filter(k => k in a && JSON.stringify(a[k]) !== JSON.stringify(b[k])).sort(),
});

export function compare(before, after, from, to) {
  const pd = diff(before.pages, after.pages);
  const sd = diff(before.shots, after.shots);
  const sections = p => Object.keys({ ...before.pages[p], ...after.pages[p] }).filter(k => before.pages[p]?.[k] !== after.pages[p]?.[k]).sort();
  const changes = { from, to, pages: { added: pd.added, removed: pd.removed, changed: pd.changed.map(path => ({ path, sections: sections(path) })).filter(c => c.sections.length) }, shots: sd };
  const same = !changes.pages.added.length && !changes.pages.removed.length && !changes.pages.changed.length && !sd.added.length && !sd.removed.length && !sd.changed.length;
  return { changes, same };
}
