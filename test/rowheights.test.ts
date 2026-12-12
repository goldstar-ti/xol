import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { edges, place, share } from '../src/lib/geom';
import { bands, clampDp, dragDp, outside, ROWS, setHeight } from '../src/lib/prefs';
import type { Layer, Pref, Theme } from '../src/lib/types';

const pref = (value: number): Pref => ({ type: 'int', value });
const doc = (settings: Record<string, Pref> = {}) => ({ settings });

describe('px to dp', () => {
  it('divides a drag by the scale', () => {
    expect(dragDp('key_height', 48, 16, 1.6)).toBe(58);
    expect(dragDp('key_height', 48, -16, 1.6)).toBe(38);
  });
  it('defaults to 1.6 px per dp', () => { expect(dragDp('key_height', 48, 1.6)).toBeCloseTo(49); });
  it('keeps a drag inside zero and the maximum', () => {
    expect(dragDp('toolbar_height', 40, 4000)).toBe(80);
    expect(dragDp('toolbar_height', 10, -4000)).toBe(0);
  });
});

describe('clampDp', () => {
  it.each([
    ['toolbar_height', 10, 24], ['toolbar_height', 200, 80], ['toolbar_second_row_height', 12, 0], ['toolbar_second_row_height', 30, 30], ['toolbar_second_row_height', 99, 80],
    ['number_row_height', 20, 0], ['number_row_height', 150, 100], ['key_height', 5, 24], ['key_height', 120, 100], ['key_height', 47.6, 48],
    ['bottom_row_height', 31, 0], ['bottom_row_height', 40, 40], ['bottom_row_height', 200, 96], ['arrow_row_height', 19, 0], ['arrow_row_height', 20, 20], ['arrow_row_height', 90, 80],
  ])('%s %i becomes %i', (key, v, out) => { expect(clampDp(key, v)).toBe(out); });
});

describe('setHeight writes each of the six settings', () => {
  it.each(ROWS.map(r => r.key))('%s', key => {
    const d = produce(doc(), x => { setHeight(x, key, 50); });
    expect(d.settings[key]).toEqual({ type: 'int', value: 50 });
  });
  it('keeps the stored type and clamps', () => {
    const d = produce(doc({ key_height: { type: 'long', value: 48 } }), x => { setHeight(x, 'key_height', 500); });
    expect(d.settings.key_height).toEqual({ type: 'long', value: 100 });
  });
});

describe('bands', () => {
  it('shows the defaults for a document without settings', () => {
    const b = bands({});
    expect(b.map(x => [x.key, x.dp, x.off, x.from])).toEqual([
      ['toolbar_height', 44, false, 'default'], ['toolbar_second_row_height', 24, true, 'default'], ['number_row_height', 42, false, 'default'],
      ['key_height', 48, false, 'default'], ['bottom_row_height', 32, true, 'default'], ['arrow_row_height', 20, true, 'default'],
    ]);
  });
  it('marks the user value and lets the theme win', () => {
    const b = bands({ key_height: pref(60), toolbar_height: pref(30) }, { keyHeightDp: 52 } as unknown as Theme);
    expect(b.find(x => x.key === 'toolbar_height')).toMatchObject({ dp: 30, from: 'yours' });
    expect(b.find(x => x.key === 'key_height')).toMatchObject({ dp: 52, from: 'theme' });
  });
  it('makes a zero number row follow the key height', () => {
    expect(bands({ number_row_height: pref(0), key_height: pref(56) }).find(x => x.key === 'number_row_height')).toMatchObject({ dp: 56, off: false });
  });
  it('adds only the open bands outside the keyboard', () => {
    expect(outside(bands({}))).toBe(44);
    expect(outside(bands({ bottom_row_height: pref(40) }))).toBe(84);
  });
});

describe('geometry', () => {
  const key = { label: 'a', width: 1, rowSpan: 1, action: { type: 'text' }, longPress: [], flick: {} };
  const layer = { rows: [[key], [key]], numberRow: [key] } as unknown as Layer, m = { W: 100, keyH: 48, numH: 42, gap: 5, pad: 1.5 };
  it('puts the row edges in px at the scale', () => {
    const { rects, H } = place(layer, m), a = edges(rects, H, m, 1), b = edges(rects, H, m, 2);
    expect(a.number).toBeGreaterThan(42); expect(a.keys).toBe(H - 2);
    expect(b.keys).toBe(2 * a.keys); expect(b.number).toBe(2 * a.number!);
  });
  it('gives the share of the device height', () => { expect(share(541.5, 'portrait')).toBeCloseTo(0.5); });
});
