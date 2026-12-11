import { beforeEach, describe, expect, it } from 'vitest';
import { centred, clamp, load, snap, store } from '../src/lib/canvas';

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
});

describe('canvas geometry', () => {
  it('snaps to multiples of 8', () => { expect(snap(13)).toBe(16); expect(snap(11)).toBe(8); });
  it('keeps the title bar reachable', () => {
    const b = clamp({ x: -900, y: -20, w: 400, h: 300 }, 1000, { w: 100, h: 100 });
    expect(b.x).toBe(-336); expect(b.y).toBe(0);
    expect(clamp({ x: 5000, y: 0, w: 400, h: 300 }, 1000, { w: 100, h: 100 }).x).toBe(936);
  });
  it('enforces the minimum size', () => { expect(clamp({ x: 0, y: 0, w: 10, h: 10 }, 1000, { w: 360, h: 260 })).toMatchObject({ w: 360, h: 260 }); });
  it('round trips through storage', () => {
    const boxes = { a: { x: 1, y: 2, w: 3, h: 4 } };
    store('t', boxes); expect(load('t')).toEqual(boxes);
  });
  it('returns null for missing or bad storage', () => {
    expect(load('none')).toBeNull();
    mem.set('wmks.canvas.bad', '{nope'); expect(load('bad')).toBeNull();
  });
  it('starts at the gap when the group is wider than the canvas', () => {
    const [a, b] = centred(500, [{ w: 400, h: 100 }, { w: 200, h: 100 }], 24);
    expect(a.x).toBe(24); expect(b.x).toBe(448);
  });
  it('centres the group symmetrically', () => {
    const [a, b] = centred(1000, [{ w: 400, h: 100 }, { w: 200, h: 100 }], 24);
    expect(a.x).toBe(188); expect(a.y).toBe(24);
    expect(b.x).toBe(a.x + 400 + 24); expect(a.x).toBe(1000 - (b.x + 200));
  });
});
