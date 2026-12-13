// Manual pages flattened into sections, so a request can quote the sections a setting or key field is explained in.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const text = n => typeof n === 'string' ? n : n.t === 'settings-path' ? `Path: ${n.path}` : n.t === 'shot' ? (n.caption ?? '') : (n.c ?? []).map(text).join('');

const cache = new Map();
export function sections(repo) {
  if (cache.has(repo)) return cache.get(repo);
  const dir = join(repo, 'public', 'manual'), out = [];
  for (const p of JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))) {
    const page = JSON.parse(readFileSync(join(dir, 'pages', `${p.path}.json`), 'utf8'));
    let cur = { page: p.path, anchor: '', heading: page.title, parts: [] };
    for (const n of page.body) {
      if (n.t === 'h') { out.push(cur); cur = { page: p.path, anchor: n.id, heading: text(n), parts: [] }; } else cur.parts.push(text(n));
    }
    out.push(cur);
  }
  const done = out.map(s => ({ page: s.page, anchor: s.anchor, heading: s.heading, text: s.parts.filter(Boolean).join('\n') }));
  cache.set(repo, done);
  return done;
}

export const render = s => `[${s.page}${s.anchor ? `#${s.anchor}` : ''}] ${s.heading}\n${s.text.slice(0, 1500)}`;

export function pick(repo, ref) {
  const m = /^page:([^#]+)(?:#(.+))?$/.exec(ref ?? '');
  return m ? sections(repo).filter(s => s.page === m[1] && (!m[2] || s.anchor === m[2])) : [];
}

export const mentioning = (repo, word, n = 3) => {
  const re = new RegExp(`\\b${word}\\b`, 'g');
  return sections(repo).map(s => [s, (s.text.match(re) ?? []).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
};
