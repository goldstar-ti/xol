// file: scripts/helpmap/manual.mjs
// Step 4: the first manual page whose settings-path node names a setting, with the nearest heading as its anchor.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.json') && e.name !== 'index.json' ? [join(d, e.name)] : []));

export function paths(dir) {
  const out = [];
  for (const f of walk(dir).sort()) {
    const page = relative(dir, f).replace(/\.json$/, '');
    let anchor = '';
    const visit = n => {
      if (n == null || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(visit);
      if (n.t === 'h' && n.id) anchor = n.id;
      if (n.t === 'settings-path') out.push({ path: n.path.split(' / ').map(s => s.trim().toLowerCase()), ref: `page:${page}${anchor ? `#${anchor}` : ''}` });
      visit(n.c);
    };
    visit(JSON.parse(readFileSync(f, 'utf8')).body);
  }
  return out;
}

export function find(nodes, path) {
  const p = path.map(s => s.toLowerCase());
  const exact = nodes.find(n => n.path.join('/') === p.join('/'));
  if (exact) return exact.ref;
  const t = p.at(-1), up = p.at(-2);
  return nodes.find(n => n.path.at(-1) === t && (!up || n.path.at(-2) === up))?.ref;
}
