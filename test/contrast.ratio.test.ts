import { describe, expect, it } from 'vitest';
import { ratio, verdict } from '../src/lib/contrast';

const BLACK = 0xff000000, WHITE = 0xffffffff;

describe('ratio', () => {
  it('gives 21 for black on white and 1 for equal colours', () => {
    expect(ratio(BLACK, WHITE)).toBeCloseTo(21, 5);
    expect(ratio(WHITE, BLACK)).toBeCloseTo(21, 5);
    expect(ratio(0xff336699, 0xff336699)).toBe(1);
  });
  it('composites a half-transparent label over its face first', () => {
    expect(ratio(0x80000000, WHITE)).toBeCloseTo(ratio(0xff7f7f7f, WHITE), 1);
    expect(ratio(0x80ffffff, BLACK)).toBeLessThan(ratio(WHITE, BLACK));
  });
  it('composites a half-transparent face over the board', () => {
    expect(ratio(BLACK, 0x00ffffff, WHITE)).toBeCloseTo(21, 5);
    expect(ratio(BLACK, 0x00ffffff, BLACK)).toBe(1);
  });
  it('applies the 4.5 and 3 thresholds', () => {
    expect(verdict(4.5)).toBe('good'); expect(verdict(4.49)).toBe('fair');
    expect(verdict(3)).toBe('fair'); expect(verdict(2.99)).toBe('poor');
  });
});
