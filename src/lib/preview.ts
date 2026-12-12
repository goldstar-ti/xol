// The one way to read and write the settings, theme and key fields the cards show. Writes clamp to preview.ranges.json.
// A field is a setting key, `theme.name` or `key.name`; a theme or key write needs the draft in `at`.
import ranges from '../schema/preview.ranges.json';
import catalog from '../schema/settings.catalog.json';
import { cur, useStore } from './store';
import type { Doc, Field, Obj, Pref, Theme } from './types';

type Range = { min: number | null; max: number | null; step: number; def: number | null };
export type At = { theme?: Theme; key?: Obj };
export type Read = { value: any; from: 'yours' | 'default' };
type Draft = Pick<Doc, 'settings'>;

const TYPE = new Map((catalog as { k: string; t: Pref['type'] }[]).map(e => [e.k, e.t]));
const route = (f: string): ['setting' | 'theme' | 'key', string] => f.startsWith('theme.') ? ['theme', f.slice(6)] : f.startsWith('key.') ? ['key', f] : ['setting', f];
const target = (f: string, at: At): [Obj | undefined, string] => { const [kind, name] = route(f); return [kind === 'theme' ? at.theme : kind === 'key' ? at.key : undefined, kind === 'key' ? name.slice(4) : name]; };

export const range = (f: string) => (ranges as unknown as Record<string, Range>)[route(f)[1]];

export function read(d: Draft, f: string, at: At = {}): Read {
  const [obj, name] = target(f, at), v = route(f)[0] === 'setting' ? d.settings[name]?.value : obj?.[name];
  return v == null ? { value: range(f)?.def ?? undefined, from: 'default' } : { value: v, from: 'yours' };
}

export function clamp(f: string, v: unknown) {
  const r = range(f);
  if (typeof v !== 'number' || !r) return v;
  const n = Number.isInteger(r.step) ? Math.round(v) : v;
  return Math.min(r.max ?? n, Math.max(r.min ?? n, n));
}

const kindOf = (v: unknown): Pref['type'] => typeof v === 'boolean' ? 'boolean' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : Array.isArray(v) ? 'stringSet' : 'string';

export function write(d: Draft, f: string, v: unknown, at: At = {}) {
  if (v == null) return reset(d, [f], at);
  const value = clamp(f, v), [obj, name] = target(f, at);
  if (route(f)[0] !== 'setting') { if (obj) obj[name] = value; return; }
  const p = d.settings[f];
  if (p) p.value = value; else d.settings[f] = { type: TYPE.get(f) ?? kindOf(value), value };
}

export function reset(d: Draft, fields: string[], at: At = {}) {
  for (const f of fields) {
    const [obj, name] = target(f, at), kind = route(f)[0];
    if (kind === 'setting') delete d.settings[f]; else if (obj) { if (kind === 'theme') obj[name] = null; else delete obj[name]; }
  }
}

// Value to px and px to value over a range, the value snapped to its step. With no known range the widget's own axis stands in.
export function scale(r: Partial<Range> | undefined, px: number, axis = { min: 0, max: 1000, step: 10 }): [(v: number) => number, (x: number) => number] {
  const min = r?.min ?? axis.min, max = r?.max ?? axis.max, step = r?.step || axis.step, snap = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  return [v => (v - min) / (max - min) * px, x => Number(snap(min + x / px * (max - min)).toFixed(6))];
}

// A numeric preview field as a Field, so a card can render it with `<Field row>`.
export const fieldOf = (f: string): Field => ({ k: route(f)[1].replace(/^key\./, ''), t: Number.isInteger(range(f)?.step ?? 1) ? 'int' : 'float', g: '', nullable: true });

// What a card needs from the open document: reads, writes and Field props for its fields.
export function usePreview() {
  const s = useStore(), { theme, ti } = cur(s), doc = s.doc ?? { settings: {} };
  const get = (f: string) => read(doc, f, { theme }), put = (f: string, v: unknown) => s.edit(d => write(d, f, v, { theme: d.themes[ti] }));
  return {
    theme, settings: doc.settings, get, put, clear: (fs: string[]) => s.edit(d => reset(d, fs, { theme: d.themes[ti] })),
    props: (f: string) => { const r = get(f); return { f: fieldOf(f), value: r.from === 'yours' ? r.value : undefined, onChange: (v: unknown) => put(f, v) }; },
  };
}
