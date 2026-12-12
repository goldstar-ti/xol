import { describe, expect, it } from 'vitest';
import { changedKeys, choose, dropIndex, entries, num, reorderKey, visible } from '../src/lib/keytable';
import { move } from '../src/lib/ops';
import type { Key, Layer } from '../src/lib/types';

const key = (label: string, type = 'text', hint?: string) => ({ label, width: 1, rowSpan: 1, action: { type }, longPress: [], flick: {}, hint }) as Key;
const layer = (): Layer => ({ numberRow: [key('1'), key('2')], rows: [[key('a'), key('b'), key('c')], [key('d'), key('e', 'enter', 'go')]] }) as Layer;

describe('range selection', () => {
  it('runs in reading order across rows, number row first', () => {
    expect(choose(layer(), [], '-1:1', '1:0', true, false)).toEqual(['-1:1', '0:0', '0:1', '0:2', '1:0']);
  });
  it('is the same whichever end is the anchor', () => {
    expect(choose(layer(), [], '1:0', '0:1', true, false)).toEqual(choose(layer(), [], '0:1', '1:0', true, false));
  });
  it('adds to the selection with a toggle, toggles one key, and selects one key plainly', () => {
    expect(choose(layer(), ['1:1'], '0:0', '0:1', true, true)).toEqual(['1:1', '0:0', '0:1']);
    expect(choose(layer(), ['0:0', '0:1'], null, '0:0', false, true)).toEqual(['0:1']);
    expect(choose(layer(), ['0:0', '0:1'], null, '1:0', false, false)).toEqual(['1:0']);
  });
  it('falls back to one key when there is no anchor', () => { expect(choose(layer(), [], null, '0:2', true, false)).toEqual(['0:2']); });
});

describe('filter', () => {
  const show = (mode: 'All' | 'Selected' | 'Changed', q = '', sel: string[] = [], ch = new Set<string>()) => visible(layer(), mode, q, sel, ch).map(e => e.a);
  it('matches label, action and hint', () => {
    expect(show('All', 'B')).toEqual(['0:1']);
    expect(show('All', 'enter')).toEqual(['1:1']);
    expect(show('All', 'go')).toEqual(['1:1']);
  });
  it('lists everything for an empty filter, and nothing for no match', () => {
    expect(show('All')).toHaveLength(7);
    expect(show('All', 'zzz')).toEqual([]);
  });
  it('shows the selected or changed keys only, and combines with the filter', () => {
    expect(show('Selected', '', ['0:2', '1:0'])).toEqual(['0:2', '1:0']);
    expect(show('Changed', '', [], new Set(['-1:0']))).toEqual(['-1:0']);
    expect(show('Selected', 'c', ['0:2', '1:0'])).toEqual(['0:2']);
  });
  it('numbers the rows in reading order', () => { expect(entries(layer()).map(e => `${e.n}:${e.row}:${e.col}`).slice(1, 4)).toEqual(['2:N:2', '3:1:1', '4:1:2']); });
});

describe('changed set', () => {
  it('is empty for an untouched layer and names the edited and added keys', () => {
    const base = layer(), l = structuredClone(base);
    expect(changedKeys(base, l).size).toBe(0);
    l.rows[0][1].label = 'x'; l.numberRow![0].width = 2; l.rows[1].push(key('f'));
    expect([...changedKeys(base, l)]).toEqual(['-1:0', '0:1', '1:2']);
  });
  it('treats a layer with no original as all changed', () => { expect(changedKeys(undefined, layer()).size).toBe(7); });
});

describe('selection after a grip drop', () => {
  const at = (l: Layer, a: string) => entries(l).find(e => e.a === a)!;
  it('follows the moved key to its new address, forward and back', () => {
    const l = layer(), sel = reorderKey(l, at(l, '0:0'), at(l, '0:2'));
    expect(sel).toEqual(['0:2']); expect(l.rows[0][sel[0].split(':').map(Number)[1]].label).toBe('a');
    const m = layer(), back = reorderKey(m, at(m, '0:2'), at(m, '0:0'));
    expect(back).toEqual(['0:0']); expect(m.rows[0][0].label).toBe('c');
  });
  it('does the same for a move one place along, which Alt with an arrow key makes', () => {
    const l = layer(), sel = reorderKey(l, at(l, '0:1'), at(l, '0:2'));
    expect(sel).toEqual(['0:2']); expect(l.rows[0].map(k => k.label)).toEqual(['a', 'c', 'b']);
  });
  it('names the number row as row -1', () => {
    const l = layer(); expect(reorderKey(l, at(l, '-1:1'), at(l, '-1:0'))).toEqual(['-1:0']);
  });
});

describe('grip drop and cell numbers', () => {
  it('lands the dragged key where the target was', () => {
    const l = layer(); move(l, ['0:0'], 0, dropIndex(0, 2));
    expect(l.rows[0].map(k => k.label)).toEqual(['b', 'c', 'a']);
    const m = layer(); move(m, ['0:2'], 0, dropIndex(2, 0));
    expect(m.rows[0].map(k => k.label)).toEqual(['c', 'a', 'b']);
  });
  it('accepts valid numbers only', () => {
    expect(num('1.5', 0.25)).toBe(1.5);
    expect(num('0.1', 0.25)).toBeNull();
    expect(num('', 1)).toBeNull();
    expect(num('2.5', 1, true)).toBeNull();
    expect(num('2', 1, true)).toBe(2);
  });
});
