import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { main } from '../scripts/helpgen-plan/main.mjs';
// @ts-expect-error a plain script with no types
import { validate } from '../scripts/helpgen-plan/validate.mjs';
// @ts-expect-error a plain script with no types
import { areas } from '../scripts/helpgen/areas.mjs';

const repo = join(__dirname, '..');
let work: string, out: string[];
const run = (...argv: string[]) => main(argv, { repo, work, log: (s: string) => out.push(s), getClient: async () => { throw new Error('A client was made.'); } }) as Promise<number>;
const plan = (a: string, ...p: string[]) => join(work, '.helpgen', 'plan', a, ...p);
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
const entries = () => json(join(work, 'src/schema/help/keys.json'));
const keys = areas(repo).keys as string[];
const files = (a: string, pre: string) => readdirSync(plan(a)).filter(f => f.startsWith(pre) && /-\d+\.json$/.test(f)).sort();

// A value that satisfies a schema, enough for these tests.
const gen = (s: any): any => s.anyOf ? gen(s.anyOf[s.anyOf.length - 1]) : s.enum ? s.enum[0] : [].concat(s.type)[0] === 'object' ? Object.fromEntries((s.required ?? []).map((k: string) => [k, gen(s.properties[k])])) : [].concat(s.type)[0] === 'array' ? [] : [].concat(s.type)[0] === 'boolean' ? false : [].concat(s.type)[0] === 'null' ? null : 'x';
const answer = (file: string, pick: (it: any) => any) => writeFileSync(plan('keys', file.replace('.json', '.out.json')), JSON.stringify(Object.fromEntries(json(plan('keys', file)).items.map((it: any) => [it.id, pick(it)]))));

beforeEach(() => { work = mkdtempSync(join(tmpdir(), 'helpplan-')); out = []; });
afterEach(() => rmSync(work, { recursive: true, force: true }));

describe('helpgen-plan prep', () => {
  it('writes writer files covering every keys id once, with a readable brief', async () => {
    expect(await run('prep', '--area', 'keys', '--size', '20')).toBe(0);
    const items = files('keys', 'writer').flatMap(f => json(plan('keys', f)).items);
    expect(items.map((i: any) => i.id).sort()).toEqual([...keys].sort());
    for (const i of items) {
      expect(i.sourceHash).toHaveLength(12);
      expect(i.system.length).toBeGreaterThan(0);
      expect(i.user.length).toBeGreaterThan(0);
      expect(i.schema.required.length).toBeGreaterThan(0);
    }
    const md = readFileSync(plan('keys', 'writer-1.md'), 'utf8');
    expect(md).toContain(`OUTPUT FILE: ${plan('keys', 'writer-1.out.json')}`);
    expect(md).toContain('===== END =====');
    expect(await run('prep', '--area', 'nope')).toBe(2);
  });
  it('lists only the unwritten ids after a partial merge', async () => {
    await run('prep', '--area', 'keys', '--size', '1000');
    const p = json(plan('keys', 'writer-1.json'));
    writeFileSync(plan('keys', 'writer-1.out.json'), JSON.stringify(Object.fromEntries(p.items.slice(0, 3).map((it: any) => [it.id, gen(it.schema)]))));
    await run('merge', '--area', 'keys');
    await run('prep', '--area', 'keys', '--size', '1000');
    const left = json(plan('keys', 'writer-1.json')).items.map((i: any) => i.id);
    expect(left).toEqual(keys.slice(3));
  });
});

describe('helpgen-plan merge', () => {
  it('applies writer and checker answers and is safe to rerun', async () => {
    await run('prep', '--area', 'keys', '--size', '1000');
    const p = json(plan('keys', 'writer-1.json')), [a, b] = p.items.slice(0, 2);
    writeFileSync(plan('keys', 'writer-1.out.json'), JSON.stringify({ [a.id]: gen(a.schema), [b.id]: gen(b.schema) }));
    expect(await run('merge', '--area', 'keys')).toBe(1);
    const e = entries()[a.id];
    expect(e).toMatchObject({ status: 'draft', shots: [], sourceHash: a.sourceHash });
    for (const k of ['path', 'route', 'since', 'manual']) expect(e).toHaveProperty(k);
    expect(await run('prep-check', '--area', 'keys')).toBe(0);
    const c = json(plan('keys', 'checker-1.json'));
    expect(c.items.map((i: any) => i.id).sort()).toEqual([a.id, b.id].sort());
    expect(c.items[0].entryHash).toHaveLength(12);
    writeFileSync(plan('keys', 'checker-1.out.json'), JSON.stringify({ [a.id]: { verdict: 'ok', reasons: [] }, [b.id]: { verdict: 'flag', reasons: ['x'] } }));
    await run('merge', '--area', 'keys');
    expect(entries()[a.id].status).toBe('checked');
    expect(entries()[b.id]).toMatchObject({ status: 'flagged', reasons: ['x'] });
    await run('merge', '--area', 'keys');
    expect(entries()[a.id].status).toBe('checked');
    await run('status', '--area', 'keys');
    expect(out.at(-1)).toMatch(/1 checked, 1 flagged/);
  });
  it('skips bad answers, names them, and still applies the good ones', async () => {
    await run('prep', '--area', 'keys', '--size', '1000');
    const [a, b, c] = json(plan('keys', 'writer-1.json')).items;
    const missing = gen(a.schema); delete missing.title;
    writeFileSync(plan('keys', 'writer-1.out.json'), JSON.stringify({ [a.id]: missing, [b.id]: { ...gen(b.schema), extra: 1 }, [c.id]: gen(c.schema) }));
    out = [];
    expect(await run('merge', '--area', 'keys')).toBe(1);
    expect(Object.keys(entries())).toEqual([c.id]);
    const log = out.join('\n');
    expect(log).toContain(`writer writer-1.json ${a.id}: invalid: $: missing required title`);
    expect(log).toContain('unexpected property extra');
    const failed = json(plan('keys', 'failed.json'));
    expect(failed.map((f: any) => f.id)).toContain(a.id);
    expect(failed.map((f: any) => f.id)).toContain(b.id);
  });
  it('reports an item whose source hash changed and writes nothing', async () => {
    await run('prep', '--area', 'keys', '--size', '1000');
    const p = json(plan('keys', 'writer-1.json'));
    p.items[0].sourceHash = '000000000000';
    writeFileSync(plan('keys', 'writer-1.json'), JSON.stringify(p));
    answer('writer-1.json', it => gen(it.schema));
    out = [];
    await run('merge', '--area', 'keys');
    expect(out.join('\n')).toContain(`writer writer-1.json ${p.items[0].id}: source changed`);
    expect(entries()[p.items[0].id]).toBeUndefined();
  });
  it('reports a missing and an unparseable out file', async () => {
    await run('prep', '--area', 'keys', '--size', '1000');
    out = [];
    expect(await run('merge', '--area', 'keys')).toBe(1);
    expect(out.join('\n')).toMatch(/writer-1\.json .*: no answer/);
    writeFileSync(plan('keys', 'writer-1.out.json'), '{nope');
    out = [];
    await run('merge', '--area', 'keys');
    expect(out.join('\n')).toMatch(/unparseable out file/);
  });
});

describe('helpgen-plan survey', () => {
  it('writes one file per area, merges answers and approves them', async () => {
    expect(await run('prep-survey')).toBe(0);
    const names = readdirSync(plan('survey')).filter(f => f.endsWith('.json') && !f.includes('.out.'));
    expect(names.length).toBeGreaterThan(1);
    for (const f of names) {
      expect(existsSync(plan('survey', f.replace('.json', '.md')))).toBe(true);
      writeFileSync(plan('survey', f.replace('.json', '.out.json')), JSON.stringify({ guide: 'g', glossary: [{ term: 't', meaning: 'm' }], dependencies: [{ from: 'a', to: 'b', note: 'n' }] }));
    }
    expect(await run('merge-survey')).toBe(0);
    expect(await run('approve-survey')).toBe(0);
    const c = json(join(work, 'src/schema/help/concepts.json'));
    expect(c.guide).toHaveLength(names.length);
    expect(c.glossary).toHaveLength(names.length);
    expect(c.dependencies).toHaveLength(names.length);
    writeFileSync(plan('survey', names[0].replace('.json', '.out.json')), '{"guide":1}');
    expect(await run('merge-survey')).toBe(1);
  });
});

describe('validate', () => {
  it('handles type unions, anyOf, enum, additionalProperties and nested paths', () => {
    expect(validate({ type: ['string', 'null'] }, null)).toEqual([]);
    expect(validate({ type: ['string', 'null'] }, 3)[0]).toMatch(/^\$: expected string or null, got number/);
    expect(validate({ anyOf: [{ type: 'object', required: ['a'] }, { type: 'null' }] }, 'x')).toHaveLength(1);
    expect(validate({ anyOf: [{ type: 'object', required: ['a'] }, { type: 'null' }] }, null)).toEqual([]);
    expect(validate({ enum: ['ok', 'flag'] }, 'bad')[0]).toMatch(/not one of/);
    expect(validate({ type: 'integer' }, 1.5)).toHaveLength(1);
    expect(validate({ type: 'object', additionalProperties: false, properties: { a: { type: 'string' } } }, { a: 'x', b: 1 })).toEqual(['$: unexpected property b']);
    const s = { type: 'object', properties: { l: { type: 'array', items: { type: 'object', required: ['t'], properties: { t: { type: 'string' } } } } } };
    expect(validate(s, { l: [{ t: 'a' }, { t: 2 }] })).toEqual(['$.l[1].t: expected string, got number']);
    expect(validate(s, { l: [{}] })).toEqual(['$.l[0]: missing required t']);
  });
});
