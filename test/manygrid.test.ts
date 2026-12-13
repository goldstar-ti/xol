import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { columns, inOrder, nextCell } from '../src/lib/manygrid';
import * as ops from '../src/lib/ops';
import { PATTERNS } from '../src/lib/patterns';

const layer = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8')).layouts[0].layers.letters;

describe('many keys grid', () => {
  it('lists the columns that differ for a mixed selection', () => {
    const l = layer(), keys = ops.pick(l, ['0:0', '0:1', '0:2']);
    expect(columns(keys).map(c => c.id)).toContain('label');
    expect(columns([keys[0], structuredClone(keys[0])]).map(c => c.id)).toEqual([]);
    const a = structuredClone(keys[0]), b = structuredClone(keys[0]);
    b.hint = 'x';
    expect(columns([a, b]).map(c => c.id)).toEqual(['hint']);
  });
  it('puts the pattern column first', () => {
    const k = layer().rows[0][0];
    expect(columns([k, structuredClone(k)], PATTERNS[0]).map(c => c.id)).toEqual(['long-press-list']);
  });
  it('orders the selection by row then place', () => {
    expect(inOrder(['1:0', '0:2', '0:1', '-1:3'])).toEqual(['-1:3', '0:1', '0:2', '1:0']);
  });
  it('tabs along a row, wraps to the next and skips read-only cells', () => {
    const open = [[true, true, false, true], [false, true, true, true], [true, true, true, true]];
    expect(nextCell(open, 0, 1, 1)).toEqual([0, 3]);
    expect(nextCell(open, 0, 3, 1)).toEqual([1, 1]);
    expect(nextCell(open, 1, 1, -1)).toEqual([0, 3]);
    expect(nextCell(open, 2, 3, 1)).toBeNull();
    expect(nextCell(open, 0, 0, -1)).toBeNull();
  });
});
