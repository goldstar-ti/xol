// Finding a setting by touching the part of the keyboard it belongs to, or by a word. The screens are in settings.tsx (the list) and touch.tsx (the keyboard).
import { create } from 'zustand';
import { bridge } from './bridge';
import { allLayouts, ROW, ROWS, type Row } from './core/doc';
import type { Doc, Key, Pref } from './core/types';
import { save, st, themeNow } from './state';
import data from './data/parts.json';

export type Scene = 'keys' | 'panels' | 'tools' | 'back';
export type Part = { id: string; s: Scene; n: string };
export const PARTS: Part[] = data.parts.map(([id, s, n]) => ({ id, s: s as Scene, n }));
export const P = Object.fromEntries(PARTS.map(p => [p.id, p])) as Record<string, Part>;
export const GLYPH = data.icons as Record<string, string>;
export const MO: [string, string, string, string][] = [['s', 'At rest', '_rest', 'How it looks before you touch it'], ['t', 'Tap', '_tap', 'When you tap or open it'], ['h', 'Hold', '_hold', 'When you press and hold'], ['w', 'Swipe', '_swipe', 'When you swipe or slide'], ['a', 'By itself', '_auto', 'What it does without being asked'], ['l', 'After', '_after', 'What it does, keeps or undoes later'], ['u', 'Set up', '_setup', 'What you choose once']];
export const KI: [string, string, string][] = [['k', 'Looks', '_looks'], ['f', 'Feel', '_feel'], ['d', 'Does', '_does'], ['p', 'Keeps or sends', '_keep']];
// Parts that share one place on the keyboard.
export const NEAR = [['letters', 'bubble', 'popup', 'glide', 'flick', 'octo'], ['strip', 'chips'], ['bar', 'toolbox', 'box'], ['globe', 'lang'], ['text', 'snip', 'grammar'], ['nums', 'sym', 'rows']];

type Find = { scene: Scene; part: string; mo: string; kind: string; open: string; peek: Record<string, boolean>; q: string | null; chg: boolean; sizing: boolean; fs: number; jump: number; set(p: Partial<Find>): void };
export const useFind = create<Find>(set => ({ scene: 'keys', part: 'strip', mo: '', kind: '', open: '', peek: {}, q: null, chg: false, sizing: false, fs: 16, jump: 0, set }));
export const fi = () => useFind.getState();

const all: Record<string, Row[]> = {};
for (const r of ROWS) for (const p of new Set([r.h, ...(r.a ?? [])])) (all[p] ??= []).push(r);
export const ofPart = (p: string) => all[p] ?? [];
export const parents = new Set(ROWS.flatMap(r => (r.q ?? []).map(q => q[0])));

// ---- values: yours, or WM Keyboard's own choice when yours is not set
// The bubble's height is kept twice, once for each place the bubble can sit.
const keyOf = (d: Doc, r: Row): string => (r.k === 'key_popup_floating_height' && val(d, 'key_popup_on_key') === true ? 'key_popup_height' : r.k);
export const val = (d: Doc, k: string): unknown => d.settings[k]?.value ?? ROW.get(k)?.v;
export const valOf = (d: Doc, r: Row): unknown => { const k = keyOf(d, r); return d.settings[k]?.value ?? (k === r.k ? r.v : undefined); };
const keys = (r: Row) => [r.k, ...(r.ks ?? []).map(x => x[0])];
export const isMod = (d: Doc, b: Doc, r: Row) => keys(r).some(k => d.settings[k] !== b.settings[k] && d.settings[k]?.value !== b.settings[k]?.value);
export const changed = (d: Doc, b: Doc) => (d.settings === b.settings ? [] : ROWS.filter(r => isMod(d, b, r)));
export function setRow(r: Row, value: unknown) {
  const b = st().base!;
  st().edit(d => {
    const k = keyOf(d as Doc, r);
    // Once your settings have been read, one that was not in them is already WM Keyboard's own choice, so there is nothing to send.
    if (k === r.k && value === r.v && d.extra.settingsKnown && !b.settings[k]) { delete d.settings[k]; return; }
    d.settings[k] = { type: k === r.k ? r.t : r.ks!.find(x => x[0] === k)![1], value } as Pref;
    if (k === 'voice_ui_mode' && d.settings.voice_bar_inline?.value) d.settings.voice_bar_inline.value = false;   // as WM Keyboard's own screen does
  });
}
export function resetRow(r: Row) { const b = st().base!; st().edit(d => { for (const k of keys(r)) if (b.settings[k]) d.settings[k] = { ...b.settings[k] }; else delete d.settings[k]; }); }
// The first thing a setting waits for, or nothing when it can act now.
export const unmet = (d: Doc, r: Row) => (r.q ?? []).find(([k, v, yes]) => { const x = val(d, k); return x !== undefined && (v === 1 ? !!x : x === v) !== !!yes; });
// Theme fields that win over a setting when the theme in use sets them.
const THEMED: Record<string, string> = { key_height: 'keyHeightDp', number_row_height: 'numberRowHeightDp', key_gap_scale: 'keyGapScale', toolbar_height: 'toolbarHeightDp', key_corner_radius: 'keyCornerRadiusDp', side_pad_scale: 'sidePadScale' };
export const themed = (d: Doc, r: Row) => !!THEMED[r.k] && typeof themeNow(d, st().themeId)[THEMED[r.k]] === 'number';

// ---- languages in use, so settings for the others stay folded
const INDIC = 'as awa bho brx doi gom gu hi ka kn kok ks mai ml mni mr ne or pa sa sat sd si ta te ur km lo th my bo dz'.split(' ');
const LANG: Record<string, (l: string) => boolean> = {
  Bengali: l => l === 'bn' || l === 'as', Burmese: l => l === 'my', Chinese: l => /^(zh|yue|cmn|nan|hak|wuu)$/.test(l), Japanese: l => l === 'ja', Korean: l => l === 'ko', French: l => l === 'fr', Vietnamese: l => l === 'vi',
  'Chinese, Japanese or Korean': l => /^(zh|yue|cmn|nan|hak|wuu|ja|ko)$/.test(l), 'Right-to-left': l => /^(ar|arz|ary|fa|he|iw|ur|ug|ps|sd|yi|ckb|dv|ks)$/.test(l), 'Indic and other joined scripts': l => l === 'bn' || INDIC.includes(l),
};
export function languages(d: Doc): string[] {
  const ids = d.settings.enabled_layout_ids?.value, list = typeof ids === 'string' ? ids.split(',').filter(Boolean) : [], lo = allLayouts(d);
  const known = lo.filter(l => list.includes(l.id) || l.id === d.settings.active_layout_id?.value || d.layouts.includes(l)).map(l => l.langId);
  // A shipped layout the Studio has no copy of still names its language in its id.
  const named = list.filter(i => !lo.some(l => l.id === i) && !i.startsWith('custom')).flatMap(i => i.split(/[^a-z]+/i).slice(0, 3));
  return [...new Set([...known, ...named].map(x => String(x ?? '').toLowerCase().split(/[-_]/)[0]).filter(Boolean))];
}
export const otherLang = (langs: string[], r: Row) => !!r.g && !langs.some(LANG[r.g] ?? (() => true));

// ---- finding by word
const SAME: Record<string, string> = { backspace: 'delete', vibrate: 'buzz', vibration: 'buzz', haptic: 'buzz', haptics: 'buzz', prediction: 'suggest', predictions: 'suggest', colour: 'color', font: 'letter', bigger: 'size', spelling: 'autocorrect', mic: 'voice', private: 'privacy', click: 'sound' };
const hays = new Map<Row, string>();
const hay = (r: Row) => { let h = hays.get(r); if (h === undefined) hays.set(r, h = `${r.n} ${r.w ?? ''} ${r.d ?? ''} ${r.p} ${P[r.h].n}`.toLowerCase()); return h; };
export const ALLOF: [string, string, (r: Row) => boolean][] = [
  ...([['s', 'at rest'], ['t', 'on a tap'], ['h', 'on a hold'], ['w', 'on a swipe'], ['a', 'by itself'], ['l', 'afterwards'], ['u', 'to set up once']] as const).map(([m, t]) => [`everything ${t}`, MO.find(x => x[0] === m)![2], (r: Row) => r.m === m] as [string, string, (r: Row) => boolean]),
  ...([['k', 'about looks'], ['f', 'you hear or feel'], ['p', 'it keeps or sends']] as const).map(([c, t]) => [`everything ${t}`, KI.find(x => x[0] === c)![2], (r: Row) => r.c === c] as [string, string, (r: Row) => boolean]),
];
let lastQ = '', lastHits: Row[] = [];
export function hits(q: string | null): Row[] {
  const s = (q ?? '').trim().toLowerCase(); if (!s) return []; if (s === lastQ) return lastHits;
  const set = ALLOF.find(x => x[0] === s), w = s.split(/\s+/); lastQ = s;
  return lastHits = set ? ROWS.filter(set[2]) : ROWS.filter(r => { const h = hay(r); return w.every(x => h.includes(x) || !!SAME[x] && h.includes(SAME[x])); });
}

// ---- moving about
export function go(part: string, mo = '', stay = false): string {
  const f = fi(), scene = stay || P[part].s === f.scene ? f.scene : P[part].s, none = !!mo && !ofPart(part).some(r => r.m === mo);
  f.set({ part, mo: none ? '' : mo, kind: '', open: '', peek: {}, q: null, chg: false, sizing: false, scene, jump: f.jump + 1 });
  bridge.buzz(); save();
  return none ? `${P[part].n} has nothing to set for a ${MO.find(m => m[0] === mo)![1].toLowerCase()}, so here is everything.` : '';
}
// Steps back once, for the phone's Back. True when there was somewhere to go.
export function back(): boolean {
  const f = fi();
  if (f.sizing) f.set({ sizing: false }); else if (f.q !== null) f.set({ q: null }); else if (f.chg) f.set({ chg: false }); else if (f.open) f.set({ open: '' }); else if (f.mo || f.kind) f.set({ mo: '', kind: '' }); else if (f.scene !== 'keys') f.set({ scene: 'keys' }); else return false;
  return true;
}

// ---- which part of the keyboard a key is
const BY: Record<string, string> = { space: 'space', delete: 'del', forward_delete: 'del', shift: 'shift', caps_lock: 'shift', shift_off: 'shift', enter: 'enter', newline: 'enter', editor_action: 'enter', symbols: 'sym', symbols_1: 'sym', symbols_2: 'sym', letters: 'sym', layer: 'sym', emoji: 'emojikey', toolbox: 'toolbox', numpad: 'numpad',
  language_switch: 'globe', input_method_picker: 'globe', switch_input_method: 'globe', layout: 'lang', mode: 'modes', up: 'cursor', down: 'cursor', left: 'cursor', right: 'cursor', edit: 'edit' };
const TOOL: Record<string, string> = { ...data.tools, CLIPBOARD: 'clips', CLIPBOARD_SEARCH: 'clips', RECENT_COPIES: 'clips', TYPE_CLIPBOARD: 'clips', SNIPPETS: 'snip', VOICE: 'voice', EMOJI: 'emoji', EMOJI_MIX: 'mixes', LANGUAGE: 'lang', MODES: 'modes', THEMES: 'looks', SOUND_HAPTICS: 'feel', AUTOCORRECT: 'text', SELECTION_ACTIONS: 'select', ONE_HANDED: 'size', SPLIT: 'size', FLOATING: 'size', RESIZE: 'size', SUGGESTION_BAR: 'strip', SETTINGS: 'settings', REDO: 'undo' };
export function partOfKey(k: Key, r: number): string {
  const { type, tool } = k.action;
  if (type === 'tool') return TOOL[tool as string] ?? 'toolbox';
  if (type !== 'text') return BY[type] ?? 'letters';
  return r < 0 || /^\d$/.test(k.label ?? '') ? 'nums' : /^[.,]$/.test(k.label ?? '') ? 'comma' : 'letters';
}
