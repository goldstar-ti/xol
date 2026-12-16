import { describe, expect, it } from 'vitest';
import { dropped, fitHeight, GAP, pack, rest, settle, SCREEN, type Box } from '../src/lib/canvas';
import arrangement from '../src/lib/arrangement.json';

const cards = Object.entries(arrangement.cards).map(([id, c]) => ({ id, w: c.w, h: c.h }));
const narrowest = Math.min(...cards.map(c => c.w));

describe('pack at and past the designed width', () => {
  const designed = pack(SCREEN, cards);
  it('keeps every designed card at its place at the designed width', () => {
    expect(Math.max(...Object.values(designed).map(b => b.x + b.w))).toBeLessThanOrEqual(SCREEN);
  });
  it('still keeps the designed places just inside the room for one more column', () => {
    expect(pack(SCREEN + narrowest + GAP - 1, cards)).toEqual(designed);
  });
  it('packs from one more column of room, so a zoomed-out screen fills', () => {
    const wide = pack(SCREEN + narrowest + GAP, cards);
    expect(wide).not.toEqual(designed);
    expect(Math.max(...Object.values(wide).map(b => b.x))).toBeGreaterThan(Math.max(...Object.values(designed).map(b => b.x)));
  });
  it('puts a card past x 5000 when the canvas is 7750 wide', () => {
    expect(Math.max(...Object.values(pack(7750, cards)).map(b => b.x))).toBeGreaterThan(5000);
  });
});

describe('fit to height', () => {
  it('rounds the content height up to the grid, so nothing is cut off', () => {
    expect(fitHeight(201, 2000, 80)).toBe(208); expect(fitHeight(200, 2000, 80)).toBe(200);
  });
  it('is no taller than the room on screen, and no shorter than the card minimum', () => {
    expect(fitHeight(50000, 1900, 80)).toBe(1896); expect(fitHeight(10, 2000, 120)).toBe(120);
  });
  it('gives a height that a drop keeps as it is', () => {
    const h = fitHeight(333, 2000, 80), b = { x: 0, y: 0, w: 240, h };
    expect(dropped('a', 'size', b, 5000, { w: 100, h: 80 }).a.h).toBe(h);
  });
});

const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('packing around a dropped card', () => {
  const full = pack(SCREEN, cards), min = { w: 100, h: 100 };
  it('rests a card dropped under the keyboard GAP below it, and leaves the keyboard where it was', () => {
    const kb = full.keyboard, drop = { x: kb.x, y: kb.y + kb.h + 300, w: 300, h: 200 };
    const out = settle('selected', drop, [kb], [kb], SCREEN, min).selected;
    expect(out.y).toBe(kb.y + kb.h + GAP);
    const laid = pack(SCREEN, [...cards.filter(c => c.id !== 'selected'), { id: 'selected', w: 300, h: 200, fixed: out }]);
    expect(laid.keyboard).toEqual(kb);
  });
  it('fills a hole above a fixed card', () => {
    const fixed = { x: 24, y: 600, w: 400, h: 100 };
    const out = pack(1920, [{ id: 'a', w: 400, h: 200, fixed }, { id: 'b', w: 400, h: 200 }]);
    expect(out.b).toEqual({ x: 24, y: 24, w: 400, h: 200 });
  });
  it('closes the column when a designed card is hidden at 5000', () => {
    const out = pack(SCREEN, cards.filter(c => c.id !== 'placement'));
    expect(out['key-popup'].y).toBe(full.placement.y);
    expect(out.keyboard).toEqual(full.keyboard);
  });
  it('never overlaps a designed card with a card dropped on the keyboard spot', () => {
    const fixed = { x: full.keyboard.x + 40, y: full.keyboard.y + 40, w: 300, h: 200 };
    const out = pack(SCREEN, [...cards.filter(c => c.id !== 'selected'), { id: 'selected', w: 300, h: 200, fixed }]);
    for (const c of cards) if (c.id !== 'selected') expect(hit(out[c.id], fixed)).toBe(false);
  });
  it('treats a card with a size override as not at home', () => {
    const out = pack(SCREEN, cards.map(c => c.id === 'keyboard' ? { ...c, size: { w: 400, h: 300 } } : c));
    expect(out.keyboard).toMatchObject({ w: 400, h: 300 });
    expect(out.keyboard.x === full.keyboard.x && out.keyboard.y === full.keyboard.y).toBe(false);
  });
  it('steps a rested card down past a fixed card it would cover', () => {
    const above = { x: 0, y: 24, w: 400, h: 100 }, fixed = { x: 0, y: 140, w: 400, h: 100 };
    expect(rest({ x: 0, y: 500, w: 400, h: 100 }, [above, fixed], [fixed], 24).y).toBe(240 + GAP);
  });
});

describe('edge snap', () => {
  const wide = { x: 100, y: 24, w: 800, h: 300 }, min = { w: 100, h: 100 };
  it('lands a drop 20 px off a card right edge plus a gap beside that card', () => {
    const out = settle('n', { x: wide.x + wide.w + GAP + 20, y: 24, w: 200, h: 200 }, [wide], [], 5000, min).n;
    expect(out.x).toBe(wide.x + wide.w + GAP); expect(out.y).toBe(24);
  });
  it('puts two narrow cards under a wide one side by side', () => {
    const a = settle('a', { x: wide.x + 12, y: 700, w: 300, h: 200 }, [wide], [], 5000, min).a;
    expect(a).toMatchObject({ x: wide.x, y: wide.y + wide.h + GAP });
    const b = settle('b', { x: a.x + a.w + GAP - 16, y: 700, w: 300, h: 200 }, [wide, a], [], 5000, min).b;
    expect(b.x).toBe(a.x + a.w + GAP); expect(b.y).toBe(a.y);
  });
  it('does not snap beyond 24 px', () => {
    expect(settle('n', { x: 1200, y: 24, w: 200, h: 200 }, [wide], [], 5000, min).n.x).toBe(1200);
  });
});

describe('extra height', () => {
  const full = pack(SCREEN, cards), top = full.timing, below = Object.entries(full).filter(([, b]) => b.x < top.x + top.w && top.x < b.x + b.w && b.y > top.y).sort(([, a], [, b]) => a.y - b.y)[0][0];
  const withExtra = (extra: number, over: object = {}) => pack(SCREEN, cards.map(c => c.id === 'timing' ? { ...c, extra, ...over } : c));
  it('makes a designed card taller and pushes the card below it down by the same amount', () => {
    const out = withExtra(24);
    expect(out.timing.h).toBe(top.h + 24);
    expect(out[below].y).toBe(full[below].y + 24);
  });
  it('adds nothing to a saved size or a fixed box', () => {
    expect(withExtra(24, { size: { w: 500, h: 300 } }).timing.h).toBe(300);
    const fixed = { x: 40, y: 40, w: 500, h: 300 };
    expect(withExtra(24, { fixed }).timing).toEqual(fixed);
  });
  it('adds to the height of a card with no designed place', () => {
    expect(pack(1920, [{ id: 'new', w: 400, h: 200, extra: 24 }]).new.h).toBe(224);
  });
});
