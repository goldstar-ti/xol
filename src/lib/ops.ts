// file: src/lib/ops.ts
// Pure layout operations. Call them inside store.edit() so every change is undoable.
// A key address is "row:index"; row -1 is the layer's numberRow.
import { BLANK_KEY } from '../schema/key.fields';
import type { Key, Layer, Layout, Obj } from './types';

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
// Merge `p` into an object field (action or flick) of each selected key; a null value removes that entry.
export const merge = (l: Layer, sel: string[], field: string, p: Obj) => pick(l, sel).forEach(k => {
  const o: Obj = { ...clone(k[field] ?? {}), ...clone(p) };
  Object.keys(o).forEach(n => o[n] == null && delete o[n]);
  k[field] = o;
});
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
const heights = (l: Layer, n: number): number[] | null => { const h: unknown = l.rowHeights; return Array.isArray(h) && h.length === n && h.every(x => typeof x === 'number') ? h : null; };
const tidy = (l: Layer) => {
  const h = heights(l, l.rows.length) ?? heights(l, l.rows.length - 1);
  if (h) l.rowHeights = l.rows.flatMap((r, i) => (r.length ? [h[i] ?? h[h.length - 1]] : []));
  l.rows = l.rows.filter(r => r.length); if (l.numberRow && !l.numberRow.length) l.numberRow = null; };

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

// Every key address in reading order: the number row first, then each row left to right.
export const order = (l: Layer): string[] => [...(l.numberRow ?? []).map((_, i) => addr(-1, i)), ...l.rows.flatMap((r, n) => r.map((_, i) => addr(n, i)))];
// Every address on the same row as `a`, left to right. Empty if `a` is missing.
export const rowOf = (l: Layer, a: string): string[] => { const all = order(l), r = at(a)[0]; return all.includes(a) ? all.filter(k => at(k)[0] === r) : []; };
// The selection after a row action on `row`. All sets the row (kept with the rest when `add`), none always drops the row, invert flips the row's keys and keeps the rest only when `add`.
export function rowPick(row: string[], sel: string[], op: 'all' | 'none' | 'invert', add: boolean): string[] {
  const rest = sel.filter(a => !row.includes(a)), flipped = row.filter(a => !sel.includes(a));
  if (op === 'none') return rest;
  if (op === 'all') return add ? [...rest, ...row] : row;
  return add ? [...rest, ...flipped] : flipped;
}
export type Span = { a: string; r: number; x: number; w: number };
// The keys from a to b inclusive. Reading order runs along `order`; rectangle takes the keys whose laid out span overlaps the span from a to b, on every row between theirs.
// Empty if either address is missing. Rectangle needs the laid out `rects` and falls back to reading order without them.
export function between(l: Layer, a: string, b: string, mode: 'reading' | 'rect' = 'reading', rects?: Span[]): string[] {
  const all = order(l), i = all.indexOf(a), j = all.indexOf(b);
  if (i < 0 || j < 0) return [];
  const ra = rects?.find(k => k.a === a), rb = rects?.find(k => k.a === b);
  if (mode !== 'rect' || !rects || !ra || !rb) return all.slice(Math.min(i, j), Math.max(i, j) + 1);
  const lo = Math.min(ra.x, rb.x), hi = Math.max(ra.x + ra.w, rb.x + rb.w), r0 = Math.min(ra.r, rb.r), r1 = Math.max(ra.r, rb.r);
  return rects.filter(k => k.r >= r0 && k.r <= r1 && k.x < hi && k.x + k.w > lo).map(k => k.a);
}
// Move the selection one place along its row (-1 left, 1 right). A block stops at the row's end. Returns the new selection.
export function slide(l: Layer, sel: string[], d: -1 | 1): string[] {
  const s = sorted(sel), r = s[0]?.[0];
  if (r === undefined || s.some(x => x[0] !== r)) return sel;
  const ks = row(l, r), on = ks.map((_, i) => s.some(x => x[1] === i)), idx = ks.map((_, i) => (d < 0 ? i : ks.length - 1 - i));
  idx.forEach(i => { const j = i + d; if (on[i] && !on[j] && j >= 0 && j < ks.length) { [ks[i], ks[j]] = [ks[j], ks[i]]; [on[i], on[j]] = [false, true]; } });
  return on.flatMap((x, i) => (x ? [addr(r, i)] : []));
}

const blank = (): Key => clone(BLANK_KEY);
// Insert a key at (r, i). It is a copy of a neighbour with its label, long press and flick cleared, then `template` laid over it. Returns the new selection.
export function insertKey(l: Layer, r: number, i: number, template: Partial<Key> = {}): string[] {
  const target = row(l, r), near = target[i - 1] ?? target[i] ?? l.rows[Math.max(0, r - 1)]?.[0] ?? l.rows[0]?.[0];
  const k: Key = { ...(near ? clone(near) : blank()), label: null, longPress: [], flick: {}, ...clone(template) };
  const n = Math.min(i, target.length);
  target.splice(n, 0, k);
  return [addr(r < 0 ? -1 : l.rows.indexOf(target), n)];
}
// Add an empty row at the bottom, holding one blank key. Returns the new selection.
export function addRow(l: Layer): string[] {
  const h = heights(l, l.rows.length), sel = insertKey(l, l.rows.length, 0);
  if (h?.length) h.push(h[h.length - 1]);
  return sel;
}
export function swapRows(l: Layer, a: number, b: number) {
  if (a === b || [a, b].some(r => r < 0 || r >= l.rows.length)) return;
  const h = heights(l, l.rows.length);
  if (h) [h[a], h[b]] = [h[b], h[a]];
  [l.rows[a], l.rows[b]] = [l.rows[b], l.rows[a]];
}
export function moveRow(l: Layer, from: number, to: number) {
  if (from === to || [from, to].some(r => r < 0 || r >= l.rows.length)) return;
  const h = heights(l, l.rows.length);
  if (h) h.splice(to, 0, ...h.splice(from, 1));
  l.rows.splice(to, 0, ...l.rows.splice(from, 1));
}
export function setNumberRow(l: Layer, on: boolean) {
  if (!on) { l.numberRow = null; return; }
  if (l.numberRow?.length) return;
  const base = l.rows[0]?.[0];
  l.numberRow = [...'1234567890'].map(c => ({ ...(base ? clone(base) : blank()), label: c, output: null, longPress: [], flick: {}, action: { type: 'text' } }));
}
// Copy the first selected key's long-press list to the other selected keys.
export function copyLongPress(l: Layer, sel: string[]) { const [from] = pick(l, sel.slice(0, 1)); if (from) longPress(l, sel.slice(1), from.longPress, 'set'); }

// Per-row height. `rowHeights` is only written where the layer already has one number per row.
export function setRowHeight(l: Layer, i: number, v: number) {
  const h: unknown = l.rowHeights;
  if (!Array.isArray(h) || !h.every(n => typeof n === 'number') || i < 0 || i >= h.length) return;
  h[i] = v;
}

// Layouts. Only custom layouts can be edited; built-in and asset_ ones are duplicated first.
export const editable = (lo: Layout) => lo.id.startsWith('custom_');
export const cloneLayout = (lo: Layout, id: string, name: string): Layout => ({ ...clone(lo), id, name });
export function emptyLayout(from: Layout | undefined, id: string, name: string): Layout {
  const lo = cloneLayout(from ?? { id, name, langId: 'en', layers: {} }, id, name), src = from?.layers.letters;
  lo.layers = { letters: { ...(src ? clone(src) : {}), numberRow: null, rows: [[blank()]] } };
  return lo;
}
export function copyLayer(lo: Layout, from: string, name: string): boolean {
  if (!lo.layers[from] || !name || lo.layers[name]) return false;
  lo.layers[name] = clone(lo.layers[from]);
  return true;
}
export function removeLayer(lo: Layout, name: string): boolean {
  if (name === 'letters' || !lo.layers[name]) return false;
  delete lo.layers[name];
  return true;
}
