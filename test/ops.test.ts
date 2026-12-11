import { describe, expect, it } from 'vitest';
import { place, vstep } from '../src/lib/geom';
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
