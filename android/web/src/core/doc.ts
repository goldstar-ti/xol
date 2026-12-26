// Reading WM Keyboard's files and writing the smallest file that carries your changes back.
// Facts about the keyboard's importer (goldstar-ti/wmkeyboard, 0.6.9rc1):
//  - a wmkeyboard-settings file is merged: keys in it are overwritten, everything else is left alone, and WM Keyboard keeps it undoable;
//  - custom layouts live in the one setting `custom_layouts`, so sending that key updates layouts in place, ids and all;
//  - the `themes` section of a wmkeyboard-config file replaces every custom theme, so it is only written when all of them were read;
//  - a lone .wmtheme.json is always added as a new theme and turned on.
import builtinLayouts from '../data/builtin-layouts.json';
import rowsJson from '../data/rows.json';
import builtinThemes from '../data/builtin-themes.json';
import ranges from '../data/preview.ranges.json';
import settingRows from '../data/settings.json';
import type { Doc, Key, Layer, Layout, Obj, Pref, Theme } from './types';

export const BUILTIN = builtinLayouts as unknown as Layout[];
export const THEMES = builtinThemes as unknown as Theme[];
// One line per choice a person can make. k is the key it is stored under and t its type; ks are other keys behind the same choice.
// n clear name, w WM Keyboard's own name when it differs, p the page it is on there, z the link that opens it, d and i its help.
// h the part of the keyboard it belongs to, a other parts it touches, m when it acts, c what it changes, l 2 for the finer ones, g the language it is for.
// u the control (switch, choice, slider, or open it there), v WM Keyboard's default, r [min, max, step, unit], o [value, name], q what it needs: [key, value or 1 for on, 1 is or 0 is not], x WM Keyboard asks you something before it changes this one, so it is changed there.
export type Row = { k: string; t: Pref['type']; u: 'b' | 'c' | 'n' | 'o'; ks?: [string, Pref['type']][]; n: string; w?: string; p: string; z?: string; d?: string; i?: string; h: string; a?: string[]; m: string; c: string; l?: number; g?: string; v?: string | number | boolean; r?: [number, number, number, string]; o?: [string, string][]; q?: [string, string | number, number][]; x?: 1 };
export const ROWS = settingRows as unknown as Row[];
export const ROW = new Map(ROWS.flatMap(r => [r.k, ...(r.ks ?? []).map(x => x[0])].map(k => [k, r] as const)));
export const KEYS = ROW.size;
export type Range = { min: number | null; max: number | null; step: number; unit: string; def: number | null };
export const RANGE = ranges as unknown as Record<string, Range>;
export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export type Read = { doc: Doc; what: string };
const SECRET = /(_key|token|secret|password|passphrase|headers|credentials|locations)$/;

export function parse(text: string): Read {
  let d: Obj;
  try { d = JSON.parse(text); } catch { throw new Error('This file is not readable. Choose a file that WM Keyboard exported.'); }
  const base = (o: Partial<Doc>): Doc => ({ kind: 'config', env: { appVersion: d.appVersion ?? 0, appVersionName: d.appVersionName ?? '' }, settings: {}, themes: [], layouts: [], extra: {}, ...o });
  const settingsDoc = (s: Obj, themes?: Theme[]) => {
    const { custom_layouts, custom_themes, ...rest } = s;
    const settings = Object.fromEntries(Object.entries(rest).filter(([k, v]) => v && typeof v === 'object' && 'type' in (v as Obj) && !SECRET.test(k))) as Record<string, Pref>;
    let own = themes;
    if (!own && typeof custom_themes?.value === 'string') try { const t = JSON.parse(custom_themes.value); if (Array.isArray(t)) own = t; } catch { /* a pointer to the keyboard's own theme file, not the themes */ }
    return base({ settings, layouts: JSON.parse(custom_layouts?.value || '[]'), themes: own ?? [], extra: { themesKnown: !!own, settingsKnown: true } });
  };
  if (d.format === 'wmkeyboard-config' && d.sections) {
    if (!d.sections.settings) throw new Error('This backup has no settings in it. Export again with Settings and Themes ticked.');
    const doc = settingsDoc(d.sections.settings, Array.isArray(d.sections.themes) ? d.sections.themes : undefined);
    return { doc, what: count(doc) };
  }
  if (d.format === 'wmkeyboard-settings' && d.settings) { const doc = settingsDoc(d.settings); return { doc, what: count(doc) }; }
  if (d.format === 'wmkeyboard-layouts') { const doc = base({ layouts: d.layouts }); return { doc, what: count(doc) }; }
  if (d.format === 'wmkeyboard-layout' && d.layout) { const doc = base({ layouts: [d.layout] }); return { doc, what: count(doc) }; }
  if ('boardBackground' in d && 'keyBackground' in d) { const doc = base({ themes: [d as Theme] }); return { doc, what: count(doc) }; }
  throw new Error('This is not a WM Keyboard backup, layout or theme file.');
}
const n = (c: number, one: string) => `${c} ${one}${c === 1 ? '' : 's'}`;
const count = (d: Doc) => [n(d.layouts.length, 'layout'), n(d.themes.length, 'theme'), ...(d.extra.settingsKnown ? [`${Object.keys(d.settings).length} settings`] : [])].join(', ');

export const starter = (): Doc => ({ kind: 'config', env: { appVersion: 0, appVersionName: '' }, settings: {}, themes: [], layouts: [], extra: { starter: true } });

// Lone files opened on top of what is loaded are added to it; a backup replaces it.
export function merge(old: Doc, neu: Doc): Doc {
  if (neu.extra.settingsKnown) return neu;
  const by = <T extends { id: string }>(a: T[], b: T[]) => [...a.filter(x => !b.some(y => y.id === x.id)), ...b];
  return { ...old, layouts: by(old.layouts, neu.layouts), themes: by(old.themes, neu.themes) };
}

// ---- layouts: the open file's own, then the shipped ones it does not override
export const allLayouts = (d: Doc): Layout[] => [...d.layouts, ...BUILTIN.filter(b => !d.layouts.some(l => l.id === b.id))];
export const allThemes = (d: Doc): Theme[] => [...d.themes, ...THEMES.filter(b => !d.themes.some(t => t.id === b.id))];
const QWERTY = BUILTIN[0];
export const activeLayout = (d: Doc) => { const all = allLayouts(d), id = d.settings.active_layout_id?.value ?? d.layouts[0]?.id ?? QWERTY.id; return (all.find(l => l.id === id) ?? all[0]).id; };
export const activeTheme = (d: Doc) => { const all = allThemes(d), id = d.settings.keyboard_theme_id?.value; return (all.find(t => t.id === id) ?? d.themes[0] ?? THEMES.find(t => t.id === 'builtin_snow') ?? all[0]).id; };

export const LAYERS: [string, string][] = [['letters', 'Letters'], ['symbols', '?123'], ['symbols2', '=\\<']];
export const layerNames = (l: Layout): [string, string][] => [...LAYERS, ...Object.keys(l.layers).filter(k => !LAYERS.some(x => x[0] === k) && !['number', 'phone', 'date', 'time', 'datetime'].includes(k)).map(k => [k, k.replace(/^custom[_:]?/, '').replace(/_/g, ' ') || k] as [string, string])];
export const layerOf = (l: Layout, name: string): Layer => l.layers[name] ?? QWERTY.layers[name] ?? { rows: [], numberRow: null };

const [TOP, TOP2, FILL] = rowsJson.rows as unknown as Key[][];
const isDigits = (r?: Key[]) => !!r && r.length === 10 && r.every((k, i) => k.label === '1234567890'[i]);
export const on = (d: Doc, k: string, def: boolean) => (typeof d.settings[k]?.value === 'boolean' ? d.settings[k].value as boolean : def);
export const num = (d: Doc, k: string) => (typeof d.settings[k]?.value === 'number' ? d.settings[k].value as number : RANGE[k]?.def ?? 0);

// The grid as the keyboard draws it. With the number row on, the digits row of ?123 moves up into it and a second row of symbols takes its place.
export type View = { layer: Layer; fill: boolean };
export function view(d: Doc, l: Layout, name: string): View {
  const src = clone(layerOf(l, name)), show = on(d, 'number_row', true) && (name === 'letters' || on(d, 'number_row_in_symbols', true));
  if (!show) return { layer: { ...src, numberRow: null }, fill: false };
  const fill = name === 'symbols' && isDigits(src.rows[0]);
  const top = src.numberRow?.length ? src.numberRow : clone(name === 'symbols2' ? TOP2 : TOP);
  return { layer: { ...src, numberRow: top, rows: fill ? [src.fillRow ?? clone(FILL), ...src.rows.slice(1)] : src.rows }, fill };
}
// Put an edited view back into a layout. `before` is the view the edit started from.
export function store(lo: Layout, name: string, before: View, after: Layer, base: Layer) {
  const next: Layer = { ...clone(base), ...clone(after) };
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  next.numberRow = same(after.numberRow, before.layer.numberRow) ? base.numberRow ?? null : clone(after.numberRow);
  if (before.fill) {
    next.fillRow = same(after.rows[0], before.layer.rows[0]) ? base.fillRow ?? null : clone(after.rows[0]);
    next.rows = [clone(base.rows[0]), ...clone(after.rows.slice(1))];
  }
  // A bottom row changed by hand is frozen, as WM Keyboard's own editor does, or its Bottom row settings would move the keys back.
  if (!same(after.rows[after.rows.length - 1], before.layer.rows[before.layer.rows.length - 1])) next.bottomRowAsLaidOut = true;
  lo.layers[name] = next;
}

// ---- what WM Keyboard would refuse to turn on (its LayoutRepair rules), in words
export function problems(l: Layout): string[] {
  const out: string[] = [], keys = layerOf(l, 'letters').rows.flat(), has = (t: string) => keys.some(k => k.action.type === t);
  for (const [t, w] of [['space', 'space key'], ['enter', 'enter key'], ['delete', 'delete key'], ['shift', 'shift key']]) if (!has(t)) out.push(`Letters has no ${w}`);
  for (const [name, ly] of Object.entries(l.layers)) {
    if (ly.rows.length > 8) out.push(`${name} has more than 8 rows`);
    if (ly.rows.some(r => r.length > 32)) out.push(`${name} has a row with more than 32 keys`);
  }
  return out;
}

// ---- changes
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
export type Change = { kind: 'layout' | 'theme' | 'setting'; name: string; note: string };
const show = (v: unknown, k = '') => ROW.get(k)?.o?.find(o => o[0] === v)?.[1] ?? (v === true ? 'on' : v === false ? 'off' : v === undefined ? 'default' : String(v));
/** Names for the settings a package can change that have no row of their own. */
const OWN: Record<string, string> = { translate_target_lang: 'Translate into', voice_bias_words: 'Your words for dictation' };
export function changes(doc: Doc, base: Doc): Change[] {
  const out: Change[] = [];
  for (const l of doc.layouts) {
    const old = base.layouts.find(x => x.id === l.id) ?? BUILTIN.find(x => x.id === l.id);
    if (!old) { out.push({ kind: 'layout', name: l.name, note: 'New layout' }); continue; }
    if (same(old, l)) continue;
    // Keys that are new or different, wherever they now sit. None means the same keys in other places.
    const ks = (x: Layout) => Object.values(x.layers).flatMap(y => [...(y.numberRow ?? []), ...(y.fillRow ?? []), ...y.rows.flat()].map((k: Key) => JSON.stringify(k)));
    const left = ks(old), was = left.length, now = ks(l); let c = 0;
    for (const k of now) { const i = left.indexOf(k); if (i < 0) c++; else left.splice(i, 1); }
    c = Math.max(c, was - now.length);
    out.push({ kind: 'layout', name: l.name, note: c ? `${n(c, 'key')} changed` : old.name !== l.name ? 'Renamed' : 'Keys moved' });
  }
  for (const l of base.layouts) if (!doc.layouts.some(x => x.id === l.id)) out.push({ kind: 'layout', name: l.name, note: 'Deleted' });
  for (const t of doc.themes) { const old = base.themes.find(x => x.id === t.id); if (!old) out.push({ kind: 'theme', name: t.name, note: 'New theme' }); else if (!same(old, t)) out.push({ kind: 'theme', name: t.name, note: `${n(Object.keys(t).filter(k => !same(t[k], old[k])).length, 'part')} changed` }); }
  for (const t of base.themes) if (!doc.themes.some(x => x.id === t.id)) out.push({ kind: 'theme', name: t.name, note: 'Deleted' });
  for (const k of new Set([...Object.keys(doc.settings), ...Object.keys(base.settings)])) {
    const a = base.settings[k]?.value, b = doc.settings[k]?.value; if (same(a, b)) continue;
    const name = k === 'extensions_enabled' ? '' : k === 'disabled_tools' ? 'Tools' : k === 'active_layout_id' ? 'Layout in use' : k === 'keyboard_theme_id' ? 'Theme in use' : k === 'enabled_layout_ids' ? '' : ROW.get(k)?.n ?? OWN[k] ?? k.replace(/_/g, ' ');
    if (!name || ROW.get(k) && ROW.get(k)!.k !== k && !same(base.settings[ROW.get(k)!.k]?.value, doc.settings[ROW.get(k)!.k]?.value)) continue;   // two keys behind one choice count once
    const pretty = (v: unknown) => k === 'translate_target_lang' && v === 'si' ? 'Sinhala' : k === 'active_layout_id' ? allLayouts(doc).find(l => l.id === v)?.name ?? 'another layout' : k === 'keyboard_theme_id' ? allThemes(doc).find(t => t.id === v)?.name ?? 'your own theme' : show(v, k);
    if (k === 'disabled_tools') { const c = String(b ?? '').split(',').filter(Boolean).length; out.push({ kind: 'setting', name, note: c ? `${c} off` : 'All on' }); continue; }
    if (k.startsWith('toolbar_') && ROW.get(k)?.k === 'toolbar_greedy') { const s = doc.settings; out.push({ kind: 'setting', name, note: `Now ${s.toolbar_scrollable?.value ? 'Scroll' : s.toolbar_greedy?.value === false ? 'Fixed size' : 'Spread out'}` }); continue; }
    out.push({ kind: 'setting', name, note: a === undefined ? `Now ${pretty(b)}` : `${pretty(a)} to ${pretty(b)}` });
  }
  return out;
}

// ---- files to hand to WM Keyboard, in order
export type OutFile = { name: string; text: string; does: string; whole?: boolean };
const stamp = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('') + '-' + [d.getHours(), d.getMinutes()].map(x => String(x).padStart(2, '0')).join('');
// The keyboard refuses a whole layout over one key whose label is missing, so a key that shows nothing is written with an empty one.
const labelled = (_: string, v: any) => (v && typeof v === 'object' && v.label === null && v.action && 'width' in v ? { ...v, label: '' } : v);
export function outgoing(doc: Doc, base: Doc, now = new Date()): OutFile[] {
  const env = { version: 1, appVersion: doc.env.appVersion ?? 0, appVersionName: doc.env.appVersionName ?? '' }, files: OutFile[] = [];
  const settings: Record<string, Pref> = {};
  for (const [k, p] of Object.entries(doc.settings)) if (!same(p.value, base.settings[k]?.value)) settings[k] = p;
  // custom_layouts replaces the whole list, so it is only sent when the whole list was read. Otherwise each changed layout goes as a new one.
  const moved = !same(doc.layouts, base.layouts), layouts = moved && !!doc.extra.settingsKnown;
  const alone = moved && !layouts ? doc.layouts.filter(l => !same(l, base.layouts.find(x => x.id === l.id))) : [];
  if (alone.some(l => l.id === settings.active_layout_id?.value)) delete settings.active_layout_id;   // it gets a new id on the way in
  if (layouts) settings.custom_layouts = { type: 'string', value: JSON.stringify(doc.layouts, labelled) };
  const themes = !same(doc.themes, base.themes), whole = themes && !!doc.extra.themesKnown;
  const loose = themes && !whole ? doc.themes.filter(t => !same(t, base.themes.find(x => x.id === t.id))) : [];
  if (loose.some(t => t.id === settings.keyboard_theme_id?.value)) delete settings.keyboard_theme_id;   // the keyboard gives a lone theme a new id and turns it on itself
  if (whole) files.push({ name: `studio-${stamp(now)}.wmconfig.json`, text: JSON.stringify({ format: 'wmkeyboard-config', ...env, sections: { ...(Object.keys(settings).length ? { settings } : {}), themes: doc.themes } }), does: 'Updates your layouts, themes and settings in place', whole: true });
  else if (Object.keys(settings).length) files.push({ name: `studio-${stamp(now)}.wmsettings.json`, text: JSON.stringify({ format: 'wmkeyboard-settings', ...env, settings }), does: layouts ? 'Updates your layouts and settings in place' : 'Updates these settings and leaves the rest alone', whole: layouts });
  const safe = (s: string, d: string) => s.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || d;
  for (const l of alone) files.push({ name: `${safe(l.name, 'layout')}.wmlayout.json`, text: JSON.stringify({ format: 'wmkeyboard-layout', ...env, layout: l, icons: [] }, labelled), does: `Adds ${l.name} as a new layout, for you to turn on under Languages & layouts` });
  for (const t of loose) files.push({ name: `${safe(t.name, 'theme')}.wmtheme.json`, text: JSON.stringify(t), does: `Adds the theme ${t.name} and turns it on` });
  return files;
}
