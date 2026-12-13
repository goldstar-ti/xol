import { beforeEach, describe, expect, it } from 'vitest';
import { keepWidth } from '../src/lib/fitsize';
import { dropped, fitSize, shift, useCanvas } from '../src/lib/canvas';

describe('fitSize', () => {
  const at = (need: number, hOf: (w: number) => number = () => 300, always = 0) => (w: number) => ({ h: hOf(w), cut: (w < need ? 1 : 0) + always });
  it('finds the narrowest uncut width on the grid', () => {
    expect(fitSize(at(333), 100, 900, 2000, 80).w).toBe(336);
    expect(fitSize(at(336), 100, 900, 2000, 80).w).toBe(336);
  });
  it('prefers a width where the height fits the room', () => {
    expect(fitSize(at(200, w => 60000 / w), 100, 900, 200, 80)).toEqual({ w: 304, h: 200 });
  });
  it('falls back to the narrowest uncut width when no width fits the height', () => {
    expect(fitSize(at(200, () => 5000), 100, 900, 1000, 80)).toEqual({ w: 200, h: 1000 });
  });
  it('ignores a box that is always clipped', () => {
    expect(fitSize(at(250, undefined, 1), 100, 900, 2000, 80).w).toBe(256);
  });
  it('never goes below the low bound', () => {
    expect(fitSize(at(0), 203, 900, 2000, 80).w).toBe(208);
  });
});

describe('fit rules', () => {
  it('keeps a scaled card at its own width', () => {
    const w = keepWidth(1216);
    expect(fitSize(v => ({ h: 700, cut: v < 900 ? 1 : 0 }), w, w, 2000, 80)).toEqual({ w: 1216, h: 704 });
    expect(keepWidth(1219)).toBe(1216);
  });
  it('lands the height on the grid when the minimum is off it', () => {
    expect(fitSize(() => ({ h: 100, cut: 0 }), 100, 900, 2000, 260).h).toBe(264);
  });
});

describe('left grip', () => {
  const b = { x: 200, y: 50, w: 400, h: 300 }, min = { w: 100, h: 100 };
  it('keeps the right edge', () => {
    const s = shift(b, 'left', -40, 16); expect(s.x + s.w).toBe(600); expect(s.h).toBe(316);
    const d = dropped('a', 'left', s, 5000, min).a; expect(d.x + d.w).toBe(600);
  });
  it('respects the minimum width', () => {
    const d = dropped('a', 'left', shift(b, 'left', 380, 0), 5000, min).a;
    expect(d.w).toBe(100); expect(d.x + d.w).toBe(600);
  });
});

describe('fit and tidy', () => {
  const box = { x: 8, y: 8, w: 100, h: 100 };
  beforeEach(() => { (globalThis as any).localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }; useCanvas.getState().open('f', []); });
  it('fit resizes a fixed card in place and boxes an unfixed one at its place', () => {
    useCanvas.getState().put({ a: box });
    useCanvas.getState().fit('a', { w: 200, h: 120 }, { x: 99, y: 99, w: 1, h: 1 });
    useCanvas.getState().fit('b', { w: 200, h: 120 }, { x: 40, y: 50, w: 1, h: 1 });
    expect(useCanvas.getState().cards.a.box).toEqual({ x: 8, y: 8, w: 200, h: 120 });
    expect(useCanvas.getState().cards.b.box).toEqual({ x: 40, y: 50, w: 200, h: 120 });
  });
  it('tidy keeps pinned boxes, skips hidden cards and drops the others boxes', () => {
    const c = useCanvas.getState(), size = { w: 300, h: 200 };
    c.put({ a: box, p: box, h: box }); c.pin('p'); c.hide('h');
    useCanvas.getState().tidy({ a: size, p: size, h: size });
    const { cards } = useCanvas.getState();
    expect(cards.a).toEqual({ size }); expect(cards.p.box).toEqual(box); expect(cards.p.size).toBeUndefined();
    expect(cards.h.box).toEqual(box); expect(cards.h.size).toBeUndefined();
  });
});
