// Row heights are settings. Every write goes through setHeight inside useStore().edit().
import ranges from '../schema/preview.ranges.json';
import { SCALE } from './geom';
import type { Doc, Pref, Theme } from './types';

type Spec = { key: string; name: string; theme?: string; def: number; off?: number; follow?: boolean };
// `off` is the smallest height that counts; a stored value under it is 0, which switches the row off (or, with `follow`, makes it follow the key height).
export const ROWS: Spec[] = [
  { key: 'toolbar_height', name: 'Toolbar', theme: 'toolbarHeightDp', def: 44 },
  { key: 'toolbar_second_row_height', name: 'Toolbar row 2', def: 0, off: 24 },
  { key: 'number_row_height', name: 'Number row', theme: 'numberRowHeightDp', def: 42, off: 24, follow: true },
  { key: 'key_height', name: 'Key rows', theme: 'keyHeightDp', def: 48 },
  { key: 'bottom_row_height', name: 'Bottom row', def: 0, off: 32 },
  { key: 'arrow_row_height', name: 'Arrow row', def: 0, off: 20 },
];
const range = (key: string) => (ranges as unknown as Record<string, { min: number; max: number }>)[key];

export type Band = { key: string; name: string; value: number; dp: number; from: 'yours' | 'default' | 'theme'; off: boolean };

export function bands(s: Record<string, Pref>, t?: Theme): Band[] {
  const stored = (k: string) => (typeof s[k]?.value === 'number' ? (s[k].value as number) : undefined);
  const keyDp = (t?.keyHeightDp as number | undefined) ?? stored('key_height') ?? 48;
  return ROWS.map(r => {
    const th = r.theme ? (t?.[r.theme] as number | null | undefined) : undefined, v = th ?? stored(r.key) ?? r.def, off = v === 0 && !r.follow;
    return { key: r.key, name: r.name, value: v, dp: off ? r.off! : v === 0 ? keyDp : v, from: th != null ? 'theme' : stored(r.key) != null ? 'yours' : 'default', off };
  });
}
// The height of the bands outside the drawn keyboard, which the keyboard's own height leaves out.
export const outside = (bs: Band[]) => bs.filter(b => !b.off && ['toolbar_height', 'toolbar_second_row_height', 'bottom_row_height', 'arrow_row_height'].includes(b.key)).reduce((n, b) => n + b.dp, 0);

// A pointer drag of `dy` px from a height of `from` dp, as dp kept inside the setting's range.
export const dragDp = (key: string, from: number, dy: number, scale = SCALE) => Math.min(range(key).max, Math.max(0, from + dy / scale));

export function clampDp(key: string, dp: number): number {
  const { min, max } = range(key), off = ROWS.find(r => r.key === key)?.off, v = Math.round(dp);
  return off && v < off ? 0 : Math.min(max, Math.max(min, v));
}

export function setHeight(d: Pick<Doc, 'settings'>, key: string, dp: number) {
  const value = clampDp(key, dp), p = d.settings[key];
  if (p) p.value = value; else d.settings[key] = { type: 'int', value };
}
