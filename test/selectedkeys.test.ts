import { beforeEach, describe, expect, it } from 'vitest';
import { addChars, agree, dropCell, hintDrag, labelDrag, outside, reorder, removeAt, slot } from '../src/lib/keyedit';
import { parse } from '../src/lib/io';
import { clamp } from '../src/lib/preview';
import { useStore } from '../src/lib/store';
import type { Key } from '../src/lib/types';

const config = JSON.stringify({
  format: 'wmkeyboard-config', version: 1, appVersion: 1,
  sections: { settings: { keyboard_theme_id: { type: 'string', value: 't1' } }, dictionary: { words: [] }, themes: [{ id: 't1', name: 'Theme' }], statistics: {} },
});

describe('long-press list', () => {
  it('reorders a character to a new place', () => {
    expect(reorder(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(reorder(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
  });
  it('leaves the list alone for a move to the same or an unknown place', () => {
    expect(reorder(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
    expect(reorder(['a', 'b'], 0, 5)).toEqual(['a', 'b']);
  });
  it('removes one character without changing the input', () => {
    const list = ['a', 'b', 'c'];
    expect(removeAt(list, 1)).toEqual(['a', 'c']);
    expect(list).toEqual(['a', 'b', 'c']);
  });
  it('adds typed characters once each, after the existing ones', () => {
    expect(addChars(['a'], ' b  a c ')).toEqual(['a', 'b', 'c']);
    expect(addChars(['a'], '   ')).toEqual(['a']);
  });
  it('drops a cell inside the strip to reorder and outside to remove', () => {
    expect(dropCell(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(dropCell(['a', 'b', 'c'], 1, null)).toEqual(['a', 'c']);
  });
  it('finds the cell under the pointer and the strip edge', () => {
    expect(slot([10, 20, 30], 15)).toBe(1);
    expect(slot([10, 20, 30], 99)).toBe(2);
    const box = { left: 0, right: 100, top: 0, bottom: 30 };
    expect(outside(box, 50, 15, 12)).toBe(false);
    expect(outside(box, 50, 60, 12)).toBe(true);
  });
});

describe('hint drag', () => {
  it('turns pixels into dp at the preview scale, kept to the field step', () => {
    expect(hintDrag({}, 8, -4)).toEqual({ hintShiftXDp: 5, hintShiftYDp: -2.5 });
    expect(hintDrag({ hintShiftXDp: 1.5, hintShiftYDp: 4 }, 0, 1.6)).toEqual({ hintShiftXDp: 1.5, hintShiftYDp: 5 });
  });
  it('moves the label by a fraction of the key height, kept to a hundredth', () => {
    expect(labelDrag({ labelShiftY: 0.5 }, -11, 44)).toEqual({ labelShiftY: 0.25 });
    expect(labelDrag({}, 44, 44)).toEqual({ labelShiftY: 1 });
    expect(labelDrag({}, 1, 44)).toEqual({ labelShiftY: 0.02 });
  });
  it('is clamped by the field range, and passes the ends through where the schema found none', () => {
    expect(hintDrag({}, 1e6, -1e6)).toEqual({ hintShiftXDp: 625000, hintShiftYDp: -625000 });
    expect(labelDrag({}, -1e6, 44).labelShiftY).toBe(-22727.27);
    expect(clamp('key.labelScale', 9)).toBe(2);
    expect(clamp('key.labelShiftY', -22727.27)).toBe(-22727.27);
  });
});

describe('a click with no movement', () => {
  const list = ['a', 'b', 'c'];
  const drop = (from: number, to: number | null) => { const next = dropCell(list, from, to); if (next) useStore.getState().edit(d => { (d.themes[0] as Record<string, unknown>).list = next; }); };
  beforeEach(() => useStore.getState().open(parse(config), 'a.wmconfig.json'));

  it('drops a cell where it was, or a key past the end, as no change', () => {
    expect(dropCell(list, 1, 1)).toBeNull();
    expect(dropCell(list, 0, -1)).toBeNull();
    expect(dropCell(list, 0, 2)).toEqual(['b', 'c', 'a']);
  });
  it('leaves the undo history as it was', () => {
    drop(1, 1);
    expect(useStore.getState().past).toHaveLength(0);
    drop(1, 2);
    expect(useStore.getState().past).toHaveLength(1);
  });
  it('would have added a step if the unchanged list had been written', () => {
    useStore.getState().edit(d => { (d.themes[0] as Record<string, unknown>).list = [...list]; });
    useStore.getState().edit(d => { (d.themes[0] as Record<string, unknown>).list = [...list]; });
    expect(useStore.getState().past.length).toBeGreaterThan(0);
  });
});

describe('agreement', () => {
  it('is true only when every key has the same value', () => {
    const k = (lp: string[]) => ({ longPress: lp }) as Key;
    expect(agree([k(['a']), k(['a'])], x => x.longPress)).toBe(true);
    expect(agree([k(['a']), k(['b'])], x => x.longPress)).toBe(false);
  });
});
