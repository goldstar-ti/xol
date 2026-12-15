import { describe, expect, it } from 'vitest';
import { applyPreset, clean, cleanPresets, DEFAULTS, deletePreset, FONT_IDS, greyed, LIMITS, savePreset, toVars, type Reading } from '../src/lib/reading';

const r = (patch: Partial<Reading>): Reading => ({ ...DEFAULTS, ...patch });

describe('reading settings', () => {
  it('has the defaults the plan names, with the entry size matching today', () => {
    expect(DEFAULTS).toMatchObject({ theme: 'app', font: 'interface', size: 12, lineHeight: 1.45, measure: null, width: 100, weight: 400, tracking: 0, wordSpacing: 0, paraSpacing: 0.5, align: 'start', hyphens: false, columns: 1, opsz: true, grade: 0, text: null, tableSize: null, codeFont: null });
    expect(clean(null)).toEqual(DEFAULTS);
  });
  it('gives each bad saved field its default and keeps a good one', () => {
    const got = clean({ theme: 'neon', font: 7, size: 'big', lineHeight: 1.7, measure: 'wide', align: 'centre', hyphens: 'yes', opsz: false, text: 'red', background: '#ABCDEF', tableFont: 'comic', codeFont: 'mono', columns: NaN });
    expect(got).toEqual({ ...DEFAULTS, lineHeight: 1.7, opsz: false, background: '#abcdef', codeFont: 'mono' });
  });
  it('clamps numbers and snaps them to their step', () => {
    expect(clean({ size: 400, lineHeight: 1.47, measure: 62, weight: 5000, tracking: -1, columns: 2.6, grade: 14, width: 3 })).toMatchObject({ size: 40, lineHeight: 1.45, measure: 60, weight: 1000, tracking: -0.05, columns: 3, grade: 10, width: 25 });
    for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) expect(LIMITS[k].min).toBeLessThan(LIMITS[k].max);
  });
  it('greys the axes each font lacks, with a reason', () => {
    const axes = (f: (typeof FONT_IDS)[number]) => Object.keys(greyed(r({ font: f }))).sort();
    expect(axes('interface')).toEqual(['grade', 'opsz', 'width']);
    expect(axes('roboto-flex')).toEqual([]);
    expect(axes('literata')).toEqual(['grade', 'width']);
    expect(axes('atkinson')).toEqual(['grade', 'opsz', 'width']);
    expect(axes('own')).toEqual(['grade', 'opsz', 'width']);
    expect(greyed(r({ font: 'literata' })).width).toBe('Literata has no width axis.');
  });
  it('leaves out untouched and greyed variables and clamps the weight into the font range', () => {
    expect(toVars(DEFAULTS)).toEqual({});
    const lit = toVars(r({ font: 'literata', width: 75, grade: 50, opsz: false, weight: 1000, size: 20 }));
    expect(lit).toMatchObject({ '--xo-read-weight': '900', '--xo-read-size': 'calc(20px * var(--wb-tscale, 1))', '--xo-read-opsz': 'none' });
    expect(Object.keys(lit)).not.toContain('--xo-read-width');
    expect(Object.keys(lit)).not.toContain('--xo-read-grade');
    expect(toVars(r({ font: 'atkinson', weight: 900 }))['--xo-read-weight']).toBe('800');
    const rf = toVars(r({ font: 'roboto-flex', width: 75, grade: -50, measure: 60, columns: 2, align: 'justify', hyphens: true, text: '#112233', codeFont: 'mono' }));
    expect(rf).toMatchObject({ '--xo-read-width': '75%', '--xo-read-grade': '"GRAD" -50', '--xo-read-measure': '60ch', '--xo-read-cols': '2', '--xo-read-align': 'justify', '--xo-read-hyphens': 'auto', '--xo-read-text': '#112233', '--xo-read-code-font': 'var(--wb-mono)' });
    expect(rf['--xo-read-font']).toContain('Roboto Flex Variable');
  });
  it('saves, replaces by name, deletes and applies presets, dropping a field that no longer exists', () => {
    let list = savePreset([], 'Big', r({ size: 21 }));
    list = savePreset(list, 'Small', r({ size: 10 }));
    list = savePreset(list, 'Big', r({ size: 30 }));
    expect(list.map(p => [p.name, p.reading.size])).toEqual([['Big', 30], ['Small', 10]]);
    expect(savePreset(list, '  ', DEFAULTS)).toBe(list);
    expect(deletePreset(list, 'Big').map(p => p.name)).toEqual(['Small']);
    expect(applyPreset(list, 'Small')?.size).toBe(10);
    expect(applyPreset(list, 'Nope')).toBeUndefined();
    const old = cleanPresets([{ name: 'Old', reading: { size: 18, retired: true } }, { name: 5 }, 'x']);
    expect(old).toHaveLength(1);
    expect(applyPreset(old, 'Old')).toEqual({ ...DEFAULTS, size: 18 });
    expect(Object.keys(applyPreset(old, 'Old')!)).not.toContain('retired');
  });
});
