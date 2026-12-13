// file: scripts/helpmap/source.mjs
// Loads Kotlin files and finds each stored key's constant (step 1: key to constant, with file:line).
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.kt') ? [join(d, e.name)] : []));

export const load = (root, sub) => walk(join(root, sub)).sort().map(f => {
  const text = readFileSync(f, 'utf8');
  return { rel: relative(root, f), text, lines: text.split('\n') };
});

const CONST = /\bval\s+(\w+)\s*(?::[^=\n]+)?=\s*(boolean|int|long|float|string|stringSet)PreferencesKey\(\s*"([a-z0-9_]+)"/g;

export function constants(files) {
  const out = new Map();
  for (const f of files)
    for (const m of f.text.matchAll(CONST)) {
      const line = f.text.slice(0, m.index).split('\n').length;
      const row = { name: m[1], type: m[2], at: `${f.rel}:${line}` };
      out.set(m[3], [...(out.get(m[3]) ?? []), row]);
    }
  return out;
}

export const FUN = /\bfun\s+(?:<[^>]*>\s*)?(?:[\w.]+\.)?(\w+)\s*\(/;

export function enclosingFun(lines, i) {
  for (let j = i; j >= 0 && j > i - 400; j--) {
    const m = lines[j].match(FUN);
    if (m && /^\s{0,8}(?:(?:private|internal|public|suspend|inline|override|operator)\s+)*fun\b/.test(lines[j])) return m[1];
  }
  return null;
}

export function enclosingObject(lines, i) {
  for (let j = i; j >= 0; j--) {
    const m = lines[j].match(/^(?:(?:private|internal|public|data|sealed|abstract)\s+)*(?:object|class)\s+(\w+)/);
    if (m) return m[1];
  }
  return null;
}
