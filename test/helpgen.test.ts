import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BLANK_KEY } from '../src/schema/key.fields';
// @ts-expect-error a plain script with no types
import { areas } from '../scripts/helpgen/areas.mjs';
// @ts-expect-error a plain script with no types
import { facts } from '../scripts/helpgen/context.mjs';
// @ts-expect-error a plain script with no types
import { parse } from '../scripts/helpgen/cli.mjs';
// @ts-expect-error a plain script with no types
import { cost } from '../scripts/helpgen/prices.mjs';

const root = join(__dirname, '..');
const all: Record<string, string[]> = areas(root);

describe('helpgen areas', () => {
  it('lists 45 entries in the keys area: 40 key fields and 5 concepts', () => {
    expect(all.keys).toHaveLength(45);
    expect(all.keys.filter(i => i.startsWith('key:')).map(i => i.slice(4))).toEqual(Object.keys(BLANK_KEY));
    expect(all.keys.filter(i => i.startsWith('concept:'))).toHaveLength(5);
  });

  it('counts every other area from the catalogue groups, theme fields and action types', () => {
    for (const a of ['look', 'feel', 'layout', 'text', 'tools', 'data', 'theme', 'actions']) expect(all[a].length).toBeGreaterThan(0);
    expect(new Set(Object.values(all).flat()).size).toBe(Object.values(all).flat().length);
  });

  it('builds facts for every id without reading an export', () => {
    for (const id of Object.values(all).flat()) expect(facts(root, id).text).toContain(`Entry id: ${id}`);
  });
});

describe('helpgen entry', () => {
  it('has the same field names in the schema and in helptypes.ts', () => {
    const schema = JSON.parse(readFileSync(join(root, 'scripts/helpgen/entry.schema.json'), 'utf8'));
    const type = readFileSync(join(root, 'src/lib/helptypes.ts'), 'utf8');
    const body = type.slice(type.indexOf('export type Entry = {'));
    const names = [...body.matchAll(/^ {2}(\w+)\??:/gm)].map(m => m[1]);
    expect(names.sort()).toEqual(Object.keys(schema.properties).sort());
  });
});

describe('helpgen safety', () => {
  it('has no string shaped like an API key under scripts/helpgen/', () => {
    const dir = join(root, 'scripts/helpgen');
    for (const f of [...readdirSync(dir), '../helpgen.mjs']) expect(readFileSync(join(dir, f), 'utf8')).not.toMatch(/sk-[a-z]+-[A-Za-z0-9_-]{8,}/);
  });

  it('keeps every helpgen source under 150 lines', () => {
    const dir = join(root, 'scripts/helpgen');
    for (const f of readdirSync(dir)) expect(readFileSync(join(dir, f), 'utf8').split('\n').length).toBeLessThan(150);
  });

  it('parses a budget and rejects a bad one', () => {
    expect(parse(['send', '--area', 'keys', '--budget', '2.5']).budget).toBe(2.5);
    expect(() => parse(['send', '--budget', 'free'])).toThrow();
  });

  it('prices batch usage at half the standard rate', () => {
    const u = { input_tokens: 1e6, output_tokens: 1e6 };
    expect(cost('claude-opus-5-5', u, false)).toBeCloseTo(24);
    expect(cost('claude-opus-5-5', u, true)).toBeCloseTo(12);
  });
});
