import { describe, expect, it } from 'vitest';
import { between, type Span } from '../src/lib/ops';
import type { Key, Layer } from '../src/lib/types';

const key = (label: string, width = 1) => ({ label, width, rowSpan: 1, action: { type: 'text' }, longPress: [], flick: {} }) as Key;
// Rows of 2, 4 and 3 keys, so a key's index does not say where it sits.
const layer = (): Layer => ({ numberRow: [key('1'), key('2')], rows: [[key('a'), key('b'), key('c'), key('d')], [key('e'), key('f'), key('g')]] }) as Layer;
const spans = (): Span[] => [
  { a: '-1:0', r: -1, x: 0, w: 20 }, { a: '-1:1', r: -1, x: 20, w: 20 },
  ...[0, 1, 2, 3].map(i => ({ a: `0:${i}`, r: 0, x: i * 10, w: 10 })),
  ...[0, 1, 2].map(i => ({ a: `1:${i}`, r: 1, x: i * 13, w: 13 })),
];

describe('between as a rectangle', () => {
  it('takes the keys whose span overlaps, row by row', () => {
    expect(between(layer(), '0:1', '1:1', 'rect', spans())).toEqual(['0:1', '0:2', '1:0', '1:1']);
  });
  it('gives the same keys whichever end came first', () => {
    expect(between(layer(), '1:1', '0:1', 'rect', spans())).toEqual(between(layer(), '0:1', '1:1', 'rect', spans()));
  });
  it('reaches the number row and excludes rows outside the two', () => {
    expect(between(layer(), '-1:1', '0:3', 'rect', spans())).toEqual(['-1:1', '0:2', '0:3']);
  });
  it('is one key for one key', () => {
    expect(between(layer(), '0:2', '0:2', 'rect', spans())).toEqual(['0:2']);
  });
  it('returns nothing for a missing address, and reads in order without rects', () => {
    expect(between(layer(), '0:0', '9:9', 'rect', spans())).toEqual([]);
    expect(between(layer(), '0:3', '1:0', 'rect')).toEqual(['0:3', '1:0']);
  });
});
describe('between in reading order on ragged rows', () => {
  it('runs through the end of a short row', () => {
    expect(between(layer(), '0:2', '1:1', 'reading', spans())).toEqual(['0:2', '0:3', '1:0', '1:1']);
  });
});
