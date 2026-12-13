import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (f: string) => readFileSync(`src/styles/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const decls = (body: string) => Object.fromEntries([...body.matchAll(/(--wb-[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const block = (css: string, head: string) => decls(css.split(head)[1]?.split('}')[0] ?? '');

const light = block(read('wb-tokens.css'), ':root {');
const MODES = ['dark', 'colourful-light', 'colourful-dark'];
const overrides = Object.fromEntries(MODES.map(m => [m, block(read('wb-modes.css'), `html[data-theme="${m}"] {`)]));
// A colour token holds a colour literal (hex, rgb, hsl). Tokens built only from other tokens follow their parents.
const colourTokens = Object.keys(light).filter(k => /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(light[k]));
const all: Record<string, Record<string, string>> = { light, ...Object.fromEntries(MODES.map(m => [m, { ...light, ...overrides[m] }])) };

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// [foreground, background, minimum]
const PAIRS: [string, string, number][] = [
  ...['--wb-text', '--wb-mute', '--wb-faint', '--wb-placeholder', '--wb-accent-deep', '--wb-danger'].map(t => [t, '--wb-panel', 4.5] as [string, string, number]),
  ['--wb-text', '--wb-input', 4.5], ['--wb-text', '--wb-sel', 4.5],
  ['--wb-ink', '--wb-bg', 3], ['--wb-ink', '--wb-panel', 3], ['--wb-on-accent', '--wb-accent', 4.5],
  ['--wb-on-hud', '--wb-hud', 4.5], ['--wb-on-hud-mute', '--wb-hud', 4.5], ['--wb-on-lime', '--wb-lime', 4.5],
];
// "mode foreground/background": reason. None needed: every pair passes in every mode.
const EXEMPT: Record<string, string> = {};

describe('colour modes', () => {
  it('finds the light colour tokens', () => expect(colourTokens.length).toBeGreaterThan(15));

  for (const m of MODES) {
    it(`${m} overrides every colour token`, () => {
      expect(colourTokens.filter(k => !(k in overrides[m]))).toEqual([]);
      expect(Object.keys(overrides[m]).filter(k => !(k in light))).toEqual([]);
    });
  }

  for (const [mode, t] of Object.entries(all)) {
    it(`${mode} meets contrast`, () => {
      const fails = PAIRS.filter(([f, b]) => !(`${mode} ${f}/${b}` in EXEMPT)).flatMap(([f, b, min]) => {
        const r = ratio(t[f], t[b]);
        return r < min ? [`${f} on ${b} is ${r.toFixed(2)}:1, needs ${min}:1`] : [];
      });
      expect(fails).toEqual([]);
    });
  }
});
