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
// The empty places. They hold no settings of their own, so each borrows the ones that change it.
const EMPTY: [string, string, string, string][] = [
  ['gap', 'Space between keys', '<path d="M3 5h6v14H3ZM15 5h6v14h-6ZM12 9v6"/>', 'key_gap_scale key_gap_column_scale key_gap_row_scale key_height smart_hit_detection autopilot_strength autopilot_show_effect autopilot_outline key_debounce_ms key_corner_radius key_outlines split_keyboard split_gap_percent split_gap_see_through split_left_width split_right_width split_only_large_screens'],
  ['ends', 'Row', '<path d="M8 8h8v8H8ZM5 8v8M2 8v8M19 8v8M22 8v8"/>', 'keyboard_width_percent side_pad_left_scale side_pad_right_scale extend_edge_keys keyboard_alignment one_handed_mode one_handed_layout one_handed_portrait_only key_height number_row_height bottom_row_height arrow_row_height symbol_row_height key_gap_row_scale full_width_bars number_row'],
  ['under', 'Space under the keys', '<path d="M4 4h16v9H4ZM4 17h16M4 21h16"/>', 'bottom_padding bottom_row_height extend_edge_keys hide_system_keyboard_bar board_corner_bottom arrow_row arrow_row_height arrow_row_on_top arrow_row_order floating_dock_press full_height_ime_window persistent_keyboard back_hides_keyboard_first floating_keyboard'],
  ['room', 'Space round the toolbar', '<path d="M3 9h5v6H3ZM16 9h5v6h-5ZM11 12h2"/>', 'toolbar_greedy toolbar_tools_at_end toolbar_strip_tool_gap toolbar_height toolbar_padding_top toolbar_padding_bottom toolbar_second_row toolbar_second_row_height toolbar_placement toolbar_enabled toolbar_tools toolbar_show_strip toolbar_strip_only_with_words full_width_bars suggestion_chip_padding suggestion_slot_count suggestion_fixed_slots emoji_bar_mode symbol_row_enabled recent_word_bar dictionary_bar_enabled board_corner_top toolbar_swipe_down_hide toolbar_drag_rearrange'],
];
export const EMPTIES = EMPTY.map(e => e[0]);
export const P = Object.fromEntries([...PARTS, ...EMPTY.map(([id, n]): Part => ({ id, s: 'keys', n }))].map(p => [p.id, p])) as Record<string, Part>;
export const GLYPH = { ...data.icons, ...Object.fromEntries(EMPTY.map(e => [e[0], e[2]])) } as Record<string, string>;
export const MO: [string, string, string, string][] = [['s', 'At rest', '_rest', 'How it looks before you touch it'], ['t', 'Tap', '_tap', 'When you tap or open it'], ['h', 'Hold', '_hold', 'When you press and hold'], ['w', 'Swipe', '_swipe', 'When you swipe or slide'], ['a', 'By itself', '_auto', 'What it does without being asked'], ['l', 'After', '_after', 'What it does, keeps or undoes later'], ['u', 'Set up', '_setup', 'What you choose once']];
export const KI: [string, string, string][] = [['k', 'Looks', '_looks'], ['f', 'Feel', '_feel'], ['d', 'Does', '_does'], ['p', 'Keeps or sends', '_keep']];
// Parts that share one place on the keyboard.
export const NEAR = [['gap', 'ends', 'under', 'size'], ['room', 'bar', 'strip'], ['letters', 'bubble', 'popup', 'glide', 'flick', 'octo'], ['strip', 'chips'], ['bar', 'toolbox', 'box'], ['globe', 'lang'], ['text', 'snip', 'grammar'], ['nums', 'sym', 'rows']];

// The very place on the drawn keyboard: a key, a row and which of its ends, or the keys beside a gap and where a new one would go.
export type Spot = { a?: string; row?: number; end?: 'left' | 'right'; by?: string[]; to?: [number, number] };
// view: every option of a part, or only how it looks. mo: the group to start at. focus: the setting being changed, which the drawn keyboard shows.
export type View = 'main' | 'look';
type Find = { scene: Scene; part: string; spot: Spot; mo: string; view: View; open: string; focus: string; last: string; pins: string[]; peek: Record<string, boolean>; q: string | null; chg: boolean; reveal: string; jump: number; set(p: Partial<Find>): void };
export const useFind = create<Find>(set => ({ scene: 'keys', part: 'strip', spot: {}, mo: '', view: 'main', open: '', focus: '', last: '', pins: [], peek: {}, q: null, chg: false, reveal: '', jump: 0, set }));
export const fi = () => useFind.getState();

const all: Record<string, Row[]> = {};
for (const r of ROWS) for (const p of new Set([r.h, ...(r.a ?? [])])) (all[p] ??= []).push(r);
for (const [id, , , ks] of EMPTY) all[id] = ks.split(' ').map(k => ROW.get(k)!).filter(Boolean);
export const ofPart = (p: string) => all[p] ?? [];
const parents = new Set(ROWS.flatMap(r => (r.q ?? []).map(q => q[0])));

// ---- values: yours, or WM Keyboard's own choice when yours is not set
// The bubble's height is kept twice, once for each place the bubble can sit.
const keyOf = (d: Doc, r: Row): string => (r.k === 'key_popup_floating_height' && val(d, 'key_popup_on_key') === true ? 'key_popup_height' : r.k);
export const val = (d: Doc, k: string): unknown => { const r = ROW.get(k); return d.settings[k]?.value ?? (r?.k === k && !MIX[k] ? r.v : undefined); };
// One choice that WM Keyboard keeps as two switches.
type Mix = { read(d: Doc): string; write: Record<string, Record<string, boolean>>; own: Record<string, boolean> };
export const MIX: Record<string, Mix> = { toolbar_greedy: { read: d => (d.settings.toolbar_scrollable?.value === true ? 'SCROLL' : d.settings.toolbar_greedy?.value === false ? 'FIXED' : 'SPREAD'), own: { toolbar_greedy: true, toolbar_scrollable: false },
  write: { SPREAD: { toolbar_greedy: true, toolbar_scrollable: false }, FIXED: { toolbar_greedy: false, toolbar_scrollable: false }, SCROLL: { toolbar_greedy: true, toolbar_scrollable: true } } } };
export const valOf = (d: Doc, r: Row): unknown => { if (MIX[r.k]) return MIX[r.k].read(d); const k = keyOf(d, r); return d.settings[k]?.value ?? (k === r.k ? r.v : undefined); };
const keys = (r: Row) => [r.k, ...(r.ks ?? []).map(x => x[0])];
export const isMod = (d: Doc, b: Doc, r: Row) => keys(r).some(k => d.settings[k] !== b.settings[k] && d.settings[k]?.value !== b.settings[k]?.value);
export const changed = (d: Doc, b: Doc) => (d.settings === b.settings ? [] : ROWS.filter(r => isMod(d, b, r)));
/** `quiet` leaves the drawn keyboard as it is, for a change made on it by hand. */
export function setRow(r: Row, value: unknown, quiet = false) {
  const b = st().base!; fi().set(quiet ? { last: r.k } : { focus: r.k, last: r.k });
  st().edit(d => {
    const mix = MIX[r.k]; if (mix) { for (const [k, v] of Object.entries(mix.write[value as string])) if (d.extra.settingsKnown && !b.settings[k] && v === mix.own[k]) delete d.settings[k]; else d.settings[k] = { type: 'boolean', value: v }; return; }
    const k = keyOf(d as Doc, r);
    // Once your settings have been read, one that was not in them is already WM Keyboard's own choice, so there is nothing to send.
    if (k === r.k && value === r.v && d.extra.settingsKnown && !b.settings[k]) { delete d.settings[k]; return; }
    d.settings[k] = { type: k === r.k ? r.t : r.ks!.find(x => x[0] === k)![1], value } as Pref;
    if (k === 'voice_ui_mode' && d.settings.voice_bar_inline?.value) d.settings.voice_bar_inline.value = false;   // as WM Keyboard's own screen does
  });
}
export function resetRow(r: Row) { fi().set({ focus: r.k }); const b = st().base!; st().edit(d => { for (const k of keys(r)) if (b.settings[k]) d.settings[k] = { ...b.settings[k] }; else delete d.settings[k]; }); }
// The first thing a setting waits for, or nothing when it can act now.
export const unmet = (d: Doc, r: Row) => (r.q ?? []).find(([k, v, yes]) => { const x = val(d, k); return x !== undefined && (v === 1 ? !!x : x === v) !== !!yes; });
// Theme fields that win over a setting when the theme in use sets them.
export const THEMED: Record<string, string> = { toolbar_tool_width: 'toolWidthDp', tool_circle_radius: 'toolCircleRadiusDp', key_popup_radius: 'popupCornerRadiusDp', gesture_trail_width_dp: 'gestureTrailWidthDp', gesture_trail_opacity: 'gestureTrailOpacity', key_height: 'keyHeightDp', number_row_height: 'numberRowHeightDp', key_gap_scale: 'keyGapScale', toolbar_height: 'toolbarHeightDp', key_corner_radius: 'keyCornerRadiusDp', side_pad_scale: 'sidePadScale' };
export const themed = (d: Doc, r: Row) => !!THEMED[r.k] && !(r.k === 'toolbar_tool_width' && val(d, 'toolbar_size_over_theme') === true) && typeof themeNow(d, st().themeId)[THEMED[r.k]] === 'number';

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

// ---- the few settings a part opens on
const MAINS: Record<string, string> = {
  bar: 'toolbar_enabled toolbar_placement emoji_toolbar toolbar_second_row', strip: 'suggestions suggestion_slot_count next_word_suggestions emoji_prediction', chips: 'smart_suggestions clipboard_suggest_recent otp_chip_enabled smart_calc', nums: 'number_row number_row_height number_row_hints number_row_in_symbols', letters: 'font_scale key_label_case long_press_hints smart_hit_detection',
  popup: 'long_press_delay alternates_font_scale top_row_holds show_all_popup_keys', bubble: 'key_popup key_popup_on_key key_popup_floating_height popup_font_scale', glide: 'letter_swipe_action gesture_auto_space gesture_word_preview gesture_trail_width_dp', flick: 'capital_flick hint_flick gesture_one_finger_swipes flick_distance_dp', octo: 'octopus_enabled octopus_tap_commits octopus_flick_commits octopus_suppress_hints',
  shift: 'shift_caps_lock_ms recapitalize_selection_with_shift gesture_shift_capitals modifier_drag', del: 'backspace_swipe_delete backspace_swipe_unit delete_hold_deletes_words revert_autocorrect_on_backspace', sym: 'symbols_page symbols_longpress_numpad symbols_return_on_space back_leaves_symbols', comma: 'autocorrect_on_punctuation smart_punctuation swap_comma_globe remember_punctuation_pick',
  space: 'double_space_period spacebar_display space_cursor_step_dp space_hold_delay_ms', globe: 'show_globe_key globe_recent_order per_app_language_enabled os_language_switcher', enter: 'enter_hold_newline shift_enter_newline continue_lists enter_longpress_emoji', rows: 'arrow_row emoji_bar_mode symbol_row_enabled recent_word_bar', size: 'key_height key_gap_scale bottom_padding split_keyboard', looks: 'auto_theme_enabled color_vision_filter high_contrast_keys board_corner_top',
  feel: 'haptic haptic_strength key_sound key_sound_volume', text: 'autocorrect auto_capitalize auto_space_after_punctuation auto_space_after_suggestion', emoji: 'emoji_grid_emoji_size emoji_grid_cell_size emoji_full_bleed emoji_continuous_scroll', clips: 'clipboard_grid_columns clipboard_card_buttons clipboard_show_numbers clipboard_pinned_tabs', toolbox: 'toolbox_layout toolbox_columns toolbox_cell_spacing toolbox_label_size',
};
// The order to tune a part's looks in: what changes the most, and what belongs together, first.
const TUNE: Record<string, string> = { bar: 'toolbar_greedy toolbar_tool_width toolbar_icon_size toolbar_height toolbar_strip_tool_gap toolbar_padding_top toolbar_padding_bottom toolbar_tool_height tool_circle_radius toolbar_labels toolbar_label_size toolbar_pinned_colors', strip: 'suggestion_text_scale suggestion_chip_padding suggestion_slot_count suggestion_tinted_slots suggestion_primary_center suggestion_long_words', letters: 'font_scale hint_font_scale hint_corner key_corner_radius bold_key_labels key_outlines', size: 'key_height key_gap_scale key_gap_row_scale key_gap_column_scale bottom_padding keyboard_width_percent', popup: 'alternates_font_scale alternates_padding alternates_tiles alternates_centred', bubble: 'key_popup_floating_height popup_font_scale key_popup_preview_width_scale key_popup_radius key_popup_on_key key_popup_offset_y' };
const sorted = (part: string, rows: Row[], first = '') => { const f = first.split(' '), at = (r: Row) => { const i = f.indexOf(r.k); return i < 0 ? 99 : i; }; return [...rows].sort((a, b) => at(a) - at(b) || +(b.h === part) - +(a.h === part) || +(b.u !== 'o') - +(a.u !== 'o') || +parents.has(b.k) - +parents.has(a.k) || (a.l ?? 0) - (b.l ?? 0)); };
export function few(d: Doc, part: string, mo = '', n = 4): Row[] {
  const langs = languages(d), rows = ofPart(part).filter(r => (!mo || r.m === mo) && !otherLang(langs, r)), can = rows.filter(r => !unmet(d, r)), list = sorted(part, can.length ? can : rows, mo ? '' : MAINS[part]).slice(0, n);
  return list;
}

// ---- every option of a part, in groups that follow what you want to change
export const GROUPS: [string, string, string, string][] = [['main', 'Main', '_pin', 'The ones most people change'], ['size', 'Size', '_size', 'Size and spacing'], ['look', 'Looks', '_looks', 'How it looks'], ['tap', 'Tap', '_tap', 'What a tap does'], ['hold', 'Hold', '_hold', 'What a hold does'], ['swipe', 'Swipe', '_swipe', 'What a swipe or slide does'],
  ['works', 'Works', '_does', 'How it works'], ['auto', 'Auto', '_auto', 'What it does without being asked'], ['after', 'After', '_after', 'What it does, or undoes, later'], ['ai', 'AI', 'ai', 'With help from AI'], ['feel', 'Feel', '_feel', 'Sound and buzz'], ['keep', 'Keeps', '_keep', 'What it keeps or sends'], ['setup', 'Set up', '_setup', 'What you choose once']];
const SIZED = /height|width|gap|padding|_pad_|scale|size|offset|spacing|columns|percent|radius|_dp$|_sp$/, MO_GROUP: Record<string, string> = { t: 'tap', h: 'hold', w: 'swipe', a: 'auto', l: 'after', s: 'works' };
const groupOf = (r: Row) => (/^ai_|_ai_/.test(r.k) ? 'ai' : r.c === 'f' ? 'feel' : r.c === 'p' ? 'keep' : r.m === 'u' ? 'setup' : r.c === 'k' ? (SIZED.test(r.k) ? 'size' : 'look') : MO_GROUP[r.m]);
export type Grouped = { id: string; t: string; icon: string; about: string; rows: Row[] };
export function grouped(part: string): Grouped[] {
  const rows = ofPart(part), first = (MAINS[part] ?? '').split(' '), small = rows.length < 27, by: Record<string, Row[]> = {}, sole = new Set(rows.map(groupOf)).size === 1;
  // A small part doesn't need its size kept from its looks, or what it does now from what it does later.
  for (const r of rows) { const g = first.includes(r.k) && rows.length > 8 ? 'main' : sole ? (r.c === 'f' ? MO_GROUP[r.m] ?? 'setup' : groupOf(r)) : groupOf(r); (by[small && g === 'size' && !EMPTIES.includes(part) ? 'look' : small && (g === 'works' || g === 'after') ? 'auto' : g] ??= []).push(r); }
  by.main?.sort((a, b) => first.indexOf(a.k) - first.indexOf(b.k));
  const tune = `${MAINS[part] ?? ''} ${TUNE[part] ?? ''}`;
  return GROUPS.filter(([id]) => by[id]).map(([id, t, icon, about]) => ({ id, t, icon, about: small && id === 'look' && !by.size ? 'How it looks, and its size' : small && id === 'auto' ? 'What it does without being asked, and after' : about, rows: id === 'main' ? by.main : sorted(part, by[id], tune) }));
}
/** The group a hold or a swipe leads to. */
export const groupFor = (part: string, mo: string) => { const id = MO_GROUP[mo]; return grouped(part).find(g => g.id === id) ?? grouped(part).find(g => g.rows.some(r => r.m === mo)); };
export const looksOf = (part: string) => sorted(part, ofPart(part).filter(r => r.c === 'k'), TUNE[part]);
export const togglePin = (k: string) => { const p = fi().pins; fi().set({ pins: p.includes(k) ? p.filter(x => x !== k) : [...p, k].slice(-6) }); save(); };

// ---- moving about
export function go(part: string, mo = '', stay = false, spot: Spot = {}): string {
  const f = fi(), scene = stay || P[part].s === f.scene ? f.scene : P[part].s, none = !!mo && !ofPart(part).some(r => r.m === mo);
  st().set(spot.a ? { layer: 'letters', sel: [spot.a] } : { sel: [] });
  f.set({ part, spot, mo: none ? '' : mo, view: 'main', open: '', focus: '', peek: {}, q: null, chg: false, reveal: '', scene, jump: f.jump + 1 });
  bridge.buzz(); save();
  return none ? `${P[part].n} has nothing to set for a ${MO.find(m => m[0] === mo)![1].toLowerCase()}, so here is everything.` : '';
}
// Steps back once, for the phone's Back. True when there was somewhere to go.
export function back(): boolean {
  const f = fi();
  if (f.q !== null) f.set({ q: null }); else if (f.chg) f.set({ chg: false }); else if (f.open || f.focus) f.set({ open: '', focus: '' }); else if (f.view !== 'main') f.set({ view: 'main', mo: '' }); else return false;
  return true;
}

// ---- which part of the keyboard a key is
const BY: Record<string, string> = { space: 'space', delete: 'del', forward_delete: 'del', shift: 'shift', caps_lock: 'shift', shift_off: 'shift', enter: 'enter', newline: 'enter', editor_action: 'enter', symbols: 'sym', symbols_1: 'sym', symbols_2: 'sym', letters: 'sym', layer: 'sym', emoji: 'emojikey', toolbox: 'toolbox', numpad: 'numpad',
  language_switch: 'globe', input_method_picker: 'globe', switch_input_method: 'globe', layout: 'lang', mode: 'modes', up: 'cursor', down: 'cursor', left: 'cursor', right: 'cursor', edit: 'edit' };
export const TOOL: Record<string, string> = { ...data.tools, CLIPBOARD: 'clips', CLIPBOARD_SEARCH: 'clips', RECENT_COPIES: 'clips', TYPE_CLIPBOARD: 'clips', SNIPPETS: 'snip', VOICE: 'voice', EMOJI: 'emoji', EMOJI_MIX: 'mixes', LANGUAGE: 'lang', MODES: 'modes', THEMES: 'looks', SOUND_HAPTICS: 'feel', AUTOCORRECT: 'text', SELECTION_ACTIONS: 'select', ONE_HANDED: 'size', SPLIT: 'size', FLOATING: 'size', RESIZE: 'size', SUGGESTION_BAR: 'strip', SETTINGS: 'settings', REDO: 'undo' };
export function partOfKey(k: Key, r: number): string {
  const { type, tool } = k.action;
  if (type === 'tool') return TOOL[tool as string] ?? 'toolbox';
  if (type !== 'text') return BY[type] ?? 'letters';
  return r < 0 || /^\d$/.test(k.label ?? '') ? 'nums' : /^[.,]$/.test(k.label ?? '') ? 'comma' : 'letters';
}
