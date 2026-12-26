// Every setting that says it has a live picture must change that picture. Prints how many settings have one.
import fs from 'fs';
import { build } from 'vite';
import { ok, OUT } from './lib.mjs';
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/draw.entry.tsx`, `export { renderToStaticMarkup as html } from 'react-dom/server'; export * from '../../src/live'; export { MIX } from '../../src/find'; export { ROWS, THEMES, BUILTIN, starter } from '../../src/core/doc';`);
globalThis.window = { matchMedia: () => ({ matches: false }), addEventListener() {}, setTimeout, clearTimeout };
await build({ configFile: false, logLevel: 'error', build: { ssr: `${OUT}/draw.entry.tsx`, outDir: `${OUT}/draw`, rollupOptions: { output: { entryFileNames: 'draw.js' } } }, ssr: { noExternal: true } });
const { html, draw, drawn, MIX, ROWS, THEMES, BUILTIN, starter } = await import(`${OUT}/draw/draw.js`), t = THEMES.find(x => x.id === 'builtin_snow'), lay = BUILTIN[0];
// Three that look alike at rest on purpose: Shift is up, three tools never need to scroll, and a button's own size starts out the same as the toolbar's.
const FEW = { key_label_case: 2, toolbar_greedy: 2, toolbar_strip_own_size: 1 };
const same = [], broken = [], tally = {}, looks = ROWS.filter(r => r.c === 'k' && r.u !== 'o');
for (const r of ROWS.filter(r => drawn(r.k))) {
  const vs = r.u === 'b' ? [false, true] : r.u === 'c' ? r.o.map(o => o[0]) : r.u === 'n' ? [0, .2, .4, .5, .6, .8, 1].map(x => +(r.r[0] + Math.round((r.r[1] - r.r[0]) * x / r.r[2]) * r.r[2]).toFixed(3)) : [];
  const out = new Set(), many = Math.min(3, vs.length); let sk;
  for (const v of vs) { const d = starter(); for (const [k, x] of Object.entries(MIX[r.k]?.write[v] ?? { [r.k]: v })) d.settings[k] = { type: r.t, value: x }; try { const p = draw(r.k, d, t, lay, 500), m = html(p.el); if (!(p.h > 20) || /NaN|undefined/.test(m)) broken.push(`${r.k}=${v} ${p.h} ${m.match(/.{30}(NaN|undefined).{10}/)?.[0]}`); out.add(m + p.h); sk = p.sketch; } catch (e) { broken.push(`${r.k}=${v} ${e.message}`); } }
  (tally[sk ? 'sketch' : 'true to size'] ??= []).push(r.k); if (out.size < Math.min(many, FEW[r.k] ?? 3)) same.push(`${r.k} ${out.size}/${many}`);
}
ok(`every drawing renders (${broken.length} broken)`, !broken.length); if (broken.length) console.log(broken.join('\n'));
ok(`every drawing changes with its setting (${same.length} do not)`, !same.length); if (same.length) console.log(same.join('\n'));
const none = looks.filter(r => !drawn(r.k)); const only = l => l.filter(k => looks.some(r => r.k === k)).length; console.log('appearance settings you can change here:', looks.length, '| true to size', only(tally['true to size']), '| sketch', only(tally.sketch), '| none', none.length);
fs.writeFileSync(`${OUT}/previews.json`, JSON.stringify({ ...tally, none: none.map(r => r.k) }, null, 1)); console.log('none:', none.map(r => r.k).join(' '));
