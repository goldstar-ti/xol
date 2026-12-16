// The one way to read and write the settings, theme and key fields the cards show. Writes clamp to preview.ranges.json.
// A field is a setting key, `theme.name` or `key.name`; a theme or key write needs the draft in `at`.
import ranges from '../schema/preview.ranges.json';
import catalog from '../schema/settings.catalog.json';
import themeFields from '../schema/theme.fields.json';
import { helpId } from './help';
import { overlay, useShow } from './showme';
import { cur, useStore } from './store';
import type { Doc, Field, Obj, Pref, Theme } from './types';

type Range = { min: number | null; max: number | null; step: number; def: number | null };
export type At = { theme?: Theme; key?: Obj };
export type Read = { value: any; from: 'yours' | 'default' };
type Draft = Pick<Doc, 'settings'>;

const THEME = new Map((themeFields as Field[]).map(f => [f.k, f]));
const TYPE = new Map((catalog as { k: string; t: Pref['type'] }[]).map(e => [e.k, e.t]));
const route = (f: string): ['setting' | 'theme' | 'key', string] => f.startsWith('theme.') ? ['theme', f.slice(6)] : f.startsWith('key.') ? ['key', f] : ['setting', f];
const target = (f: string, at: At): [Obj | undefined, string] => { const [kind, name] = route(f); return [kind === 'theme' ? at.theme : kind === 'key' ? at.key : undefined, kind === 'key' ? name.slice(4) : name]; };

// The control a catalogue type draws as; SettingsBrowser uses the same mapping for its rows.
export const CONTROL: Record<Pref['type'], Field['t']> = { boolean: 'bool', int: 'int', long: 'int', float: 'float', string: 'text', stringSet: 'json' };
export const range = (f: string) => (ranges as unknown as Record<string, Range>)[route(f)[1]];

export function read(d: Draft, f: string, at: At = {}): Read {
  const [obj, name] = target(f, at), v = route(f)[0] === 'setting' ? d.settings[name]?.value : obj?.[name];
  return v == null ? { value: range(f)?.def ?? undefined, from: 'default' } : { value: v, from: 'yours' };
}

// Fields where 0 means off or automatic and the phone takes nothing between 0 and A (docs/SCHEMA.md, "otherwise"): below A/2 snaps to 0, from there to A.
const GAP: Record<string, number> = { emoji_grid_columns: 5, emoji_grid_row_height: 36, launcher_grid_columns: 3, toolbar_second_row_height: 24, voice_silence_stop_ms: 500 };

export function clamp(f: string, v: unknown) {
  const r = range(f);
  if (typeof v !== 'number' || !r) return v;
  const n = Number.isInteger(r.step) ? Math.round(v) : v, c = Math.min(r.max ?? n, Math.max(r.min ?? n, n)), a = GAP[route(f)[1]];
  return a && c > 0 && c < a ? (c < a / 2 ? 0 : a) : c;
}

const kindOf = (v: unknown): Pref['type'] => typeof v === 'boolean' ? 'boolean' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : Array.isArray(v) ? 'stringSet' : 'string';

const FITS: Record<Pref['type'], (v: unknown) => boolean> = {
  boolean: v => typeof v === 'boolean', string: v => typeof v === 'string', stringSet: v => Array.isArray(v) && v.every(x => typeof x === 'string'),
  int: v => typeof v === 'number' && Number.isFinite(v), long: v => typeof v === 'number' && Number.isFinite(v), float: v => typeof v === 'number' && Number.isFinite(v),
};
const WANT: Record<Pref['type'], string> = { boolean: 'true or false', string: 'text', stringSet: 'a JSON list of text, for example ["a", "b"]', int: 'a whole number', long: 'a whole number', float: 'a number' };
// Why a setting would not take `v`, in the words for its field's validity message, or null when it fits its catalogue type.
export const invalid = (f: string, v: unknown): string | null => { const t = TYPE.get(f); return v == null || !t || route(f)[0] !== 'setting' || FITS[t](v) ? null : `Enter ${WANT[t]}.`; };

export function write(d: Draft, f: string, v: unknown, at: At = {}) {
  if (v == null) return reset(d, [f], at);
  if (invalid(f, v)) return;
  const value = clamp(f, v), [obj, name] = target(f, at);
  if (route(f)[0] !== 'setting') { if (obj) obj[name] = value; return; }
  const p = d.settings[f];
  if (p) p.value = value; else d.settings[f] = { type: TYPE.get(f) ?? kindOf(value), value };
}

export function reset(d: Draft, fields: string[], at: At = {}) {
  for (const f of fields) {
    const [obj, name] = target(f, at), kind = route(f)[0];
    if (f === 'theme.decals' && at.theme) for (const x of at.theme.decals ?? []) delete at.theme.assets[`decal:${x.id}`];
    if (kind === 'setting') delete d.settings[f]; else if (obj) { if (kind === 'theme') obj[name] = null; else delete obj[name]; }
  }
}

// Value to px and px to value over a range, the value snapped to its step. With no known range the widget's own axis stands in.
export function scale(r: Partial<Range> | undefined, px: number, axis = { min: 0, max: 1000, step: 10 }): [(v: number) => number, (x: number) => number] {
  const min = r?.min ?? axis.min, max = r?.max ?? axis.max, step = r?.step || axis.step, snap = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  return [v => (v - min) / (max - min) * px, x => Number(snap(min + x / px * (max - min)).toFixed(6))];
}

// A preview field as a Field (a theme field is the theme editor's own row; a setting is typed from the catalogue when it lists it), so a card can render it with `<Field row>`.
export const fieldOf = (f: string): Field => (route(f)[0] === 'theme' && THEME.get(route(f)[1])) || ({ k: route(f)[1].replace(/^key\./, ''), t: TYPE.has(f) ? CONTROL[TYPE.get(f)!] : Number.isInteger(range(f)?.step ?? 1) ? 'int' : 'float', g: '', nullable: true });
// Whether f is a catalogue setting, a theme field the theme editor lists, or a theme or key field with a range.
export const known = (f: string) => TYPE.has(f) || (route(f)[0] === 'theme' && THEME.has(route(f)[1])) || !!range(f);

// A write to the field Show me holds ends Show me first, so the edit applies to the real value and not the shown one.
export const endShowFor = (fs: string[]) => { const u = useShow.getState(); if (u.shown && fs.includes(u.shown.f)) u.stop(); };

// What a card needs from the open document: reads, writes and Field props for its fields.
export function usePreview() {
  const s = useStore(), { theme: own, ti } = cur(s), shown = useShow(x => x.shown), { settings, theme } = overlay(s.doc?.settings ?? {}, own, shown);
  const get = (f: string) => read({ settings }, f, { theme }), put = (f: string, v: unknown) => { endShowFor([f]); s.edit(d => write(d, f, v, { theme: d.themes[ti] })); };
  return {
    theme, settings, get, put, clear: (fs: string[]) => { endShowFor(fs); s.edit(d => reset(d, fs, { theme: d.themes[ti] })); },
    props: (f: string) => { const r = get(f); return { f: fieldOf(f), value: r.from === 'yours' ? r.value : undefined, onChange: (v: unknown) => put(f, v), help: helpId(f) }; },
  };
}
