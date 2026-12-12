// Pure logic for the keys table: the rows, the filter, the changed set, selection by click and the grip drop.
import { diff } from './io';
import { at, between, move, order, pick } from './ops';
import type { Key, Layer } from './types';

export type Entry = { a: string; n: number; row: string; col: number; key: Key };
export type Mode = 'All' | 'Selected' | 'Changed';
export const MODES: Mode[] = ['All', 'Selected', 'Changed'];

export const entries = (l: Layer): Entry[] => order(l).map((a, n) => { const [r, i] = at(a); return { a, n: n + 1, row: r < 0 ? 'N' : String(r + 1), col: i + 1, key: pick(l, [a])[0] }; });

export const hintOf = (k: Key): string => k.hint ?? k.shiftLabel ?? k.longPress[0] ?? '';
export const kindOf = (k: Key): string => (k.action.type === 'enter' ? 'Enter' : k.action.type === 'text' || k.action.type === 'space' ? 'Key' : 'Modifier');

export const matches = (e: Entry, q: string): boolean => {
  const t = q.trim().toLowerCase();
  return !t || [e.key.label, e.key.action.type, hintOf(e.key)].some(v => (v ?? '').toLowerCase().includes(t));
};

// Addresses in `layer` that differ from `base`, which is the same layer when the document was opened.
export function changedKeys(base: Layer | undefined, layer: Layer): Set<string> {
  if (!base) return new Set(order(layer));
  const out = new Set<string>();
  for (const c of diff(base, layer)) {
    const [part, a, b] = c.path.split('.');
    if (part === 'numberRow' && b !== undefined) out.add(`-1:${a}`);
    else if (part === 'rows' && b !== undefined) out.add(`${a}:${b}`);
  }
  return new Set(order(layer).filter(a => out.has(a)));
}

export function visible(l: Layer, mode: Mode, q: string, sel: string[], changed: Set<string>): Entry[] {
  return entries(l).filter(e => matches(e, q) && (mode === 'All' || (mode === 'Selected' ? sel.includes(e.a) : changed.has(e.a))));
}

// Click selection: shift takes a range in reading order from the anchor, toggle flips one key, otherwise the key alone.
export function choose(l: Layer, sel: string[], anchor: string | null, a: string, shift: boolean, toggle: boolean): string[] {
  if (shift && anchor) { const r = between(l, anchor, a); return toggle ? [...new Set([...sel, ...r])] : r; }
  if (toggle) return sel.includes(a) ? sel.filter(s => s !== a) : [...sel, a];
  return [a];
}

// The insert index for `move` so the dragged key ends up where the key it was dropped on was.
export const dropIndex = (from: number, to: number): number => (from < to ? to + 1 : to);

// Move key `from` to where `to` is, in the same row, and return where the moved key now sits so the selection can follow it.
export const reorderKey = (l: Layer, from: Entry, to: Entry): string[] => move(l, [from.a], at(to.a)[0], dropIndex(from.col - 1, to.col - 1));

// A number typed into a cell, or null when it is not valid.
export function num(text: string, min: number, whole = false): number | null {
  const v = Number(text.trim());
  return text.trim() === '' || !Number.isFinite(v) || v < min || (whole && !Number.isInteger(v)) ? null : v;
}

export const EXTRA = { longPress: 'Long press', flick: 'Flick', shiftLabel: 'Shift label', labelScale: 'Label scale' } as const;
export type Extra = keyof typeof EXTRA;
export const extraText = (k: Key, c: Extra): string =>
  c === 'longPress' ? k.longPress.join(' ') : c === 'flick' ? Object.values(k.flick).join(' ') : String(k[c] ?? '');
