import { describe, expect, it } from 'vitest';
import { cellW, columnsOf, GRID as EMOJI, ZC } from '../src/ui/widgets/EmojiPanel';
import { around, reach, Z } from '../src/ui/widgets/FloatingButton';
import { cellOf, GRID } from '../src/ui/widgets/Grids';
import { BASE, longFont, LONG, ZP } from '../src/ui/widgets/SuggestionBar';

describe('floating button', () => {
  it('puts the menu items on arms as far out as the button, the item and the gap', () => {
    expect(reach(52, 52, 22)).toBeCloseTo(52 * Z + 22 * Z);
    const [x, y] = around(180, 80), [x2, y2] = around(270, 80);
    expect(x).toBeCloseTo(519 - 80); expect(y).toBeCloseTo(191); expect(x2).toBeCloseTo(519); expect(y2).toBeCloseTo(191 - 80);
  });
});

describe('emoji panel', () => {
  it('fits as many default cells as the panel holds, or the columns you set', () => {
    expect(columnsOf(cellW(44, 0), 0)).toBe(8);
    expect(cellW(44, 0)).toBe(44 * ZC);
    expect(columnsOf(cellW(44, 6), 6)).toBe(6);
    expect(cellW(64, 6) * 6).toBeCloseTo(EMOJI.w);
  });
});

describe('suggestion bar', () => {
  it('shrinks the long chip to fit, within the text size and the smallest size', () => {
    const fit = longFont(1, 0.5, 6);
    expect(fit).toBeGreaterThan(BASE * 0.5);
    expect(fit).toBeLessThan(BASE);
    expect(fit).toBeCloseTo((LONG.w - 12 * ZP) / (LONG.text.length * 0.48));
    expect(longFont(1, 0.9, 6)).toBe(BASE * 0.9);
    expect(longFont(0.8, 0.5, 0)).toBeCloseTo(Math.min(BASE * 0.8, LONG.w / (LONG.text.length * 0.48)));
  });
});

describe('grids', () => {
  it('shares the grid between columns and rows after the gaps', () => {
    const c = cellOf(4, 8);
    expect(c.w * 4 + 3 * 8).toBeCloseTo(GRID.w - 2 * GRID.pad);
    expect(c.h * 3 + 2 * 8).toBeCloseTo(GRID.h - 2 * GRID.pad);
    expect(cellOf(6, 8).w).toBeLessThan(c.w);
  });
});
