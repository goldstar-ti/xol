// Pure edits behind the selected-keys card: the long-press list, the hint drag and the flick pad layout.
import { SCALE } from './geom';
import { clamp, range } from './preview';
import type { Key, Obj } from './types';

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const agree = (keys: Key[], get: (k: Key) => unknown) => keys.every(k => same(get(k), get(keys[0])));

export const reorder = <T,>(list: T[], from: number, to: number): T[] => {
  const out = [...list];
  if (from === to || !(from in out) || !(to in out)) return out;
  out.splice(to, 0, ...out.splice(from, 1));
  return out;
};
export const removeAt = <T,>(list: T[], i: number): T[] => list.filter((_, n) => n !== i);
export const addChars = (list: string[], text: string): string[] => [...new Set([...list, ...text.split(/\s+/).filter(Boolean)])];
// The list after a drop, or null when the drop changes nothing, so a click with no movement writes nothing.
export const dropCell = <T,>(list: T[], from: number, to: number | null): T[] | null => {
  const next = to === null ? removeAt(list, from) : reorder(list, from, to);
  return same(next, list) ? null : next;
};

// The cell a pointer at x lands on, given each cell's right edge.
export const slot = (rights: number[], x: number): number => { const i = rights.findIndex(r => x < r); return i < 0 ? rights.length - 1 : i; };
export const outside = (r: { left: number; right: number; top: number; bottom: number }, x: number, y: number, m: number) =>
  x < r.left - m || x > r.right + m || y < r.top - m || y > r.bottom + m;

// A drag in pixels as a value in the field's own unit, kept to the field's step and clamped to its range.
const unit = (f: string, v: number) => { const { step } = range(f); return clamp(f, Math.round(Math.round(v / step) * step * 1e4) / 1e4) as number; };
// Hint shifts are dp, drawn at SCALE px per dp. The label shift is a fraction of the key's height, so it needs that height in px.
export const hintDrag = (k: Obj, dx: number, dy: number) => ({
  hintShiftXDp: unit('key.hintShiftXDp', (k.hintShiftXDp ?? 0) + dx / SCALE), hintShiftYDp: unit('key.hintShiftYDp', (k.hintShiftYDp ?? 0) + dy / SCALE),
});
export const labelDrag = (k: Obj, dy: number, keyH: number) => ({ labelShiftY: unit('key.labelShiftY', (k.labelShiftY ?? 0) + dy / keyH) });

export const FLICK_GRID = ['up_left', 'up', 'up_right', 'left', null, 'right', 'down_left', 'down', 'down_right'] as const;
