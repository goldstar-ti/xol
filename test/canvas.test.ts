import { beforeEach, describe, expect, it } from 'vitest';
import { centred, clamp, defaults, dropped, load, pack, shift, snap, stack, STEP, store, useCanvas, type Box } from '../src/lib/canvas';
import arrangement from '../src/lib/arrangement.json';

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
});

describe('canvas geometry', () => {
  it('snaps to multiples of 8', () => { expect(snap(13)).toBe(16); expect(snap(11)).toBe(8); });
  it('keeps the title bar reachable', () => {
    const b = clamp({ x: -900, y: -20, w: 400, h: 300 }, 1000, { w: 100, h: 100 });
    expect(b.x).toBe(0); expect(b.y).toBe(0);
    expect(clamp({ x: 5000, y: 0, w: 400, h: 300 }, 1000, { w: 100, h: 100 }).x).toBe(936);
  });
  it('never puts the move grip left of a canvas narrower than the reach', () => {
    expect(clamp({ x: 24, y: 0, w: 240, h: 300 }, 32, { w: 100, h: 100 }).x).toBe(0);
  });
  it('enforces the minimum size', () => { expect(clamp({ x: 0, y: 0, w: 10, h: 10 }, 1000, { w: 360, h: 260 })).toMatchObject({ w: 360, h: 260 }); });
  it('round trips through storage', () => {
    const boxes = { a: { box: { x: 1, y: 2, w: 3, h: 4 }, hidden: true, pinned: false } };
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

const ids = Object.keys(arrangement.cards);
const all = ids.map(id => ({ id, ...arrangement.cards[id as keyof typeof arrangement.cards] }));
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('pack', () => {
  it('stacks each designed column from the heights, so arrangement.json\'s y values only order it', () => {
    const d = stack(arrangement.cards);
    for (const c of all) expect(d[c.id].y).toBe(c.y);
    const taller = stack({ ...arrangement.cards, placement: { ...arrangement.cards.placement, h: arrangement.cards.placement.h + 100 } });
    expect(taller['key-popup'].y).toBe(d['key-popup'].y + 100); expect(taller.distances.y).toBe(d.distances.y + 100);
    expect(taller.timing.y).toBe(d.timing.y);
  });
  it('returns the designed boxes at 5000', () => {
    const out = pack(5000, all);
    expect(out.keyboard).toEqual({ x: 280, y: 84, w: 1216, h: 731 });
    expect(Object.keys(out)).toHaveLength(ids.length);
  });
  it.each([1920, 3840])('keeps designed widths, fits the width and never overlaps at %i', width => {
    const out = pack(width, all);
    for (const c of all) {
      expect(out[c.id].w).toBe(c.w); expect(out[c.id].h).toBe(c.h);
      expect(out[c.id].x + c.w).toBeLessThanOrEqual(width - 24);
    }
    const boxes = Object.values(out);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => expect(hit(a, b)).toBe(false)));
  });
  it('uses more columns on a wider screen', () => {
    const cols = (w: number) => new Set(Object.values(pack(w, all)).map(b => b.x)).size;
    expect(cols(3840)).toBeGreaterThan(cols(1920));
  });
  it('flows packed cards around a pinned card', () => {
    const fixed = { x: 24, y: 24, w: 600, h: 900 };
    const out = pack(1920, [{ id: 'pinned', w: 600, h: 900, fixed }, ...all]);
    expect(out.pinned).toEqual(fixed);
    for (const c of all) expect(hit(out[c.id], fixed)).toBe(false);
  });
  it('packs a card with no designed spot inside the width at 5000', () => {
    const out = pack(5000, [{ id: 'new', w: 340, h: 420 }, ...all]);
    expect(out.keyboard).toEqual({ x: 280, y: 84, w: 1216, h: 731 });
    expect(out.new.x + 340).toBeLessThanOrEqual(5000 - 24);
    for (const c of all) expect(hit(out[c.id], out.new)).toBe(false);
  });
  it('puts a card with no entry after the last column', () => {
    const d = defaults([{ id: 'new', w: 300, h: 200 }, { id: 'keyboard', w: 1, h: 1 }]);
    expect(d.new.x).toBeGreaterThan(4976); expect(d.keyboard.w).toBe(1216);
  });
});

describe('a drag or an arrow key', () => {
  const box = { x: 100, y: 100, w: 400, h: 300 }, min = { w: 100, h: 100 };
  it('moves or resizes by the pointer distance, or by one snap step per key', () => {
    expect(shift(box, 'move', 5, -3)).toEqual({ x: 105, y: 97, w: 400, h: 300 });
    expect(shift(box, 'size', 5, -3)).toEqual({ x: 100, y: 100, w: 405, h: 297 });
    expect(shift(box, 'move', STEP, 0).x).toBe(108);
  });
  it('saves only the card it moved, snapped', () => {
    expect(dropped('a', 'move', { ...box, x: 103, y: 99 }, 1920, min)).toEqual({ a: { x: 104, y: 96, w: 400, h: 300 } });
    expect(dropped('a', 'size', { ...box, w: 411, h: 289 }, 1920, min)).toEqual({ a: { x: 100, y: 100, w: 408, h: 288 } });
  });
  it('lets the cards nobody dragged keep packing to the width', () => {
    const cards = (width: number) => { const fixed = useCanvas.getState().cards; return pack(width, all.map(c => ({ ...c, fixed: fixed[c.id]?.box }))); };
    useCanvas.getState().open('drag', []);
    const at1920 = cards(1920), keyboard = at1920.keyboard;
    useCanvas.getState().put(dropped('keyboard', 'move', shift(keyboard, 'move', 40, 0), 1920, { w: 360, h: 260 }));
    expect(Object.keys(useCanvas.getState().cards)).toEqual(['keyboard']);
    const at3840 = cards(3840), others = all.filter(c => c.id !== 'keyboard');
    expect(others.filter(c => at3840[c.id].x !== cards(1920)[c.id].x).length).toBeGreaterThan(others.length / 2);
    expect(at3840.keyboard).toEqual(useCanvas.getState().cards.keyboard.box);
  });
});

describe('canvas store', () => {
  beforeEach(() => useCanvas.getState().open('s', ['late']));
  it('hides cards by default when told to and shows them again', () => {
    expect(useCanvas.getState().hidden).toEqual(['late']);
    useCanvas.getState().hide('a'); expect(useCanvas.getState().hidden).toEqual(['late', 'a']);
    useCanvas.getState().show('late'); useCanvas.getState().show('a');
    expect(useCanvas.getState().hidden).toEqual([]);
  });
  it('pins and unpins, keeping the box', () => {
    const box = { x: 8, y: 8, w: 100, h: 100 };
    useCanvas.getState().pin('a', box); expect(useCanvas.getState().cards.a).toEqual({ pinned: true, box });
    useCanvas.getState().pin('a'); expect(useCanvas.getState().cards.a.pinned).toBe(false);
  });
  it('persists and restores state, then resets to the defaults', () => {
    useCanvas.getState().hide('a'); useCanvas.getState().show('late');
    useCanvas.getState().open('s', ['late']);
    expect(useCanvas.getState().hidden).toEqual(['a']);
    useCanvas.getState().reset();
    expect(useCanvas.getState().hidden).toEqual(['late']); expect(load('s')).toBeNull();
  });
  it('reads an older arrangement of boxes only', () => {
    const box = { x: 1, y: 2, w: 3, h: 4 };
    mem.set('wmks.canvas.old', JSON.stringify({ a: box }));
    expect(load('old')).toEqual({ a: { box, hidden: false, pinned: false } });
    useCanvas.getState().open('old', ['a']);
    expect(useCanvas.getState().hidden).toEqual([]); expect(useCanvas.getState().cards.a.box).toEqual(box);
  });
});
