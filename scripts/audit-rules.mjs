// file: scripts/audit-rules.mjs
// Reads the one-line rules of every app-layer CSS file, one entry per selector.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const split = (s, sep) => {
  const out = []; let depth = 0, at = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++; else if (s[i] === ')') depth--;
    else if (s[i] === sep && !depth) { out.push(s.slice(at, i).trim()); at = i + 1; }
  }
  return [...out, s.slice(at).trim()].filter(Boolean);
};

const appFiles = [...readFileSync('src/styles/index.css', 'utf8').matchAll(/@import url\("([^"]+)"\) layer\(app\)/g)].map(m => join('src/styles', m[1]));
export const rules = appFiles.flatMap(file => readFileSync(file, 'utf8').split('\n').flatMap((text, i) => {
  const line = text.replace(/\/\*.*?\*\//g, '').trim();
  if (!line) return [];
  const m = /^(.+?)\s*\{(.*)\}$/.exec(line);
  if (!m) throw new Error(`${file}:${i + 1} is not a one-line rule, so the audit cannot name it.`);
  const decls = split(m[2], ';').map(d => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]);
  return split(m[1], ',').map(selector => ({ line: `${file}:${i + 1}`, selector, decls }));
}));
