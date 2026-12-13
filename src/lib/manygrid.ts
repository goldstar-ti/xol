// The grid for several keys: which columns differ, and which cell Tab goes to next.
import { agree } from './keyedit';
import { at } from './ops';
import type { Pattern } from './patterns';
import type { Key } from './types';

export type Col = Pick<Pattern, 'id' | 'title' | 'get' | 'set'>;
const str = (id: string, title: string): Col => ({ id, title, get: k => k[id] ?? '', set: (_k, t) => ({ [id]: t.trim() || null }) });
const width: Col = { id: 'width', title: 'Width', get: k => String(k.width), set: (_k, t) => (parseFloat(t) > 0 ? { width: parseFloat(t) } : {}) };
export const COLS: Col[] = [str('label', 'Label'), str('output', 'Types'), str('shiftLabel', 'Shift label'), str('shiftText', 'Shift types'), str('hint', 'Hint'), width];

// The pattern's column first, then every other column whose values are not the same on all the keys.
export const columns = (keys: Key[], p?: Pattern | null): Col[] => [...(p ? [p] : []), ...COLS.filter(c => !agree(keys, k => c.get(k)))];
export const inOrder = (sel: string[]) => [...sel].sort((a, b) => { const [r, i] = at(a), [s, j] = at(b); return r - s || i - j; });

// The next editable cell in reading order, or null past the first or last one.
export function nextCell(open: boolean[][], r: number, c: number, d: 1 | -1): [number, number] | null {
  const cells = open.flatMap((row, i) => row.flatMap((ok, j) => (ok ? [[i, j] as [number, number]] : []))), n = cells.findIndex(([i, j]) => i === r && j === c);
  return cells[n + d] ?? null;
}
