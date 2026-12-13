// Stage 2, ported from AlternatesHoldTest.kt and AlternateRowsTest.kt (feature/ime/src/test/java/com/wasimaster/wmkeyboard/ime/ui/).
import { describe, expect, it } from 'vitest';
import { indexAt, moveTo, openHold } from '../src/lib/gesture/hold';
import { start, step } from '../src/lib/gesture/machine';
import { alternateRowSizes, fixedAlternateRowSizes } from '../src/lib/gesture/rows';
import type { Cfg, Out, Rect } from '../src/lib/gesture/types';
import { BLANK_KEY } from '../src/schema/key.fields';

const reach = 24, steer = 12, r = (l: number, t: number, rr: number, b: number): Rect => ({ l, t, r: rr, b });
// AlternatesHoldTest.kt: a key 40 wide and 50 tall at (100, 400), a popup of three 40-wide entries above it; popupOffset (60, 330) plus gridOffset (4, 4).
const cell = r(100, 400, 140, 450), at = (x: number, y: number) => ({ x, y });
const hold = () => openHold(cell, at(64, 334), [r(0, 0, 40, 40), r(40, 0, 80, 40), r(80, 0, 120, 40)]);

describe('stage 2: the hold that chooses an entry', () => {
  it('AlternatesHoldTest.kt:40 an unmeasured popup keeps the pre-selection', () => expect(indexAt(openHold(cell, at(0, 0), []), at(20, 25), reach)).toBe(0));
  it('AlternatesHoldTest.kt:47 a finger on an entry chooses it', () => expect(indexAt(hold(), at(20, -60), reach)).toBe(1));
  it('AlternatesHoldTest.kt:58 a finger resting on the key still chooses the nearest entry', () => expect(indexAt(hold(), at(2, 25), reach)).toBe(0));
  it('AlternatesHoldTest.kt:64 sliding under the popup follows the columns', () => expect(indexAt(hold(), at(90, 25), reach)).toBe(2));
  it('AlternatesHoldTest.kt:75 the pre-selection survives a jitter', () => {
    let h = moveTo(hold(), at(20, 25), reach, steer);
    expect(h.selected).toBe(0);
    h = moveTo(h, at(90, 25), reach, steer); expect(h.selected).toBe(2);
    h = moveTo(h, at(22, 25), reach, steer); expect(h.selected).toBe(0);
  });
  it('AlternatesHoldTest.kt:94 a slide moves one entry at a time from the first', () => {
    let h = moveTo(hold(), at(20, 25), reach, steer);
    h = moveTo(h, at(34, 25), reach, steer); expect(h.selected).toBe(0);
    h = moveTo(h, at(60, 25), reach, steer); expect(h.selected).toBe(1);
  });
  it('AlternatesHoldTest.kt:112 a slide up one row reaches the row above', () => {
    let h = openHold(cell, at(64, 294), [r(0, 40, 40, 80), r(40, 40, 80, 80), r(0, 0, 40, 40)]);
    h = moveTo(h, at(20, 25), reach, steer);
    h = moveTo(h, at(20, -15), reach, steer); expect(h.selected).toBe(2);
    h = moveTo(h, at(20, 25), reach, steer); expect(h.selected).toBe(0);
  });
  it('AlternatesHoldTest.kt:138 sliding down off the key still chooses nothing', () => {
    let h = moveTo(hold(), at(20, 25), reach, steer);
    h = moveTo(h, at(20, 130), reach, steer); expect(h.selected).toBe(-1);
  });
  it('AlternatesHoldTest.kt:170 sliding away from the popup chooses nothing', () => {
    expect(indexAt(hold(), at(20, 200), reach)).toBe(-1);
    expect(indexAt(hold(), at(-200, 0), reach)).toBe(-1);
  });
});

describe('stage 2: the rows of the popup', () => {
  const rows = alternateRowSizes, same = (n: number) => Array(n).fill(20) as number[];
  it('AlternateRowsTest.kt:17 auto mode fills a row until the next entry would not fit', () => expect(rows(Array(5).fill(40), 0, 130)).toEqual([3, 2]));
  it('AlternateRowsTest.kt:23 auto mode keeps one row while everything fits', () => expect(rows(Array(4).fill(30), 0, 500)).toEqual([4]));
  it('AlternateRowsTest.kt:29 auto mode gives an entry wider than the popup a row of its own', () => expect(rows([80, 90, 70], 0, 50)).toEqual([1, 1, 1]));
  it('AlternateRowsTest.kt:36 fixed columns ignore the widths', () => expect(rows([10, 200, 10, 200, 10, 200, 10], 3, 100)).toEqual([3, 3, 1]));
  it('AlternateRowsTest.kt:42 fixed columns leave the remainder on the last row', () => expect(rows(same(14), 6, 600)).toEqual([6, 6, 2]));
  it('AlternateRowsTest.kt:48 fixed columns hold one row while there are fewer entries than columns', () => expect(rows([20, 20], 6, 600)).toEqual([2]));
  it('AlternateRowsTest.kt:53 no entries is no rows', () => { expect(rows([], 0, 100)).toEqual([]); expect(rows([], 5, 100)).toEqual([]); });
  it('AlternateRowsTest.kt:60 balanced columns share the entries evenly between the rows', () => {
    expect(rows(same(5), 4, 600, true)).toEqual([3, 2]);
    expect(rows(same(6), 4, 600, true)).toEqual([3, 3]);
    expect(rows(same(4), 4, 600, true)).toEqual([4]);
    expect(rows(same(7), 3, 600, true)).toEqual([3, 2, 2]);
    expect(rows(same(5), 4, 600)).toEqual([4, 1]);
  });
  it('AlternateRowsTest.kt:71 the editor preview walks the same rows', () => {
    expect(fixedAlternateRowSizes(5, 4, true)).toEqual([3, 2]);
    expect(fixedAlternateRowSizes(5, 4, false)).toEqual([4, 1]);
    expect(fixedAlternateRowSizes(0, 4, true)).toEqual([]);
  });
  it('AlternateRowsTest.kt:78 balanced auto evens out the rows the width made', () => {
    expect(rows(same(11), 0, 200)).toEqual([10, 1]);
    expect(rows(same(11), 0, 200, true)).toEqual([6, 5]);
  });
  it('AlternateRowsTest.kt:86 balanced auto keeps the wrap when an evened row would not fit', () => {
    expect(rows([60, 60, 60, 150], 0, 190)).toEqual([3, 1]);
    expect(rows([60, 60, 60, 150], 0, 190, true)).toEqual([3, 1]);
  });
});

describe('stage 2: the machine', () => {
  const cfg = (key: object): Cfg => ({ key: { ...BLANK_KEY, label: 'u', ...key }, delayMs: 300, steerDp: 12, slopDp: 24, w: 52, h: 44, columns: 0 });
  const play = (c: Cfg, events: Parameters<typeof step>[1][]) => {
    let s = start(c), out: Out[] = [];
    for (const e of events) { const x = step(s, e); s = x.state; out = out.concat(x.out); }
    return out;
  };
  const typedOf = (out: Out[]) => out.filter(o => o.k === 'type').map(o => (o as { text: string }).text);
  it('AlternatesHoldTest.kt:58 a plain hold and release types the first entry (the comment of that case)', () => {
    const out = play(cfg({ longPress: ['ü', 'ú'] }), [{ k: 'down', x: 26, y: 22, t: 0 }, { k: 'tick', t: 310 }, { k: 'up', t: 400 }]);
    expect(out.find(o => o.k === 'popup')).toMatchObject({ open: true, selected: 0 });
    expect(typedOf(out)).toEqual(['ü']);
  });
});
