import { describe, expect, it } from 'vitest';
import { place, visible, type Rect } from '../src/lib/helpplace';

const view: Rect = { x: 0, y: 0, w: 1000, h: 800 }, size = { w: 300, h: 200 }, gap = 8;
const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const box = (p: ReturnType<typeof place>): Rect => ({ x: p.x, y: p.y, w: p.w, h: p.h });
const inside = (b: Rect) => b.x >= view.x && b.y >= view.y && b.x + b.w <= view.x + view.w && b.y + b.h <= view.y + view.h;

describe('place', () => {
  it('goes right of the anchor when there is room', () => {
    const p = place({ x: 100, y: 300, w: 80, h: 30 }, size, view, gap);
    expect(p).toMatchObject({ side: 'right', x: 188, w: 300, h: 200 });
    expect(p.y).toBe(215);
  });
  it('goes left when the right has no room', () => expect(place({ x: 800, y: 300, w: 100, h: 30 }, size, view, gap)).toMatchObject({ side: 'left', x: 492 }));
  it('goes below when neither side has room', () => {
    const p = place({ x: 100, y: 100, w: 800, h: 30 }, size, view, gap);
    expect(p).toMatchObject({ side: 'below', y: 138 });
  });
  it('goes above when only the top has room', () => {
    const p = place({ x: 100, y: 600, w: 800, h: 150 }, size, view, gap);
    expect(p).toMatchObject({ side: 'above', y: 392 });
  });
  it('takes the roomiest side and shrinks the box when nothing fits whole', () => {
    const a: Rect = { x: 100, y: 100, w: 800, h: 600 }, p = place(a, { w: 400, h: 400 }, view, gap);
    expect(p.side).toBe('right');
    expect(p.w).toBe(92);
    expect(p.w).toBeLessThan(400);
    expect(overlaps(box(p), a)).toBe(false);
    expect(inside(box(p))).toBe(true);
  });
  it('clamps the box at each edge of the view', () => {
    expect(place({ x: 100, y: 10, w: 80, h: 20 }, size, view, gap).y).toBe(0);
    expect(place({ x: 100, y: 790, w: 80, h: 10 }, size, view, gap).y).toBe(600);
    expect(place({ x: 5, y: 300, w: 400, h: 400 }, { w: 600, h: 200 }, view, gap)).toMatchObject({ side: 'above' });
    const top = place({ x: 0, y: 300, w: 1000, h: 20 }, size, view, gap);
    expect(top.x).toBe(350);
    expect(place({ x: 0, y: 400, w: 40, h: 20 }, { w: 300, h: 900 }, view, gap).h).toBe(800);
  });
  it('never overlaps the anchor and stays inside the view, wherever the anchor is', () => {
    for (const x of [0, 40, 300, 500, 760, 960]) for (const y of [0, 30, 300, 600, 770]) for (const w of [40, 400, 1000]) for (const h of [20, 300, 800]) for (const s of [size, { w: 480, h: 560 }, { w: 900, h: 700 }]) {
      const a: Rect = { x, y, w: Math.min(w, 1000 - x), h: Math.min(h, 800 - y) }, p = place(a, s, view, gap);
      expect(overlaps(box(p), a), JSON.stringify({ a, s, p })).toBe(false);
      expect(inside(box(p)), JSON.stringify({ a, s, p })).toBe(true);
    }
  });
});

describe('visible', () => {
  it('is true while any part of the anchor is in the view, false once it has left', () => {
    expect(visible({ x: 10, y: 10, w: 20, h: 20 }, view)).toBe(true);
    expect(visible({ x: 990, y: 790, w: 50, h: 50 }, view)).toBe(true);
    expect(visible({ x: 0, y: -30, w: 20, h: 20 }, view)).toBe(false);
    expect(visible({ x: 1000, y: 10, w: 20, h: 20 }, view)).toBe(false);
  });
});
