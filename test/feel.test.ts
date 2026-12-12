import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { range, write } from '../src/lib/preview';
import { REGISTRY } from '../src/ui/registry';
import { FIELDS as GLIDE, KW, wordAt } from '../src/ui/widgets/Glide';
import { clickOf, pulse } from '../src/ui/widgets/KeySound';
import { travel } from '../src/ui/widgets/Trackpad';
import { level, loud } from '../src/ui/widgets/Voice';

describe('typing feel mappings', () => {
  it('keeps the word preview inside the frame', () => {
    expect(wordAt(0, 56)).toEqual({ x: 151, y: 72 });
    expect(wordAt(20, 160).y).toBe(28);
  });
  it('moves the pointer in whole steps scaled by speed', () => {
    expect(travel(10, 12, 100)).toBe(0);
    expect(travel(40, 12, 100)).toBe(36);
    expect(travel(40, 12, 200)).toBe(72);
    expect(travel(-40, 12, 50)).toBe(-18);
  });
  it('varies the click pitch within the spread and caps the loudness', () => {
    expect(clickOf(0.5, 0, 0.9).hz).toBe(clickOf(0.5, 0, 0.1).hz);
    expect(clickOf(1, 0.2, 1).hz).toBeCloseTo(1800 * 1.2);
    expect(clickOf(1, 0.2, 0).hz).toBeCloseTo(1800 * 0.8);
    expect(clickOf(5, 0, 0.5).gain).toBeLessThanOrEqual(0.5);
  });
  it('draws the haptic pulse from its length and amplitude', () => {
    expect(pulse(60, 255)).toEqual({ w: 216, h: 90 });
    expect(pulse(15, 0).w).toBeCloseTo(54);
  });
  it('lifts the meter by the gain and marks bars above the threshold', () => {
    expect(level(0.1, 0)).toBeCloseTo(0.4);
    expect(level(0.1, 20)).toBe(1);
    expect(level(0.1, -10)).toBeLessThan(level(0.1, 0));
    expect(loud(0.6, 0.5)).toBe(true);
    expect(loud(0.4, 0.5)).toBe(false);
  });
});

describe('typing feel cards', () => {
  const ids = ['glide-typing', 'trackpad', 'sound-and-haptics', 'handwriting', 'voice-input'];
  const cards = REGISTRY.filter(e => ids.includes(e.id));
  it('registers all five in Typing feel, with voice input hidden', () => {
    expect(cards.map(c => c.id).sort()).toEqual([...ids].sort());
    for (const c of cards) expect(c.group).toBe('Typing feel');
    expect(cards.filter(c => !c.shown).map(c => c.id)).toEqual(['voice-input']);
  });
  it('has a range for every numeric field, and writes only the field it is given', () => {
    for (const c of cards) for (const f of c.fields!) {
      if (f === 'handwriting_pen_color') continue;
      expect(range(f), f).toBeDefined();
      expect(Object.keys(produce({ settings: {} as Record<string, any> }, d => { write(d, f, 1); }).settings), f).toEqual([f]);
    }
    expect(GLIDE).toHaveLength(9);
    expect(KW).toBeGreaterThan(0);
  });
});
