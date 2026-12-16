import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ADVICE, ADVICE_H } from '../src/lib/advice';
import { REGISTRY } from '../src/ui/registry';

const VISUAL = [...REGISTRY.filter(e => e.fields).map(e => e.id), 'keyboard', 'landscape', 'theme-preview'].sort();

describe('card advice', () => {
  it('has a line for every visual card and for nothing else', () => expect(Object.keys(ADVICE).sort()).toEqual(VISUAL));
  it('keeps each line to one or two sentences ending in a full stop, with no dash and no double space', () => {
    for (const [id, line] of Object.entries(ADVICE)) {
      expect(line, id).toMatch(/\.$/);
      expect(line, id).not.toMatch(/[–—]|\s{2}/);
      expect(line.split(/\.\s+/).length, id).toBeLessThanOrEqual(2);
    }
  });
  it('fits the narrowest cards in about 55 characters and the rest in about 80', () => {
    for (const e of REGISTRY.filter(e => ADVICE[e.id])) expect(ADVICE[e.id].length, e.id).toBeLessThanOrEqual(e.w < 500 ? 55 : 80);
  });
  it('is as tall as the line the stylesheet draws', () => {
    expect(readFileSync('src/styles/app-advice.css', 'utf8')).toContain('--wb-advice-h: var(--wb-gap-l)');
    expect(readFileSync('src/styles/wb-controls.css', 'utf8')).toContain(`--wb-gap-l: ${ADVICE_H}px`);
  });
});
