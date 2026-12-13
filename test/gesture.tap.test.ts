// Stage 1, ported from the phone's Kotlin tests (feature/ime/src/test/java/com/wasimaster/wmkeyboard/ime/). Each case names its test.
import { describe, expect, it } from 'vitest';
import { start, step } from '../src/lib/gesture/machine';
import type { Cfg, Out, Shift, State } from '../src/lib/gesture/types';
import { BLANK_KEY } from '../src/schema/key.fields';

const cfg = (key: object): Cfg => ({ key: { ...BLANK_KEY, ...key }, delayMs: 300, steerDp: 12, slopDp: 24, w: 52, h: 44, columns: 0 });
const letter = (label: string) => cfg({ label });
const shiftKey = cfg({ label: '⇧', action: { type: 'shift' } });

// One quick press and release of the key in `c`, with the shift state carried over.
function press(shift: Shift, c: Cfg, text = ''): { shift: Shift; text: string; out: Out[] } {
  let s: State = { ...start(c), shift }, out: Out[] = [];
  for (const e of [{ k: 'down', x: 20, y: 20, t: 0 }, { k: 'up', t: 50 }] as const) { const r = step(s, e); s = r.state; out = out.concat(r.out); }
  return { shift: s.shift, text: text + out.filter(o => o.k === 'type').map(o => (o as { text: string }).text).join(''), out };
}
const type = (shift: Shift, labels: string[]) => { const r = labels.reduce((a, l) => press(a.shift, letter(l), a.text), { shift, text: '' } as { shift: Shift; text: string }); return { shift: r.shift, text: r.text }; };

describe('stage 1: tap and shift', () => {
  it('ShiftStateFlowTest.kt:29 a shifted letter types a capital and lets go of the shift once', () => {
    const h = press('on', letter('h'));
    expect([h.text, h.shift]).toEqual(['H', 'off']);
    expect(type('on', ['h', 'i'])).toEqual({ shift: 'off', text: 'Hi' });
  });
  it('ShiftStateFlowTest.kt:47 caps lock survives typing', () => {
    expect(type('lock', ['o', 'k'])).toEqual({ shift: 'lock', text: 'OK' });
  });
  it('ShiftPressTest.kt:49 two taps with nothing between them still lock', () => {
    const one = press('off', shiftKey);
    expect(press(one.shift, shiftKey).shift).toBe('lock');
  });
  it('ShiftPressTest.kt:57 a letter between two quick taps means they are not a double tap', () => {
    const one = press('off', shiftKey), a = press(one.shift, letter('a'));
    expect(a.shift).toBe('off');
    expect(press(a.shift, shiftKey).shift).toBe('on');
  });
  it('ShiftPressTest.kt:77 a caps lock key locks shift', () => {
    expect(press('lock', cfg({ label: '⇪', action: { type: 'caps_lock' } })).shift).toBe('lock');
  });
});
