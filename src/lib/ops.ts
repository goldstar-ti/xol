// file: src/lib/ops.ts
// Pure layout operations. Call them inside store.edit() so every change is undoable.
// A key address is "row:index"; row -1 is the layer's numberRow.
import type { Key, Layer } from './types';

export const addr = (r: number, i: number) => `${r}:${i}`;
export const at = (a: string) => a.split(':').map(Number) as [number, number];
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));     // also unwraps immer drafts
const sorted = (sel: string[]) => sel.map(at).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

export function row(l: Layer, r: number): Key[] {
  if (r < 0) return (l.numberRow ??= []);
  if (r >= l.rows.length) l.rows.push([]);
  return l.rows[Math.min(r, l.rows.length - 1)];
}
export const pick = (l: Layer, sel: string[]) => sorted(sel).map(([r, i]) => row(l, r)[i]).filter(Boolean);
export const patch = (l: Layer, sel: string[], p: Partial<Key>) => pick(l, sel).forEach(k => Object.assign(k, clone(p)));
export const nudge = (l: Layer, sel: string[], dw: number) => pick(l, sel).forEach(k => (k.width = Math.max(0.25, +(k.width + dw).toFixed(2))));
export function even(l: Layer, sel: string[]) {              // share the selection's total width equally
  const ks = pick(l, sel), w = +(ks.reduce((s, k) => s + k.width, 0) / ks.length).toFixed(2);
  ks.forEach(k => (k.width = w));
}
export function longPress(l: Layer, sel: string[], chars: string[], mode: 'set' | 'add' | 'clear') {
  pick(l, sel).forEach(k => (k.longPress = mode === 'clear' ? [] : mode === 'set' ? [...chars] : [...new Set([...k.longPress, ...chars])]));
}
function take(l: Layer, sel: string[]): Key[] {
  const s = sorted(sel), ks = s.map(([r, i]) => row(l, r)[i]);
  s.reverse().forEach(([r, i]) => row(l, r).splice(i, 1));
  return ks;
}
const tidy = (l: Layer) => { l.rows = l.rows.filter(r => r.length); if (l.numberRow && !l.numberRow.length) l.numberRow = null; };

// Move the selection so it starts at (toR, toI). toR === rows.length makes a new row. Returns the new selection.
export function move(l: Layer, sel: string[], toR: number, toI: number): string[] {
  const target = row(l, toR);
  const i = toI - sorted(sel).filter(([r, n]) => row(l, r) === target && n < toI).length;
  target.splice(i, 0, ...take(l, sel));
  tidy(l);
  const r = toR < 0 ? -1 : l.rows.indexOf(target);
  return sel.map((_, n) => addr(r, i + n));
}
export function remove(l: Layer, sel: string[]) { take(l, sel); tidy(l); }
export function duplicate(l: Layer, sel: string[]) { sorted(sel).reverse().forEach(([r, i]) => row(l, r).splice(i + 1, 0, clone(row(l, r)[i]))); }
export function copyTo(from: Layer, sel: string[], to: Layer) { to.rows.push(clone(pick(from, sel))); }   // lands as a new bottom row
