import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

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
});
