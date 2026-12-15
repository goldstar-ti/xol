import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = 'src/styles';
const files = (re: RegExp) => readdirSync(DIR).filter(f => re.test(f)).map(f => [`${DIR}/${f}`, readFileSync(`${DIR}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')] as const);
// Every line of the file that holds `bad`, as "file:line text".
const hits = (re: RegExp, bad: RegExp, drop?: RegExp) => files(re).flatMap(([f, css]) =>
  css.split('\n').flatMap((line, i) => { const rest = drop ? line.replace(drop, '') : line; return bad.test(rest) ? [`${f}:${i + 1} ${line.trim().slice(0, 90)}`] : []; }));

// Each plain `.class { }` rule head, as "class file". A class defined in two files is two components sharing one name:
// the later file's rules land on both. P6.6's hints `.xo-stage` centred the card canvas's `.xo-stage` and shrank it to 32 px.
const heads = () => [['src/app.css', readFileSync('src/app.css', 'utf8')] as const, ...files(/\.css$/)].flatMap(([f, css]) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap(m => m[1].split(',').map(s => s.trim()))
    .filter(s => /^\.[\w-]+$/.test(s)).map(s => [s, f] as const));

describe('Workbench and app CSS', () => {
  it('defines each class in one file only', () => {
    const owners = new Map<string, Set<string>>();
    for (const [c, f] of heads()) owners.set(c, (owners.get(c) ?? new Set()).add(f));
    expect([...owners].filter(([, fs]) => fs.size > 1).map(([c, fs]) => `${c} in ${[...fs].join(' and ')}`)).toEqual([]);
  });
  // A fixed-height box that clips is a drawing surface. In a flex column (every card body is one) it would shrink below
  // its height and clip silently: the key popup scene once drew 104 of its 236 px. flex: none keeps it whole, so a short
  // card scrolls instead. An absolutely positioned box is not a flex item, so it is exempt.
  it('keeps every fixed-height clipping box from shrinking in a flex column', () => {
    const rules = [['src/app.css', readFileSync('src/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')] as const, ...files(/^(wb|app)-.*\.css$/)]
      .flatMap(([f, css]) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [f, m[1].trim(), m[2]] as const));
    const surfaces = rules.filter(([, , d]) => /(^|;)\s*height:/.test(d) && /overflow:\s*(hidden|clip)/.test(d) && !/position:\s*absolute/.test(d));
    expect(surfaces.length).toBeGreaterThan(2);
    expect(surfaces.filter(([, , d]) => !/flex:\s*none/.test(d)).map(([f, s]) => `${s} in ${f}`)).toEqual([]);
  });
  // Space between boxes belongs to their container's gap (docs/AUDIT.md, Spacing contract). A box that brings its own
  // vertical margin spaces itself, and its neighbours then disagree: the resume notice sat 12 px under the top bar and
  // flush on the drop area. An absolutely positioned box is out of flow, and `margin: auto` centres rather than spaces.
  it('sets a vertical margin only where docs/AUDIT.md allows one', () => {
    const allowed = [...readFileSync('docs/AUDIT.md', 'utf8').matchAll(/^- margin `([^`]+)`/gm)].map(m => m[1]);
    const rules = [['src/app.css', readFileSync('src/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')] as const, ...files(/^(wb|app)-.*\.css$/)]
      .flatMap(([f, css]) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [f, m[1].trim(), m[2]] as const));
    const vertical = (d: string) => [...d.matchAll(/(?:^|;)\s*margin(-top|-bottom|-block(?:-start|-end)?)?\s*:\s*([^;]+)/g)].some(([, side, v]) => {
      const parts = v.trim().split(/\s+/), ys = side ? (side === '-block' ? parts : [parts[0]]) : [parts[0], parts[2] ?? parts[0]];
      return ys.some(y => y !== '0' && y !== 'auto');
    });
    expect(rules.filter(([, sel, d]) => vertical(d) && !/position:\s*absolute/.test(d) && !allowed.includes(sel)).map(([f, sel]) => `${sel} in ${f}`)).toEqual([]);
  });
  it('has files to check', () => { expect(files(/^wb-.*\.css$/).length).toBeGreaterThan(2); expect(files(/^app-.*\.css$/).length).toBeGreaterThan(3); });
  it('has no raw px value outside a custom property definition', () => {
    const drop = /--[\w-]+\s*:[^;}]*/g, appCss = readFileSync('src/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(hits(/^(wb|app)-.*\.css$/, /\d(px)\b/, drop)).toEqual([]);
    expect(appCss.split('\n').flatMap((line, i) => /\d(px)\b/.test(line.replace(drop, '')) ? [`src/app.css:${i + 1} ${line.trim().slice(0, 90)}`] : [])).toEqual([]);
  });
  // PJ: the default arrow everywhere except a text box (text), help and a resize edge. wb-base.css sets default once and the rest inherit it.
  it('sets only the cursors the display rule allows', () => {
    const app = [['src/app.css', readFileSync('src/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')] as const, ...files(/^(wb|app)-.*\.css$/)];
    const bad = app.flatMap(([f, css]) => css.split('\n').flatMap((line, i) => [...line.matchAll(/cursor:\s*([^;}]+)/g)].filter(m => !/^(default|text|help|nwse-resize|nesw-resize|row-resize|col-resize)$/.test(m[1].trim())).map(m => `${f}:${i + 1} cursor: ${m[1].trim()}`)));
    expect(bad).toEqual([]);
    expect(app.flatMap(([, css]) => [...css.matchAll(/cursor:\s*default/g)]).length).toBe(1);
  });
  it('has no NOBBIE class or token in app.css or any app or wb file', () => {
    const old = new RegExp(`\\.${'ng'}-|--${'nb'}-`);   // spelt in pieces so a sweep for the old names finds nothing here
    expect(hits(/^(app|wb)-.*\.css$/, old)).toEqual([]);
    expect(readFileSync('src/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => old.test(l))).toEqual([]);
  });
});
