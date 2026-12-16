import { describe, expect, it } from 'vitest';
import { hexOfCss } from '../src/lib/colour';

describe('hexOfCss', () => {
  it('reads a computed rgb colour', () => expect(hexOfCss('rgb(14, 26, 31)')).toBe('#0e1a1f'));
  it('reads an opaque rgba colour', () => expect(hexOfCss('rgba(255, 255, 255, 1)')).toBe('#ffffff'));
  it('gives nothing for a transparent colour or something that is not rgb', () => {
    expect(hexOfCss('rgba(0, 0, 0, 0)')).toBeUndefined();
    expect(hexOfCss('transparent')).toBeUndefined();
    expect(hexOfCss('rgb(300, 0, 0)')).toBeUndefined();
  });
});
