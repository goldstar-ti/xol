import { describe, expect, it } from 'vitest';
import { fieldOf, rangeText, sectionOf, valueLines, type MNode } from '../src/lib/help';
import { range } from '../src/lib/preview';
import type { Entry } from '../src/lib/helptypes';

const base: Entry = { id: 'setting:x', title: 'X', kind: 'setting', summary: 'S', tryIt: 'T', technical: '', path: [], route: null, since: null, depends: [], affects: [], manual: [], shots: [], status: 'draft', confirmed: true, basis: '', sourceHash: 'h' };

describe('help entry value lines', () => {
  it('draws a toggle as On and Off', () => {
    expect(valueLines({ ...base, onOff: { on: 'It buzzes.', off: 'It is quiet.' } })).toEqual([{ label: 'On', text: 'It buzzes.' }, { label: 'Off', text: 'It is quiet.' }]);
  });
  it('draws a list as one line per option', () => {
    expect(valueLines({ ...base, options: [{ name: 'A', meaning: 'One.' }, { name: 'B', meaning: 'Two.' }] })).toEqual([{ label: 'A', text: 'One.' }, { label: 'B', text: 'Two.' }]);
  });
  it('draws a number with the range read live from preview.ts', () => {
    const r = range('arrow_row_height') as unknown as { min: number; max: number; step: number; unit: string };
    expect(valueLines({ ...base, id: 'setting:arrow_row_height', values: [{ value: '0', meaning: 'Off.' }] }))
      .toEqual([{ label: '0', text: 'Off.' }, { label: 'Range', text: `${r.min} to ${r.max} ${r.unit}, in steps of ${r.step}` }]);
    expect(rangeText('setting:arrow_row_height')).toContain(`${r.max}`);
  });
  it('adds no range for a field without one', () => { expect(valueLines(base)).toEqual([]); });
  it('names the field the way preview.ts does', () => { expect([fieldOf('setting:a'), fieldOf('theme:b'), fieldOf('key:c')]).toEqual(['a', 'theme.b', 'key.c']); });
});

describe('manual sections', () => {
  const h = (d: number, id: string): MNode => ({ t: 'h', d, id, c: [id] }), p: MNode = { t: 'p', c: ['x'] };
  const body = [p, h(2, 'a'), p, h(3, 'a1'), p, h(2, 'b'), p];
  it('takes a heading and what is under it, up to the next heading of the same level', () => {
    expect(sectionOf(body, 'a')).toEqual(body.slice(1, 5));
    expect(sectionOf(body, 'b')).toEqual(body.slice(5));
    expect(sectionOf(body, 'a1')).toEqual(body.slice(3, 5));
  });
  it('returns the whole page with no anchor and nothing for a missing one', () => { expect(sectionOf(body, '')).toBe(body); expect(sectionOf(body, 'zz')).toEqual([]); });
});
