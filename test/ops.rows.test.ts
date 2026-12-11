import { describe, expect, it } from 'vitest';
import { addRow, moveRow, remove, swapRows } from '../src/lib/ops';
import type { Key, Layer } from '../src/lib/types';

const key = (label: string) => ({ label, width: 1, rowSpan: 1, action: { type: 'text' }, longPress: [], flick: {} }) as Key;
const layer = (rowHeights: unknown): Layer => ({ numberRow: null, rows: [[key('a')], [key('b')], [key('c')]], rowHeights }) as unknown as Layer;

describe('row heights', () => {
  it('swap with their rows', () => {
    const l = layer([1, 2, 3]);
    swapRows(l, 0, 2);
    expect(l.rowHeights).toEqual([3, 2, 1]);
  });
  it('move with their rows', () => {
    const l = layer([1, 2, 3]);
    moveRow(l, 0, 2);
    expect(l.rows.map(r => r[0].label)).toEqual(['b', 'c', 'a']);
    expect(l.rowHeights).toEqual([2, 3, 1]);
    moveRow(l, 5, 0);
    expect(l.rowHeights).toEqual([2, 3, 1]);
  });
  it('lose the entry for a row that empties', () => {
    const l = layer([1, 2, 3]);
    remove(l, ['1:0']);
    expect(l.rowHeights).toEqual([1, 3]);
  });
  it('gain a copy of the neighbour for a new row', () => {
    const l = layer([1, 2, 3]);
    addRow(l);
    expect(l.rowHeights).toEqual([1, 2, 3, 3]);
  });
  it('are left alone when not one number per row', () => {
    const l = layer({ a: 1 });
    swapRows(l, 0, 1); addRow(l);
    expect(l.rowHeights).toEqual({ a: 1 });
  });
});
