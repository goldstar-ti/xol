// file: test/geom.test.ts
import { describe, expect, it } from 'vitest';
import { metrics, place } from '../src/lib/geom';
import type { Key, Layer, Pref } from '../src/lib/types';

const k = (width = 1, type = 'text', rowSpan = 1) => ({ label: 'a', width, rowSpan, action: { type }, longPress: [], flick: {} }) as Key;
const row = (...w: number[]) => w.map(x => k(x));
const layer = (rows: Key[][], numberRow: Key[] | null = null) => ({ rows, numberRow }) as Layer;
const pref = (value: number): Pref => ({ type: 'float', value });
const m = { W: 100, keyH: 48, numH: 42, gap: 5, pad: 1.5 };

describe('metrics', () => {
  it('uses the keyboard defaults', () => {
    expect(metrics({}, undefined, 400)).toEqual({ W: 400, keyH: 48, numH: 42, gap: 5, pad: 1.5 });
  });
  it('scales the gap and follows the key height for the number row', () => {
    const r = metrics({ key_gap_scale: pref(2), key_height: { type: 'int', value: 60 } }, undefined, 400);
    expect(r).toMatchObject({ gap: 10, keyH: 60, numH: 60 });
  });
  it('takes the side padding as a share of the width', () => {
    expect(metrics({ side_pad_left_scale: pref(0.1), side_pad_right_scale: pref(0.1) }, undefined, 500).W).toBe(400);
  });
});

describe('place', () => {
  it('sets the unit from the most common row width and centres narrower rows', () => {
    const { rects } = place(layer([row(5, 5), row(5, 5), row(4, 4)]), m);
    const u = (100 - 3) / 10;
    expect(rects[4].x).toBeCloseTo(1.5 + u + 2.5);
    expect(rects[5].x + rects[5].w + 2.5).toBeCloseTo(100 - 1.5 - u);
  });
  it('breaks a tie towards the wider width', () => {
    const { rects } = place(layer([row(4, 4), row(5, 5)]), m);
    expect(rects[2].w + 5).toBeCloseTo(48.5);
  });
  it('stacks rows with a vertical gap of 1.6 times the horizontal gap', () => {
    const { rects, H } = place(layer([row(10), row(10)]), m);
    expect(rects[1].y - rects[0].y).toBeCloseTo(48 + 8);
    expect(H).toBeCloseTo(2 * (48 + 8) + 4);
  });
  it('fills a short row with its one spacebar', () => {
    const l = layer([row(5, 5), [k(2), k(4, 'space'), k(2)]]);
    const { rects } = place(l, m);
    expect(rects[3].w + 5).toBeCloseTo(6 * 9.7);
  });
  it('squeezes an over-wide row to fit the board', () => {
    const { rects } = place(layer([row(5, 5), row(5, 5), row(5.5, 5.5)]), m);
    expect(rects[4].w + 5).toBeCloseTo(97 / 2);
  });
  it('lets a row span cover the rows below it', () => {
    const { rects } = place(layer([[k(1, 'text', 2), k(9)], row(9)]), m);
    expect(rects[0].h).toBeCloseTo(2 * 56 - 8);
  });
});
