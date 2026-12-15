import { describe, expect, it } from 'vitest';
import { back, BAR, CAP, dockSize, edgeNear, fitBox, forward, go, MIN_DOCK, REACH, stackBox, type Hist } from '../src/lib/helpwin';

const view = { x: 0, y: 0, w: 1000, h: 800 }, min = { w: 240, h: 120 };

describe('edgeNear', () => {
  it('names each edge the pointer is within reach of', () => {
    expect(edgeNear({ x: 500, y: 5 }, view, REACH)).toBe('top');
    expect(edgeNear({ x: 995, y: 400 }, view, REACH)).toBe('right');
    expect(edgeNear({ x: 500, y: 790 }, view, REACH)).toBe('bottom');
    expect(edgeNear({ x: 3, y: 400 }, view, REACH)).toBe('left');
  });
  it('gives none in the middle and at exactly reach plus one', () => {
    expect(edgeNear({ x: 500, y: 400 }, view, REACH)).toBeUndefined();
    expect(edgeNear({ x: REACH + 1, y: 400 }, view, REACH)).toBeUndefined();
    expect(edgeNear({ x: REACH, y: 400 }, view, REACH)).toBe('left');
  });
  it('lets the nearer edge win in a corner, and the earlier edge win a tie', () => {
    expect(edgeNear({ x: 4, y: 20 }, view, REACH)).toBe('left');
    expect(edgeNear({ x: 20, y: 4 }, view, REACH)).toBe('top');
    expect(edgeNear({ x: 10, y: 10 }, view, REACH)).toBe('top');
  });
});

describe('fitBox', () => {
  it('keeps a box that already fits', () => expect(fitBox({ x: 100, y: 100, w: 400, h: 300 }, view, min)).toEqual({ x: 100, y: 100, w: 400, h: 300 }));
  it('keeps at least the minimum size', () => expect(fitBox({ x: 100, y: 100, w: 50, h: 20 }, view, min)).toMatchObject(min));
  it('keeps the whole title bar inside the view', () => {
    expect(fitBox({ x: -80, y: -40, w: 400, h: 300 }, view, min)).toMatchObject({ x: 0, y: 0 });
    expect(fitBox({ x: 900, y: 790, w: 400, h: 300 }, view, min)).toMatchObject({ x: 600, y: 800 - BAR });
  });
  it('never makes a box wider than the view', () => expect(fitBox({ x: 0, y: 0, w: 4000, h: 300 }, view, min).w).toBe(1000));
});

describe('stackBox', () => {
  const a = { x: 100, y: 50, w: 400, h: 300 };
  it('leaves the panel where it is when none is pinned', () => expect(stackBox([], { w: 400, h: 200 }, view, 8)).toBeUndefined());
  it('puts a new panel under the lowest one, at its x and width', () => {
    const low = { x: 600, y: 100, w: 300, h: 500 };
    expect(stackBox([a, low], { w: 480, h: 150 }, view, 8)).toEqual({ x: 600, y: 608, w: 300, h: 150 });
  });
  it('starts the next column to the left when the whole size does not fit below', () => {
    expect(stackBox([a], { w: 200, h: 460 }, view, 8)).toEqual({ x: 0, y: 0, w: 200, h: 460 });
    expect(stackBox([{ ...a, x: 500 }], { w: 200, h: 460 }, view, 8)).toEqual({ x: 292, y: 0, w: 200, h: 460 });
  });
  it('still returns a box inside the view when there is no room anywhere', () => {
    const r = stackBox([{ x: 0, y: 0, w: 400, h: 790 }], { w: 400, h: 790 }, view, 8)!;
    expect(r.x).toBe(0);
    expect(r.y).toBe(0);
  });
});

describe('dockSize', () => {
  it('clamps a side dock between the minimum and half the width', () => {
    expect(dockSize('left', 100, view)).toBe(MIN_DOCK);
    expect(dockSize('right', 480, view)).toBe(480);
    expect(dockSize('right', 900, view)).toBe(500);
  });
  it('clamps a top or bottom dock by the height', () => {
    expect(dockSize('top', 900, view)).toBe(400);
    expect(dockSize('bottom', 320, view)).toBe(320);
  });
});

describe('history', () => {
  const at = (ids: string[], i: number): Hist => ({ ids, at: i });
  it('pushes and moves the cursor to the new end', () => expect(go(at(['a'], 0), 'b')).toEqual(at(['a', 'b'], 1)));
  it('drops anything ahead of the cursor', () => expect(go(at(['a', 'b', 'c'], 0), 'd')).toEqual(at(['a', 'd'], 1)));
  it('does not push the topic it is already on', () => expect(go(at(['a', 'b'], 1), 'b')).toEqual(at(['a', 'b'], 1)));
  it('keeps the newest 50 entries', () => {
    let h = at(['0'], 0);
    for (let i = 1; i < CAP + 20; i++) h = go(h, String(i));
    expect(h.ids).toHaveLength(CAP);
    expect(h.ids[0]).toBe(String(20));
    expect(h.ids[h.at]).toBe(String(CAP + 19));
  });
  it('moves back and forward and stops at each end', () => {
    const h = at(['a', 'b', 'c'], 1);
    expect(back(h).at).toBe(0);
    expect(back(back(h)).at).toBe(0);
    expect(forward(h).at).toBe(2);
    expect(forward(forward(h)).at).toBe(2);
  });
});
