// file: src/lib/geom.ts
import type { Key, Layer, Obj, Pref, Theme } from './types';
import { addr } from './ops';

export type Rect = { a: string; r: number; i: number; x: number; y: number; w: number; h: number; key: Key };
export type Metrics = { W: number; keyH: number; numH: number; gap: number; pad: number; gv?: number; last?: number };
// Galaxy S26 Ultra (SM-S948). It can report a minimum width of 500 dp. The height assumes a 1440 x 3120 panel.
export const DEVICES: Obj = { portrait: { W: 500, H: 1083 }, landscape: { W: 1083, H: 500 } };

export const SCALE = 1.6;                                   // px per dp by default
export const share = (dp: number, side: string) => dp / DEVICES[side].H;
// Where the number row and the last key row end, in px at `scale`.
export function edges(rects: Rect[], H: number, m: Metrics, scale = SCALE) {
  const n = rects.filter(k => k.r < 0), gv = (m.gap * GAP_V) / GAP_H / 2;
  return { number: n.length ? (Math.max(...n.map(k => k.y + k.h)) + gv) * scale : undefined, keys: (H - ROWS_PAD_V) * scale };
}

const GAP_H = 2.5, GAP_V = 4, ROWS_PAD_H = 1.5, ROWS_PAD_V = 2;
const num = (s: Record<string, Pref>, k: string, d: number) => (typeof s[k]?.value === 'number' ? s[k].value : d);
// Gap and side padding as the keyboard reads them: a non-null theme value wins over the setting, then the default. `from` says which one won.
export type From = 'theme' | 'setting' | 'default';
type Val = { value: number; from: From };
export type Spacing = { gap: Val; both: Val; left: Val; right: Val };
const pick = (s: Record<string, Pref>, t: Theme | undefined, setting: string, field: string, fall: Val): Val => {
  const a = t?.[field], b = s[setting]?.value;
  return typeof a === 'number' ? { value: a, from: 'theme' } : typeof b === 'number' ? { value: b, from: 'setting' } : fall;
};
export function spacing(s: Record<string, Pref>, t: Theme | undefined): Spacing {
  const both = pick(s, t, 'side_pad_scale', 'sidePadScale', { value: 0, from: 'default' });
  return { gap: pick(s, t, 'key_gap_scale', 'keyGapScale', { value: 1, from: 'default' }), both, left: pick(s, t, 'side_pad_left_scale', 'sidePadLeftScale', both), right: pick(s, t, 'side_pad_right_scale', 'sidePadRightScale', both) };
}
export const metrics = (s: Record<string, Pref>, t: Theme | undefined, W: number): Metrics => {
  const sp = spacing(s, t), keyH = t?.keyHeightDp ?? num(s, 'key_height', 48), numPref = num(s, 'number_row_height', 0);
  return { W: W * (1 - sp.left.value - sp.right.value), keyH, numH: t?.numberRowHeightDp ?? (numPref > 0 ? numPref : s.key_height ? keyH : 42), gap: 2 * GAP_H * sp.gap.value, pad: ROWS_PAD_H };
};

const sum = (r: Key[]) => r.reduce((s, k) => s + k.width, 0);
// The grid width is the most common row width, ties to the wider; a spanning key's column counts in the rows below it.
function gridWidth(rows: Key[][]) {
  const w = rows.map(sum);
  rows.forEach((r, i) => r.forEach(k => { for (let j = i + 1; j < Math.min(rows.length, i + (k.rowSpan || 1)); j++) w[j] += k.width; }));
  const n = new Map<number, number>();
  w.forEach(x => n.set(Math.round(x * 100), (n.get(Math.round(x * 100)) ?? 0) + 1));
  return [...n].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] / 100 || 1;
}
export function place(l: Layer, m: Metrics): { rects: Rect[]; H: number } {
  const grid = gridWidth(l.rows), foot = l.rows.length - 1;
  const rows: [number, Key[]][] = [...(l.numberRow?.length ? [[-1, l.numberRow] as [number, Key[]]] : []), ...l.rows.map((r, i) => [i, r] as [number, Key[]])];
  const gv = m.gv ?? (m.gap * GAP_V) / GAP_H;
  const rects: Rect[] = []; let y = ROWS_PAD_V;
  for (const [r, keys] of rows) {
    const spaces = keys.filter(k => k.action.type === 'space'), slack = r >= 0 && spaces.length === 1 ? grid - sum(keys) : 0;
    const wOf = (k: Key) => k.width + (slack > 0.01 && k === spaces[0] ? slack : 0);
    const total = keys.reduce((s, k) => s + wOf(k), 0), u = (m.W - 2 * m.pad) / Math.max(grid, total);
    const h = r < 0 ? m.numH : r === foot && m.last ? m.last : m.keyH; let x = m.pad + ((Math.max(grid, total) - total) * u) / 2;
    keys.forEach((key, i) => { const w = wOf(key) * u; rects.push({ a: addr(r, i), r, i, x: x + m.gap / 2, y: y + gv / 2, w: w - m.gap, h: (h + gv) * (key.rowSpan || 1) - gv, key }); x += w; });
    y += h + gv;
  }
  return { rects, H: y + ROWS_PAD_V };
}
// Where a drop at (x, y) lands: the row under the pointer, before the first key whose centre is right of x.
export function dropAt(rects: Rect[], H: number, x: number, y: number): [r: number, i: number] {
  if (!rects.length) return [0, 0];
  const last = rects[rects.length - 1].r;
  if (y > H) return [last + 1, 0];
  const hit = rects.reduce((b, k) => (Math.abs(k.y + k.h / 2 - y) < Math.abs(b.y + b.h / 2 - y) ? k : b));
  const inRow = rects.filter(k => k.r === hit.r), next = inRow.find(k => k.x + k.w / 2 > x);
  return [hit.r, next ? next.i : inRow.length];
}
// The key one row up (dir -1) or down (1) from address a whose centre is nearest a's centre; a itself at the edge.
export function vstep(rects: Rect[], a: string, dir: -1 | 1): string {
  const from = rects.find(k => k.a === a);
  if (!from) return a;
  const rows = [...new Set(rects.map(k => k.r))].sort((p, q) => p - q), to = rows[rows.indexOf(from.r) + dir];
  if (to === undefined) return a;
  const cx = from.x + from.w / 2;
  return rects.filter(k => k.r === to).reduce((b, k) => (Math.abs(k.x + k.w / 2 - cx) < Math.abs(b.x + b.w / 2 - cx) ? k : b)).a;
}
