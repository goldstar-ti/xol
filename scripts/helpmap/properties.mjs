// file: scripts/helpmap/properties.mjs
// Step 1, second half: from each constant to the KeyboardSettings property chains that read it and the repository setters that write it.
import { enclosingFun, enclosingObject } from './source.mjs';

const SKIP = /foreign|Backup|Sync|Export|Import|Migrat|Automation/;
const DEFAULTS = /\b(?:defaults?|d|base)\.([a-z]\w*(?:\.[a-z]\w*)*)/g;
const SETTER = /^(?:set|update|toggle|save|pick)[A-Z]/;
const word = s => new RegExp(`(?<![\\w.])${s}\\b`);
const qual = s => new RegExp(`\\b\\w+\\.${s}\\b`);

export function callIndex(files) {
  const idx = new Map();
  for (const f of files) {
    if (SKIP.test(f.rel)) continue;
    f.lines.forEach((l, i) => {
      if (/\bfun\s/.test(l)) return;
      for (const m of l.matchAll(/\b([a-z]\w*)\(/g)) { const a = idx.get(m[1]) ?? []; if (a.length < 600) a.push({ f, i }); idx.set(m[1], a); }
    });
  }
  return idx;
}

function namedArg(lines, i, c) {
  const at = lines[i].search(new RegExp(`(?<![\\w.])${c}\\b|\\.${c}\\b`));
  const m = lines[i].slice(0, at).match(/(\w+)\s*=\s*(?!=)[^=]*$/);
  if (m) return m[1];
  for (let j = i - 1; j >= 0 && j >= i - 5; j--) {
    const n = lines[j].match(/^\s*(\w+)\s*=\s*(?!=)/);
    if (n) return n[1];
    if (/\bfun\b|^\s*\}\s*$/.test(lines[j])) break;
  }
  return null;
}

function parents(idx, fn, depth, chain, out, obj) {
  const all = idx.get(fn) ?? [];
  const sites = obj && all.length > 4 ? all.filter(s => new RegExp(`\\b${obj}\\.${fn}\\(`).test(s.f.lines[s.i])) : all;
  if (depth > 3 || sites.length > 4) return;
  for (const { f, i } of sites) {
    const m = f.lines[i].match(new RegExp(`(\\w+)\\s*=\\s*[\\w.(\\s]*\\b${fn}\\(`)) ?? (i > 0 && f.lines[i - 1].match(/(\w+)\s*=\s*$/));
    if (!m) continue;
    const c = [m[1], ...chain];
    out.push({ chain: c, at: `${f.rel}:${i + 1}` });
    const h = enclosingFun(f.lines, i);
    if (h) parents(idx, h, depth + 1, c, out, enclosingObject(f.lines, i));
  }
}

export function trace(files, consts) {
  const idx = callIndex(files);
  const res = new Map();
  for (const [key, defs] of consts) {
    const r = { chains: [], setters: new Set(), funs: new Set(), basis: defs.map(d => d.at), defs };
    for (const d of defs) {
      const own = d.at.split(':')[0];
      const re = word(d.name), rq = qual(d.name), w = new RegExp(`\\[${d.name}\\]\\s*(?:\\+|-)?=(?!=)|\\b(?:remove|set)\\(${d.name}\\b`);
      for (const f of files) {
        if (SKIP.test(f.rel)) continue;
        const reg = f.rel === own ? re : rq;
        f.lines.forEach((l, i) => {
          const at = `${f.rel}:${i + 1}`;
          if (!reg.test(l) || at === d.at) return;
          const fn = enclosingFun(f.lines, i);
          if (w.test(l) || (fn && SETTER.test(fn) && !new RegExp(`\\[${d.name}\\]\\s*(?:\\?:|\\)|,|\\.|$)`).test(l))) {
            if (!fn) return;
            r.setters.add(fn); r.basis.push(at);
            for (const s of idx.get(fn) ?? []) { const h = enclosingFun(s.f.lines, s.i); if (h && SETTER.test(h)) r.setters.add(h); }
            return;
          }
          const name = namedArg(f.lines, i, d.name);
          const outs = [];
          const obj = enclosingObject(f.lines, i);
          if (name) { outs.push({ chain: [name], at }); if (fn) parents(idx, fn, 1, [name], outs, obj); }
          for (const m of l.matchAll(DEFAULTS)) outs.push({ chain: m[1].split('.'), at });
          if (fn && !name) { r.funs.add(fn); parents(idx, fn, 1, [], outs, obj); }
          if (outs.length || fn) r.basis.push(at);
          r.chains.push(...outs.filter(o => o.chain.length));
        });
      }
    }
    res.set(key, r);
  }
  return res;
}
