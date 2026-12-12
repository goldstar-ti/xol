import { describe, expect, it } from 'vitest';
import { along, axisOf, burst, COUNT, DRAWN, hexColour, hintAt, matrixOf, named, parseAxes, project, SHAPES, shapeStyle, snap, tintAlpha, unitsPerPx, variation, visionFilter, withAlpha, withAxis, type Path } from '../src/ui/widgets/looks';

describe('handle paths', () => {
  const up: Path = { dir: 'y', a: [10, 100], b: [10, 0] }, diag: Path = { dir: 'd', a: [0, 100], b: [50, 50] };
  it('places a value along the path and turns a drag into field units', () => {
    expect(along(up, 0.5, 0, 1)).toEqual([10, 50]);
    expect(unitsPerPx(up, 0, 1)).toBeCloseTo(-0.01);
    expect(unitsPerPx({ dir: 'x', a: [0, 0], b: [200, 0] }, 0.5, 1)).toBeCloseTo(0.0025);
    expect(project('d', 10, -10)).toBeCloseTo(Math.hypot(10, 10));
    expect(unitsPerPx(diag, 0, 1)).toBeCloseTo(1 / Math.hypot(50, 50));
  });
  it('snaps a value to its step inside its limits', () => { expect([snap(0.123, 0, 1, 0.05), snap(9, 0, 4, 0.5), snap(-1, 0, 4, 0.5)]).toEqual([0.1, 4, 0]); });
});

describe('key press burst', () => {
  const base = { spread: 1, speed: 1, gravity: 1, size: 1, intensity: 1 };
  it('scales the count with intensity and holds it between 1 and 12', () => {
    expect([burst(base).length, burst({ ...base, intensity: 0.01 }).length, burst({ ...base, intensity: 50 }).length]).toEqual([COUNT.base, COUNT.min, COUNT.max]);
  });
  it('fans out upwards, wider with spread, further with speed, and sinks with gravity', () => {
    const wide = burst(base), narrow = burst({ ...base, spread: 0.1 });
    expect(wide[0].x).toBeLessThan(0);
    expect(wide.at(-1)!.x).toBeGreaterThan(0);
    expect(Math.abs(narrow[0].x)).toBeLessThan(Math.abs(wide[0].x));
    expect(burst({ ...base, intensity: 1 / COUNT.base })[0].y).toBeLessThan(0);
    expect(burst({ ...base, speed: 2 })[1].y).toBeCloseTo(burst(base)[1].y * 2);
    expect([burst(base)[0].g, burst({ ...base, gravity: -1 })[0].g]).toEqual([50, -50]);
  });
  it('takes a colour only when it is a hex colour', () => { expect([hexColour('#b6f23a'), hexColour('#b6f23a80'), hexColour('red'), hexColour(null)]).toEqual(['#b6f23a', '#b6f23a80', undefined, undefined]); });
});

describe('font axes', () => {
  it('reads and writes the axes of one font and drops empty ones', () => {
    const one = withAxis(null, 'inter', 'wght', 600)!;
    expect(parseAxes(one)).toEqual({ inter: { keys: { wght: 600 } } });
    expect(parseAxes(withAxis(JSON.stringify({ inter: { keys: {}, hints: { wght: 300 } }, roboto: { keys: { wdth: 80 } } }), 'inter', 'wght', 500))).toEqual({ inter: { keys: { wght: 500 }, hints: { wght: 300 } }, roboto: { keys: { wdth: 80 } } });
    const two = withAxis(one, 'inter', 'wdth', 90)!;
    expect([axisOf(two, 'inter', 'wght'), axisOf(two, 'inter', 'wdth'), axisOf(two, 'other', 'wght')]).toEqual([600, 90, undefined]);
    expect(withAxis(withAxis(two, 'inter', 'wght', null), 'inter', 'wdth', null)).toBeNull();
  });
  it('treats unreadable values as empty', () => { expect([parseAxes(undefined), parseAxes('x'), parseAxes('[1]')]).toEqual([{}, {}, {}]); });
  it('writes a CSS variation setting', () => { expect([variation({ wght: 600, wdth: 90 }), variation(undefined), variation({})]).toEqual(['"wght" 600, "wdth" 90', 'normal', 'normal']); });
});

describe('incognito tint', () => {
  it('keeps the colour and moves the opacity, and starts from the default colour when none is set', () => {
    expect(tintAlpha(null)).toBe(0);
    expect(tintAlpha(0x80123456)).toBeCloseTo(0.502, 2);
    expect(withAlpha(0xFF123456, 0.5)).toBe(0x80123456);
    expect(withAlpha(null, 1)).toBe(0xFF785AC8);
  });
});

describe('look switches', () => {
  it('names enum values for people', () => { expect([named('ROUNDED'), named('TOP_CENTER'), named('BOTTOM_START')]).toEqual(['Rounded', 'Top centre', 'Bottom start']); });
  it('lists the 26 key shapes and draws the nine it can', () => {
    expect(SHAPES).toHaveLength(26);
    expect(SHAPES.filter(s => s in DRAWN)).toHaveLength(9);
    expect([shapeStyle('SHARP').borderRadius, shapeStyle(undefined)]).toEqual(['0', DRAWN.ROUNDED]);
    expect(shapeStyle('GEM')).toBe(DRAWN.ROUNDED);
  });
  it('puts the hint at its corner', () => { expect([hintAt('TOP_END'), hintAt('BOTTOM_START'), hintAt('TOP_CENTER')]).toEqual([[1, 0], [0, 1], [0.5, 0]]); });
  it('filters colour vision with a matrix or a plain CSS filter', () => {
    expect([visionFilter('NONE'), visionFilter('GRAYSCALE'), visionFilter('TRITANOPIA')]).toEqual([undefined, 'grayscale(1)', 'url(#xo-cv-tritanopia)']);
    expect(matrixOf('PROTANOPIA')!.split(' ')).toHaveLength(20);
    expect(matrixOf('NONE')).toBeUndefined();
  });
});
