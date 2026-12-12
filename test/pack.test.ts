import { describe, expect, it } from 'vitest';
import { dropped, fitHeight, GAP, pack, SCREEN } from '../src/lib/canvas';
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
