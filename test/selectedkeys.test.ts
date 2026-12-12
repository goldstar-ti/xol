import { describe, expect, it } from 'vitest';
import { addChars, agree, dropCell, hintDrag, labelDrag, outside, reorder, removeAt, slot } from '../src/lib/keyedit';
import type { Key } from '../src/lib/types';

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
  it('adds the pointer movement to the current shifts, from zero when unset', () => {
    expect(hintDrag({}, 3, -2)).toEqual({ hintShiftXDp: 3, hintShiftYDp: -2 });
    expect(hintDrag({ hintShiftXDp: 1.5, hintShiftYDp: 4 }, 0.26, 1)).toEqual({ hintShiftXDp: 1.8, hintShiftYDp: 5 });
  });
  it('moves the label up or down only', () => {
    expect(labelDrag({ labelShiftY: 2 }, -5)).toEqual({ labelShiftY: -3 });
  });
});

describe('agreement', () => {
  it('is true only when every key has the same value', () => {
    const k = (lp: string[]) => ({ longPress: lp }) as Key;
    expect(agree([k(['a']), k(['a'])], x => x.longPress)).toBe(true);
    expect(agree([k(['a']), k(['b'])], x => x.longPress)).toBe(false);
  });
});
