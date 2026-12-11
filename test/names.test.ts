import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { buildName, DEFAULT_NAME_OPTS, loadNameOpts, saveNameOpts, topRow, type NameOpts } from '../src/lib/names';
import type { Layout } from '../src/lib/types';

const sample = JSON.parse(readFileSync('fixtures/public/mini.wmlayouts.json', 'utf8')).layouts[0] as Layout;
const row = (s: string) => [...s].map(label => ({ label, width: 1, rowSpan: 1, action: { type: 'text' }, longPress: [], flick: {} }));
const lay = (top: string, extra: Partial<Layout> = {}, numberRow: string | null = null): Layout =>
  ({ id: 'x', name: 'x', langId: 'fr', layers: { letters: { rows: [row(top), row('asdf')], numberRow: numberRow ? row(numberRow) : null } }, ...extra });
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const opts = (o: Partial<NameOpts>): NameOpts => ({ ...DEFAULT_NAME_OPTS, ...o });
const day = new Date(2026, 11, 11);

describe('topRow', () => {
  it.each([['qwertyuiop', 'QWERTY'], ['azertyuiop', 'AZERTY'], ['qwertzuiop', 'QWERTZ'], ['qwfpgjluy;', 'Colemak'], ["',.pyfgcrl", 'Dvorak'], ['hjklöä', 'HJKLÖÄ']])(
    '%s reads as %s', (top, want) => expect(topRow(lay(top))).toBe(want));
  it('reads the fixture and ignores multi-character labels', () => {
    expect(topRow(sample)).toBe('QWERTY');
    expect(topRow(lay('', { layers: { letters: { rows: [[...row('⇧'), ...row('qwerty')]], numberRow: null } } }))).toBe('⇧QWERT');
  });
  it('is empty with no letters layer', () => { expect(topRow(null)).toBe(''); expect(topRow(lay('q', { layers: {} }))).toBe(''); });
});

describe('buildName', () => {
  it('builds the default from the fixture', () => {
    const n = buildName(sample, DEFAULT_NAME_OPTS, [], seeded());
    expect(n).toMatch(/^p-[a-z]+-[a-z]+-qwerty-en$/);
    expect(buildName(sample, DEFAULT_NAME_OPTS, [], seeded())).toBe(n);          // same seed, same name
  });
  it('follows the order of parts and leaves out the rest', () => {
    expect(buildName(lay('azerty'), opts({ parts: ['lang', 'top', 'prefix'] }), [])).toBe('fr-azerty-p');
    expect(buildName(lay('azerty', {}, '1234'), opts({ parts: ['prefix', 'rows', 'num', 'date'], prefix: 'pj' }), [], Math.random, day)).toBe('pj-3r-num-261211');
    expect(buildName(lay('azerty'), opts({ parts: ['top', 'num'] }), [])).toBe('azerty');
  });
  it('applies separator and case', () => {
    const o = opts({ parts: ['prefix', 'top', 'lang'], sep: ' ' });
    expect(buildName(lay('qwertz'), { ...o, case: 'keep' }, [])).toBe('p QWERTZ fr');
    expect(buildName(lay('qwertz'), { ...o, case: 'title' }, [])).toBe('P QWERTZ Fr');
    expect(buildName(lay('qwertz'), { ...o, sep: '_', case: 'lower' }, [])).toBe('p_qwertz_fr');
    expect(buildName(null, opts({ parts: ['words'], words: 1, sep: '', case: 'title' }), [], seeded())).toMatch(/^[A-Z][a-z]+$/);
  });
  it('avoids taken names, first with new words, then with a number', () => {
    const o = opts({ parts: ['prefix', 'words'] }), first = buildName(null, o, [], seeded());
    const second = buildName(null, o, [first.toUpperCase()], seeded());
    expect(second).not.toBe(first);
    expect(buildName(lay('azerty'), opts({ parts: ['top'] }), ['azerty', 'azerty-2'])).toBe('azerty-3');
  });
  it('numbers seq where it stands', () => {
    const o = opts({ parts: ['prefix', 'seq', 'top'] });
    expect(buildName(lay('azerty'), o, [])).toBe('p-1-azerty');
    expect(buildName(lay('azerty'), o, ['p-1-azerty', 'P-2-AZERTY'])).toBe('p-3-azerty');
  });
  it('still gives a name with nothing to read', () => {
    expect(buildName(null, opts({ parts: ['top', 'lang'] }), [])).toBe('layout');
    expect(buildName(lay('q', { layers: {} }), DEFAULT_NAME_OPTS, [], seeded())).toMatch(/^p-[a-z]+-[a-z]+-fr$/);
  });
  it('prints samples', () => {
    const r = seeded(7), names: string[] = [];
    for (let i = 0; i < 10; i++) names.push(buildName(sample, DEFAULT_NAME_OPTS, names, r));
    console.log(names.join('\n'));
    expect(new Set(names).size).toBe(10);
  });
});

describe('stored options', () => {
  const mem = new Map<string, string>();
  const ls = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
  afterEach(() => { mem.clear(); delete (globalThis as any).localStorage; });
  it('round-trips, drops unknown parts and survives bad JSON', () => {
    expect(loadNameOpts()).toEqual(DEFAULT_NAME_OPTS);                           // no storage at all
    (globalThis as any).localStorage = ls;
    saveNameOpts(opts({ prefix: 'pj', parts: ['top', 'words'] }));
    expect(loadNameOpts()).toEqual(opts({ prefix: 'pj', parts: ['top', 'words'] }));
    mem.set('xol.nameOpts', JSON.stringify({ parts: ['top', 'bogus'] }));
    expect(loadNameOpts().parts).toEqual(['top']);
    mem.set('xol.nameOpts', '{nope');
    expect(loadNameOpts()).toEqual(DEFAULT_NAME_OPTS);
  });
});
