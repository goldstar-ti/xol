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
// A quick press of `c` at `t` on the carried state, lifted 40 ms later.
const tapAt = (s: State, t: number, c?: Cfg): { state: State } => {
  let r = { state: c ? { ...s, cfg: c } : s };
  for (const e of [{ k: 'down', x: 20, y: 20, t }, { k: 'up', t: t + 40 }] as const) r = step(r.state, e);
  return r;
};
const taps = (at: number[], capsLockMs?: number) => { let s = start({ ...shiftKey, capsLockMs }); return at.map(t => { s = tapAt(s, t).state; return s; }); };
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
    expect(taps([0, 100]).map(r => r.shift)).toEqual(['on', 'lock']);
  });
  it('WMKeyboardService.kt:19269 a second tap after the caps lock interval turns shift off, not on to lock', () => {
    expect(taps([0, 500]).map(r => r.shift)).toEqual(['on', 'off']);
    expect(taps([0, 200], 150).map(r => r.shift)).toEqual(['on', 'off']);
    expect(taps([0, 200], 600).map(r => r.shift)).toEqual(['on', 'lock']);
  });
  it('a letter between two quick taps resets the double tap window', () => {
    let s = tapAt(start(shiftKey), 0).state;
    s = tapAt(s, 50, letter('a')).state;
    expect(tapAt(s, 100, shiftKey).state.shift).toBe('on');
  });
  it('ShiftPressTest.kt:57 a letter between two quick taps means they are not a double tap', () => {
    const one = press('off', shiftKey), a = press(one.shift, letter('a'));
    expect(a.shift).toBe('off');
    expect(press(a.shift, shiftKey).shift).toBe('on');
  });
  it('ShiftPressTest.kt:77 shift tapped on a lock turns it off', () => {
    expect(press('lock', shiftKey).shift).toBe('off');
  });
  it('a caps lock key locks shift', () => {
    expect(press('lock', cfg({ label: '⇪', action: { type: 'caps_lock' } })).shift).toBe('lock');
  });
});
