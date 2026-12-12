import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { addDecal, background, byteSize, clearBackground, decalsOf, MAX_DECALS, removeDecal, setBackground, sizeText, toBase64, toUrl } from '../src/lib/assets';
import type { Theme } from '../src/lib/types';
import { addStop, clampDecal, dialAngle, dialPoint, dropStop, gradientCss, hhmm, mix, moveStop, newGradient, parseTime, scaleBy, segments, stopAt } from '../src/ui/widgets/mapping';

const theme = () => ({ id: 't', name: 'T', keyOverrides: {}, assets: {}, decals: [], backgroundImageBase64: null, backgroundImageLandscapeBase64: null }) as unknown as Theme;
const PNG = 'iVBORw0KGgo=';

describe('clock times', () => {
  it('shows minutes after midnight as a clock and reads one back', () => {
    expect([hhmm(420), hhmm(1140), hhmm(0), hhmm(1439)]).toEqual(['07:00', '19:00', '00:00', '23:59']);
    expect([parseTime('07:00'), parseTime('1900'), parseTime('7:05'), parseTime('24:00'), parseTime('12:60'), parseTime('x')]).toEqual([420, 1140, 425, null, null, null]);
  });
  it('lights the strip as night, day, night, and swaps the pieces when the night comes first', () => {
    expect(segments(420, 1140)).toEqual([{ from: 0, to: 420, day: false }, { from: 420, to: 1140, day: true }, { from: 1140, to: 1440, day: false }]);
    expect(segments(1140, 420)).toEqual([{ from: 0, to: 420, day: true }, { from: 420, to: 1140, day: false }, { from: 1140, to: 1440, day: true }]);
    expect(segments(0, 1140).map(s => s.from)).toEqual([0, 1140]);
  });
});

describe('dial and gradient', () => {
  it('turns a point on the dial into a whole angle and back', () => {
    for (const a of [0, 45, 90, 180, 270, 359]) expect(dialAngle(...dialPoint(a, 58))).toBe(a);
    expect(dialAngle(10, -10)).toBe(45);
  });
  it('draws each type with its own CSS gradient', () => {
    const g = newGradient(0xFF303849, 0xFF4C8DF6);
    expect(gradientCss(g)).toMatch(/^linear-gradient\(45deg, rgb\(48 56 73 \/ 1.000\), rgb\(76 141 246 \/ 1.000\)\)$/);
    expect(gradientCss({ ...g, type: 'RADIAL' })).toMatch(/^radial-gradient\(circle,/);
    expect(gradientCss({ ...g, type: 'SWEEP' })).toMatch(/^conic-gradient\(/);
  });
  it('moves, adds and drops stops, never going under two', () => {
    expect(moveStop([1, 2, 3], 0, 1)).toEqual([2, 3, 1]);
    expect(moveStop([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
    expect(moveStop([1, 2, 3], 1, 0.5)).toEqual([1, 2, 3]);
    expect(addStop([0xFF000000, 0xFFFFFFFF], 0.5)).toEqual([0xFF000000, 0xFF808080, 0xFFFFFFFF]);
    expect(addStop([1, 2, 3, 4, 5, 6, 7, 8], 0.5)).toHaveLength(8);
    expect(dropStop([1, 2, 3], 1)).toEqual([1, 3]);
    expect(dropStop([1, 2], 0)).toEqual([1, 2]);
    expect([stopAt(0, 3), stopAt(1, 3), stopAt(2, 3), stopAt(0, 1)]).toEqual([0, 0.5, 1, 0]);
    expect(mix(0xFF000000, 0xFFFFFFFF, 0)).toBe(0xFF000000);
  });
});

describe('decal geometry', () => {
  const d = { id: 'd1', x: 0.5, y: 0.5, scale: 0.25, rotationDeg: 0, opacity: 1 };
  it('keeps the centre on the grid and the width drawable, and limits nothing else', () => {
    expect(clampDecal({ ...d, x: -1, y: 2, scale: 5, opacity: 3 })).toMatchObject({ x: 0, y: 1, scale: 5, opacity: 3 });
    expect(clampDecal({ ...d, scale: 0 }).scale).toBe(0.01);
    expect(clampDecal({ ...d, rotationDeg: 400 }).rotationDeg).toBe(400);
  });
  it('grows a decal when its corner is dragged outward, whichever way it is turned', () => {
    expect(scaleBy(28, 28, 1, 1, 0, 560)).toBeCloseTo(0.1);
    expect(scaleBy(-28, -28, 1, 1, 0, 560)).toBeCloseTo(-0.1);
    expect(scaleBy(-28, 28, 1, 1, 90, 560)).toBeCloseTo(0.1);
    expect(scaleBy(28, -28, 1, 1, 90, 560)).toBeCloseTo(-0.1);
    expect(scaleBy(28, 0, -1, 1, 0, 560)).toBeCloseTo(-0.05);
  });
});

describe('stored images', () => {
  it('turns bytes into base64 and builds a data URL of the right type', () => {
    expect(toBase64(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(PNG);
    expect(toUrl(PNG)).toBe(`data:image/png;base64,${PNG}`);
    expect(toUrl('/9j/4AAQ')).toMatch(/^data:image\/jpeg;/);
    expect(toBase64(new Uint8Array(100000))).toHaveLength(Math.ceil(100000 / 3) * 4);
  });
  it('measures a stored image', () => {
    expect(byteSize(PNG)).toBe(8);
    expect([byteSize(null), sizeText(512), sizeText(2048), sizeText(3 * 1048576)]).toEqual([0, '512 B', '2 KB', '3.0 MB']);
  });
  it('puts a background in place and takes it out again', () => {
    const put = produce(theme(), t => { setBackground(t, 'landscape', PNG); });
    expect([background(put, 'landscape'), background(put, 'portrait')]).toEqual([PNG, null]);
    expect(produce(put, t => { clearBackground(t, 'landscape'); })).toEqual(theme());
  });
  it('adds a decal with its image, stops at six, and leaves nothing behind when it is removed', () => {
    let t = produce(theme(), d => { addDecal(d, PNG); });
    expect(decalsOf(t)).toEqual([{ id: 'd1', x: 0.5, y: 0.5, scale: 0.25, rotationDeg: 0, opacity: 1 }]);
    expect(t.assets['decal:d1']).toBe(PNG);
    for (let i = 1; i < MAX_DECALS; i++) t = produce(t, d => { addDecal(d, PNG); });
    expect(decalsOf(t).map(d => d.id)).toEqual(['d1', 'd2', 'd3', 'd4', 'd5', 'd6']);
    expect(produce(t, d => { expect(addDecal(d, PNG)).toBeNull(); })).toBe(t);
    t = produce(t, d => { removeDecal(d, 'd2'); addDecal(d, PNG); });
    expect(decalsOf(t).at(-1)!.id).toBe('d2');
    const one = produce(theme(), d => { addDecal(d, PNG); });
    expect(produce(one, d => { removeDecal(d, 'd1'); })).toEqual(theme());
  });
});
