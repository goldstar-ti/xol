// file: src/lib/geom.ts
import type { Key, Layer, Obj, Pref, Theme } from './types';
import { addr } from './ops';

export type Rect = { a: string; r: number; i: number; x: number; y: number; w: number; h: number; key: Key };
export type Metrics = { W: number; keyH: number; numH: number; gap: number; pad: number };
// Galaxy S26 Ultra (SM-S948). PJ's phone reports a minimum width of 500 dp. The height assumes a 1440 x 3120 panel.
export const DEVICES: Obj = { portrait: { W: 500, H: 1083 }, landscape: { W: 1083, H: 500 } };

const num = (s: Record<string, Pref>, k: string, d: number) => (typeof s[k]?.value === 'number' ? s[k].value : d);
export const metrics = (s: Record<string, Pref>, t: Theme | undefined, W: number): Metrics => ({
  W,
  keyH: t?.keyHeightDp ?? num(s, 'key_height', 48),
  numH: t?.numberRowHeightDp ?? num(s, 'number_row_height', 40),
  gap: 6 * (t?.keyGapScale ?? num(s, 'key_gap_scale', 1)),      // ASSUMPTION A2: 6 dp base gap
  pad: 3 * (t?.sidePadScale ?? 1),                               // ASSUMPTION A3: 3 dp side pad
});

const sum = (r: Key[]) => r.reduce((s, k) => s + k.width, 0);
// ASSUMPTION A4: the widest row fills the board and sets the unit; narrower rows are centred.
export function place(l: Layer, m: Metrics): { rects: Rect[]; H: number } {
  const rows: [number, Key[]][] = [...(l.numberRow?.length ? [[-1, l.numberRow] as [number, Key[]]] : []), ...l.rows.map((r, i) => [i, r] as [number, Key[]])];
  const units = Math.max(1, ...rows.map(([, r]) => sum(r))), u = (m.W - 2 * m.pad) / units;
  const rects: Rect[] = []; let y = 0;
  for (const [r, keys] of rows) {
    const h = r < 0 ? m.numH : m.keyH; let x = m.pad + ((units - sum(keys)) * u) / 2;
    keys.forEach((key, i) => { const w = key.width * u; rects.push({ a: addr(r, i), r, i, x: x + m.gap / 2, y: y + m.gap / 2, w: w - m.gap, h: h * (key.rowSpan || 1) - m.gap, key }); x += w; });
    y += h;
  }
  return { rects, H: y };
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
