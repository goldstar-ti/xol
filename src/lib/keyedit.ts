// Pure edits behind the selected-keys card: the long-press list, the hint drag and the flick pad layout.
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
export const dropCell = <T,>(list: T[], from: number, to: number | null): T[] => (to === null ? removeAt(list, from) : reorder(list, from, to));

// The cell a pointer at x lands on, given each cell's right edge.
export const slot = (rights: number[], x: number): number => { const i = rights.findIndex(r => x < r); return i < 0 ? rights.length - 1 : i; };
export const outside = (r: { left: number; right: number; top: number; bottom: number }, x: number, y: number, m: number) =>
  x < r.left - m || x > r.right + m || y < r.top - m || y > r.bottom + m;

const tenth = (n: number) => Math.round(n * 10) / 10;
export const hintDrag = (k: Obj, dx: number, dy: number) => ({ hintShiftXDp: tenth((k.hintShiftXDp ?? 0) + dx), hintShiftYDp: tenth((k.hintShiftYDp ?? 0) + dy) });
export const labelDrag = (k: Obj, dy: number) => ({ labelShiftY: tenth((k.labelShiftY ?? 0) + dy) });

export const FLICK_GRID = ['up_left', 'up', 'up_right', 'left', null, 'right', 'down_left', 'down', 'down_right'] as const;
