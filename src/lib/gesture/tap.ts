// A tap: what the key types, what shift does, and which shift state the key shows.
import type { Key } from '../types';
import type { Out, Result, Shift, State } from './types';

const rule = (id: string): Out => ({ k: 'rule', id });

// Shift is one-shot, then caps lock, then off (ShiftPressTest.kt, "two taps with nothing between them still lock").
const NEXT: Record<Shift, Shift> = { off: 'on', on: 'lock', lock: 'off' };

export const shown = (key: Key, shift: Shift): string => shift !== 'off' && key.shiftLabel ? key.shiftLabel : key.label ?? '';

export function typed(key: Key, shift: Shift): string {
  const base = key.output ?? key.label ?? '';
  return shift !== 'off' ? key.shiftText ?? key.shiftLabel ?? base.toUpperCase() : base;
}

// A typed character uses a one-shot shift up and leaves a lock.
export function typeOut(s: State, text: string, rules: string[]): Result {
  const out: Out[] = [{ k: 'type', text }, ...rules.map(rule)];
  if (s.shift === 'on') { out.push({ k: 'shift', state: 'off' }, rule('shift-ends')); return { state: { ...s, shift: 'off' }, out }; }
  if (s.shift === 'lock') out.push(rule('lock-stays'));
  return { state: s, out };
}

export function tap(s: State): Result {
  const key = s.cfg.key, type = key.action.type, set = (shift: Shift, id: string): Result => ({ state: { ...s, shift }, out: [{ k: 'shift', state: shift }, rule(id)] });
  if (type === 'shift') return set(NEXT[s.shift], s.shift === 'off' ? 'shift-on' : s.shift === 'on' ? 'shift-double' : 'shift-lock-off');
  if (type === 'caps_lock') return set('lock', 'caps-lock-action');
  if (type === 'shift_off') return set('off', 'shift-off-action');
  if (type === 'text') {
    const text = typed(key, s.shift);
    return text ? typeOut(s, text, s.shift === 'off' ? [] : [key.shiftText ?? key.shiftLabel ? 'shift-fields' : 'shift-capital']) : { state: s, out: [] };
  }
  const extras = { ...key.action };
  delete (extras as { type?: string }).type;
  return { state: s, out: [{ k: 'action', type, extras }, rule('action-described')] };
}
