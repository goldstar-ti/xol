import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import * as ops from '../src/lib/ops';
import { applyPattern, fillCell, PATTERNS, toFill } from '../src/lib/patterns';

const layer = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8')).layouts[0].layers.letters;
const SEL = ['0:0', '0:1', '0:2'], [LIST, FLICK] = PATTERNS;
const bare = () => { const l = layer(); ops.pick(l, SEL).forEach(k => { k.longPress = []; k.flick = {}; }); return l; };

describe('patterns', () => {
  it('writes the shape to every key and lists the empty cells', () => {
    const l = bare();
    applyPattern(l, SEL, LIST);
    expect(ops.pick(l, SEL).map(k => k.longPress)).toEqual([[], [], []]);
    expect(toFill(l, SEL, LIST)).toEqual(SEL);
  });
  it('fills one cell and writes only that key', () => {
    const l = bare();
    applyPattern(l, SEL, LIST);
    const other = JSON.stringify(ops.pick(l, ['0:0', '0:2']));
    fillCell(l, '0:1', LIST, 'a b  c');
    expect(ops.pick(l, ['0:1'])[0].longPress).toEqual(['a', 'b', 'c']);
    expect(JSON.stringify(ops.pick(l, ['0:0', '0:2']))).toBe(other);
    expect(toFill(l, SEL, LIST)).toEqual(['0:0', '0:2']);
  });
  it('types the shifted letter on a flick up and keeps other flicks', () => {
    const l = layer(), k = ops.pick(l, ['0:0'])[0];
    k.flick = { down: 'z' }; k.label = 'q'; k.shiftLabel = null;
    applyPattern(l, ['0:0'], FLICK);
    expect(k.flick).toEqual({ down: 'z', up: 'Q' });
    fillCell(l, '0:0', FLICK, '');
    expect(k.flick).toEqual({ down: 'z' });
  });
  it('keeps a filled long press list and a filled flick up when the pattern is chosen again', () => {
    const l = layer(), [a, b] = ops.pick(l, SEL);
    a.longPress = ['x', 'y']; b.flick = { up: 'Q' };
    applyPattern(l, SEL, LIST); applyPattern(l, SEL, FLICK);
    expect(a.longPress).toEqual(['x', 'y']);
    expect(b.flick).toEqual({ up: 'Q' });
  });
});
