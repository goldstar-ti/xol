import { describe, expect, it } from 'vitest';
import { place, vstep } from '../src/lib/geom';
import * as ops from '../src/lib/ops';
import { between, order, slide } from '../src/lib/ops';
import type { Key, Layer } from '../src/lib/types';

const key = (label: string, width = 1) => ({ label, width, rowSpan: 1, action: { type: 'text' }, longPress: [], flick: {} }) as Key;
const layer = (): Layer => ({ numberRow: [key('1'), key('2')], rows: [[key('a'), key('b'), key('c')], [key('d'), key('e')]] }) as Layer;
const labels = (l: Layer, r: number) => (r < 0 ? l.numberRow! : l.rows[r]).map(k => k.label).join('');

describe('order', () => {
  it('lists the number row first, then each row left to right', () => {
    expect(order(layer())).toEqual(['-1:0', '-1:1', '0:0', '0:1', '0:2', '1:0', '1:1']);
  });
  it('copes with no number row and no keys', () => {
    expect(order({ numberRow: null, rows: [[key('a')]] } as Layer)).toEqual(['0:0']);
    expect(order({ numberRow: null, rows: [] } as Layer)).toEqual([]);
  });
});

describe('between', () => {
  it('returns the inclusive range across rows', () => {
    expect(between(layer(), '-1:1', '0:1')).toEqual(['-1:1', '0:0', '0:1']);
  });
  it('gives the same range whichever end came first', () => {
    expect(between(layer(), '1:0', '0:1')).toEqual(between(layer(), '0:1', '1:0'));
    expect(between(layer(), '0:2', '0:2')).toEqual(['0:2']);
  });
  it('returns nothing for an address that is not in the layer', () => {
    expect(between(layer(), '0:0', '9:9')).toEqual([]);
  });
});

describe('slide', () => {
  it('moves a key one place and follows it', () => {
    const l = layer();
    expect(slide(l, ['0:1'], 1)).toEqual(['0:2']);
    expect(labels(l, 0)).toBe('acb');
    expect(slide(l, ['0:2'], -1)).toEqual(['0:1']);
    expect(labels(l, 0)).toBe('abc');
  });
  it('moves a block together and stops at the row end', () => {
    const l = layer();
    expect(slide(l, ['0:0', '0:1'], 1)).toEqual(['0:1', '0:2']);
    expect(labels(l, 0)).toBe('cab');
    expect(slide(l, ['0:1', '0:2'], 1)).toEqual(['0:1', '0:2']);
    expect(labels(l, 0)).toBe('cab');
  });
  it('leaves a selection that spans rows alone', () => {
    const l = layer();
    expect(slide(l, ['0:0', '1:0'], 1)).toEqual(['0:0', '1:0']);
    expect(labels(l, 0)).toBe('abc');
  });
});

describe('vstep', () => {
  const { rects } = place(layer(), { W: 100, keyH: 48, numH: 42, gap: 5, pad: 1.5 });
  it('goes to the nearest key in the next row and stays at the edges', () => {
    expect(vstep(rects, '-1:0', 1)).toBe('0:1');
    expect(vstep(rects, '0:2', 1)).toBe('1:1');
    expect(vstep(rects, '1:0', -1)).toBe('0:1');
    expect(vstep(rects, '-1:1', -1)).toBe('-1:1');
    expect(vstep(rects, '1:1', 1)).toBe('1:1');
  });
});

describe('addressing and editing', () => {
  it('builds and parses addresses', () => expect(ops.at(ops.addr(-1, 3))).toEqual([-1, 3]));
  it('row creates the number row and a new row on demand', () => {
    const l = { numberRow: null, rows: [[key('a')]] } as Layer;
    expect(ops.row(l, -1)).toEqual([]);
    expect(ops.row(l, 1)).toEqual([]);
    expect(l.rows).toHaveLength(2);
  });
  it('pick returns keys in reading order and skips missing ones', () => {
    expect(ops.pick(layer(), ['1:0', '0:1', '9:9']).map(k => k.label)).toEqual(['b', 'd']);
  });
  it('patch copies values onto every selected key', () => {
    const l = layer();
    ops.patch(l, ['0:0', '0:1'], { width: 2, flick: { up: 'x' } });
    expect(l.rows[0].map(k => k.width)).toEqual([2, 2, 1]);
    expect(l.rows[0][0].flick).not.toBe(l.rows[0][1].flick);
  });
  it('merge adds entries and removes null ones without touching the rest', () => {
    const l = layer();
    ops.merge(l, ['0:0', '0:1'], 'flick', { up: 'u', left: 'l' });
    ops.merge(l, ['0:0'], 'flick', { up: null });
    expect(l.rows[0][0].flick).toEqual({ left: 'l' });
    expect(l.rows[0][1].flick).toEqual({ up: 'u', left: 'l' });
    ops.merge(l, ['0:2'], 'action', { type: 'send_key', keyCode: 61 });
    expect(l.rows[0][2].action).toEqual({ type: 'send_key', keyCode: 61 });
  });
  it('nudge widens and stops at the minimum', () => {
    const l = layer();
    ops.nudge(l, ['0:0'], 0.05);
    expect(l.rows[0][0].width).toBe(1.05);
    ops.nudge(l, ['0:0'], -5);
    expect(l.rows[0][0].width).toBe(0.25);
  });
  it('even shares the total width', () => {
    const l = layer();
    l.rows[0][0].width = 2;
    ops.even(l, ['0:0', '0:1']);
    expect([l.rows[0][0].width, l.rows[0][1].width]).toEqual([1.5, 1.5]);
  });
  it('longPress sets, adds without repeats and clears', () => {
    const l = layer();
    ops.longPress(l, ['0:0'], ['1', '2'], 'set');
    ops.longPress(l, ['0:0'], ['2', '3'], 'add');
    expect(l.rows[0][0].longPress).toEqual(['1', '2', '3']);
    ops.longPress(l, ['0:0'], [], 'clear');
    expect(l.rows[0][0].longPress).toEqual([]);
  });
  it('setRowHeight writes one row, and leaves an unusable rowHeights alone', () => {
    const l = layer();
    l.rowHeights = [48, 42];
    ops.setRowHeight(l, 1, 50);
    expect(l.rowHeights).toEqual([48, 50]);
    ops.setRowHeight(l, 2, 60);                            // past the end
    ops.setRowHeight(l, -1, 60);
    expect(l.rowHeights).toEqual([48, 50]);
    const bad = layer();
    bad.rowHeights = null;
    ops.setRowHeight(bad, 0, 50);
    expect(bad.rowHeights).toBe(null);
    const mixed = layer();
    mixed.rowHeights = [48, 'tall'];
    ops.setRowHeight(mixed, 0, 50);
    expect(mixed.rowHeights).toEqual([48, 'tall']);
  });
  it('copyLongPress copies the first selected key to the rest', () => {
    const l = layer();
    l.rows[0][1].longPress = ['x', 'y'];
    ops.copyLongPress(l, ['0:1', '0:0', '1:0']);
    expect([l.rows[0][0].longPress, l.rows[1][0].longPress, l.rows[0][1].longPress]).toEqual([['x', 'y'], ['x', 'y'], ['x', 'y']]);
  });
});
