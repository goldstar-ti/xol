import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { chunksOf, searchIndex } from '../scripts/manual-search.mjs';

const pages = join(__dirname, '../public/manual/pages');
const shots = join(__dirname, '../public/manual/shots');
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = walk(pages);
const all = files.map(f => JSON.parse(readFileSync(f, 'utf8')));
const TYPES = new Set(['p', 'h', 'list', 'li', 'code', 'icode', 'strong', 'em', 'del', 'link', 'table', 'quote', 'hr', 'aside', 'shot', 'settings-path', 'keycap', 'flavor', 'since', 'steps', 'tabs', 'tab', 'card', 'link-card', 'unsupported']);

type Node = string | { t: string; c?: Node[]; v?: string; id?: string; missing?: boolean; head?: Node[][]; rows?: Node[][][] };
function* nodes(n: Node | Node[]): Generator<Exclude<Node, string> | string> {
  if (Array.isArray(n)) { for (const x of n) yield* nodes(x); return; }
  yield n;
  if (typeof n === 'string') return;
  yield* nodes(n.c ?? []);
  for (const row of [n.head ?? [], ...(n.rows ?? [])]) for (const cell of row) yield* nodes(cell);
}

describe('manual snapshot', () => {
  it('has every page with a title and a body', () => {
    expect(all.length).toBe(238);
    for (const p of all) { expect(typeof p.title).toBe('string'); expect(p.title.length).toBeGreaterThan(0); expect(Array.isArray(p.body)).toBe(true); expect(p.body.length).toBeGreaterThan(0); }
  });
  it('has the file of every shot that is not missing', () => {
    for (const p of all) for (const n of nodes(p.body)) if (typeof n !== 'string' && n.t === 'shot' && !n.missing) expect(existsSync(join(shots, `${n.id}.light.webp`)), `${p.path}: ${n.id}`).toBe(true);
  });
  it('uses only the known node types', () => {
    for (const p of all) for (const n of nodes(p.body)) if (typeof n !== 'string') expect(TYPES.has(n.t), `${p.path}: ${n.t}`).toBe(true);
  });
  it('carries no script or module import in its text', () => {
    for (const p of all) for (const n of nodes(p.body)) if (typeof n === 'string') expect(n, p.path).not.toMatch(/<script|^\s*import\s.*\sfrom\s/m);
  });
  it('is not imported by the parser packages in src', () => {
    const bad = /mdast-util|micromark|remark|unified/;
    for (const f of walk(join(__dirname, '../src')).filter(f => /\.(tsx?|jsx?)$/.test(f))) expect(readFileSync(f, 'utf8'), f).not.toMatch(bad);
  });
  it('cuts a page into one chunk per ## and ### section, keeping alt text and dropping markup', () => {
    const h = (d: number, id: string, t: string) => ({ t: 'h', d, id, c: [t] });
    const page = { path: 'a/b', title: 'Page', body: [
      { t: 'p', c: ['Intro with ', { t: 'strong', c: ['bold'] }, ' text.'] },
      h(2, 'one', 'One'), { t: 'p', c: ['First.'] }, { t: 'shot', id: 's', alt: 'A picture of the bar.' },
      h(3, 'sub', 'Sub'), { t: 'list', c: [{ t: 'li', c: ['Item A'] }, { t: 'li', c: ['Item B'] }] },
      h(4, 'deep', 'Deep'), { t: 'p', c: ['Stays in Sub.'] },
      h(2, 'two', 'Two'), { t: 'p', c: ['Last.'] },
    ] };
    const c: { anchor: string; text: string; heading: string }[] = chunksOf(page);
    expect(c.map(x => x.anchor)).toEqual(['', 'one', 'sub', 'two']);
    expect(c[0]).toEqual({ path: 'a/b', anchor: '', title: 'Page', heading: '', text: 'Intro with bold text.' });
    expect(c[1].text).toBe('First. A picture of the bar.');
    expect(c[2].text).toBe('Item A Item B Deep Stays in Sub.');
    expect(c[3]).toMatchObject({ heading: 'Two', text: 'Last.' });
  });
  it('makes one chunk with an empty anchor for a page with no ## heading, and sorts by path', () => {
    const idx = searchIndex([{ path: 'z', title: 'Z', body: ['Plain.'] }, { path: 'a', title: 'A', body: [{ t: 'p', c: ['Only text.'] }] }]);
    expect(idx).toEqual({ version: 1, chunks: [{ path: 'a', anchor: '', title: 'A', heading: '', text: 'Only text.' }, { path: 'z', anchor: '', title: 'Z', heading: '', text: 'Plain.' }] });
  });
  it('has a search.json with a chunk for every page', () => {
    const s = JSON.parse(readFileSync(join(__dirname, '../public/manual/search.json'), 'utf8'));
    expect(s.version).toBe(1);
    expect(new Set(s.chunks.map((x: { path: string }) => x.path)).size).toBe(all.length);
  });
});
