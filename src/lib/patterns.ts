// A pattern is a field plus a shape every selected key gets now. The part that differs per key is left to fill.
import { addChars } from './keyedit';
import * as ops from './ops';
import { keyAt } from './spread';
import type { Key, Layer } from './types';

export type Pattern = { id: string; text: string; title: string; get(k: Key): string; set(k: Key, text: string): Partial<Key>; shape(k: Key): Partial<Key> };

const withUp = (k: Key, v: string) => { const flick = { ...k.flick }; if (v) flick.up = v; else delete flick.up; return { flick }; };
export const PATTERNS: Pattern[] = [
  { id: 'long-press-list', text: 'Every key pops up a list when held', title: 'Long press', get: k => k.longPress.join(' '), set: (_k, t) => ({ longPress: addChars([], t) }), shape: () => ({ longPress: [] }) },
  { id: 'flick-up-shifted', text: 'Flicking up types the shifted letter', title: 'Flick up', get: k => k.flick?.up ?? '', set: (k, t) => withUp(k, t.trim()), shape: k => withUp(k, k.shiftLabel ?? k.label?.toUpperCase() ?? '') },
];

const empty = (p: Pattern, k: Key) => p.get(k).trim() === '';
export const toFill = (l: Layer, sel: string[], p: Pattern) => sel.filter(a => { const k = keyAt(l, a); return k && empty(p, k); });
export const applyPattern = (l: Layer, sel: string[], p: Pattern) => sel.forEach(a => { const k = keyAt(l, a); if (k) ops.patch(l, [a], p.shape(k)); });
export const fillCell = (l: Layer, a: string, c: Pick<Pattern, 'set'>, text: string) => { const k = keyAt(l, a); if (k) ops.patch(l, [a], c.set(k, text)); };
