// file: scripts/helpmap/link.mjs
// Steps 2 and 3: score each stored key against each screen row, then join the winning row with settings-links.json.
const STOP = new Set(['title', 'label', 'settings', 'setting', 'enabled', 'on', 'the', 'of', 'to']);
const words = (s, stop = STOP) => new Set(s.replace(/_(title|label)$/, '').split('_').filter(w => w && !stop.has(w)));
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const tail = (a, b) => b.length <= a.length && same(a.slice(-b.length), b);

export function shares(traces) {
  const names = new Map(), setters = new Map();
  for (const r of traces.values()) {
    for (const l of new Set(r.chains.map(c => c.chain.at(-1)))) names.set(l, (names.get(l) ?? 0) + 1);
    for (const l of r.setters) setters.set(l, (setters.get(l) ?? 0) + 1);
  }
  return { names, setters };
}

function score(r, row, shared, kw) {
  let st = 0, ch = 0, how = '';
  for (const x of row.setters) if (r.setters.has(x)) {
    const n = shared.setters.get(x) ?? 1, w = n <= 2 ? 4 : n <= 6 ? 1.5 : 0.3;
    if (w > st) { st = w; how = `setter ${x}`; }
  }
  for (const c of r.chains) for (const a of row.chains) {
    const n = shared.names.get(c.chain.at(-1)) ?? 1;
    const w = c.chain.length > 1 && tail(a, c.chain) ? 3 : c.chain.length === 1 && a.at(-1) === c.chain[0] ? (n <= 2 ? 2 : n <= 6 ? 1 : 0.4) : 0;
    if (w > ch) { ch = w; if (!how || w > st) how = `property ${c.chain.join('.')}`; }
  }
  const rw = words(row.res), over = [...kw].filter(w => rw.has(w)).length / Math.max(1, kw.size);
  const e = Math.max(st, ch) + 0.25 * Math.min(st, ch);
  return { s: e, how, over, ok: st >= 4 || ch >= 3 || (e >= 1.5 && over > 0.5) };
}

export function link(traces, rows, links) {
  const shared = shares(traces);
  const usable = rows.filter(r => links.has(r.res) && !/reset|restore/.test(r.res));
  const out = new Map();
  for (const [key, r] of traces) {
    const kw = words(key);
    let best = null;
    for (const row of usable) {
      const sc = score(r, row, shared, kw);
      const t = sc.s + sc.over;
      if (sc.ok && (!best || t > best.t)) best = { ...sc, row, t };
    }
    if (best) out.set(key, best);
  }
  return out;
}

export function byName(keys, resNames) {
  const bases = [...resNames].filter(r => /_(title|label)$/.test(r)).map(r => [r, r.replace(/_(title|label)$/, '')]);
  const out = new Map();
  for (const k of keys) {
    if (!k.includes('_')) continue;
    const c = bases.filter(([, b]) => b === k || b.endsWith(`_${k}`)).map(([r, b]) => [r, b.length]).sort((a, b) => a[1] - b[1]);
    if (c.length && (c.length === 1 || c[0][1] < c[1][1])) out.set(k, c[0][0]);
  }
  return out;
}
