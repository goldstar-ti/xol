import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { bridge, type Info } from './bridge';
import { activeLayout, activeTheme, allLayouts, allThemes, clone, layerOf, merge, parse, starter, store as storeView, THEMES, view } from './core/doc';
import { useStore } from './core/store';
import { fi, P } from './find';
import type { Has } from './addons';
import type { Doc, Layer, Layout, Pref, Theme } from './core/types';

export type Tab = 'home' | 'look' | 'keys' | 'theme' | 'size' | 'settings' | 'live' | 'packs' | 'make' | 'all' | 'boards';
export type Sheet = '' | 'send' | 'get' | 'layouts' | 'try' | 'actions' | 'ask';
/** How big this app draws itself: text size, padding inside buttons, space between things, and whether settings show their line of help. */
export type Fit = { text: number; pad: number; gap: number; help: boolean };
export const FITS: [string, Fit][] = [['Roomy', { text: 19, pad: 12, gap: 10, help: true }], ['Normal', { text: 17, pad: 10, gap: 8, help: true }], ['Compact', { text: 15, pad: 5, gap: 7, help: true }], ['Dense', { text: 13, pad: 2, gap: 6, help: true }]];
// What the two small sizes were in 0.6, when their buttons ran into each other.
const WAS: Record<string, number> = { '13,1,3': 3, '15,5,5': 2 };
export const LIMITS = { text: [11, 24], pad: [0, 16], gap: [0, 16] } as const;
/** The height of a button, and so of a row, beside the normal one. */
export const rowScale = (f: Fit) => (f.text * 1.3 + 2 * f.pad + 4) / 46.1;
export const paintFit = (f: Fit) => { const s = document.documentElement.style; for (const [k, v] of [['t', f.text / 17], ['p', f.pad / 10], ['x', 0.6 + f.pad * 0.04], ['g', f.gap / 8], ['h', rowScale(f)]] as const) s.setProperty(`--${k}`, v.toFixed(3)); };
const goodFit = (f: any): Fit => { const was = WAS[[f?.text, f?.pad, f?.gap].join()]; if (was) return { ...FITS[was][1], help: f.help !== false }; const o = { ...FITS[3][1] }; for (const k of ['text', 'pad', 'gap'] as const) if (typeof f?.[k] === 'number' && isFinite(f[k])) o[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], f[k])); if (typeof f?.help === 'boolean') o.help = f.help; return o; };
/** A keyboard put away under a name: its settings, layouts and themes, and which add-ons were on. No passwords or keys are in it. */
export type Board = { id: string; name: string; at: number; settings: Record<string, Pref>; layouts: Layout[]; themes: Theme[]; on: string[] };
type Ui = {
  /** How each add-on stands. */ add: Record<string, Has>; /** Downloading would use mobile data, so the page asks first. */ addAsk: boolean; boards: Board[]; board: string;
  tab: Tab; was: Tab | ''; sheet: Sheet; multi: boolean; part: string; colouring: boolean; ime: number; top: number; bottom: number; toast: string; info: Info; source: string; readAt: number; sentAt: number;
  fit: Fit; fitting: boolean; folded: boolean;
  /** The buttons after a hold are showing. */ quick: boolean;
  /** Edit was turned on from the live keyboard, so Done goes back to typing. */ editing: boolean; typed: string; /** Models you have said are on the phone. */ got: string[]; /** The package you chose, which the Packages tab opens on. */ pack: string;
  /** The theme being made, worn by the keyboard while its screen is open. */ draft: Theme | null; ghost: { x: number; y: number; label: string } | null; drop: [number, number] | null; zoom: { src: string; alt: string } | null; set(p: Partial<Ui>): void;
};
const info = bridge.info();
export const useUi = create<Ui>(set => ({
  add: {}, addAsk: false, boards: [], board: '', tab: 'home', was: '', sheet: '', multi: false, part: 'key', colouring: false, ime: 0, top: info.top, bottom: info.bottom, toast: '', info, source: '', readAt: 0, sentAt: 0, fit: FITS[3][1], fitting: false, folded: false, quick: false, editing: false, typed: '', got: [], pack: 'best', draft: null, ghost: null, drop: null, zoom: null, set,
}));
/** The phone held sideways: the keyboard on the left, everything else beside it. */
const side = window.matchMedia('(orientation: landscape) and (max-height: 620px)');
export const useSide = () => useSyncExternalStore(f => { side.addEventListener('change', f); return () => side.removeEventListener('change', f); }, () => side.matches);
export const ui = () => useUi.getState();
export const setFit = (p: Partial<Fit>) => { const fit = { ...ui().fit, ...p }; paintFit(fit); ui().set({ fit }); clearTimeout(wait); wait = window.setTimeout(save, 500); };
let timer = 0;
export const toast = (t: string) => { ui().set({ toast: t }); clearTimeout(timer); timer = window.setTimeout(() => ui().set({ toast: '' }), 4200); };

// Home remembers where you were, so it can offer the way back.
export const show = (tab: Tab) => { const was = ui().tab; ui().set({ tab, multi: false, quick: false, editing: ui().editing && tab === 'settings', was: was === 'home' ? ui().was : was }); st().set({ sel: [] }); };
export const st = () => useStore.getState();
export const layoutNow = (d: Doc, id: string): Layout => { const all = allLayouts(d); return all.find(l => l.id === id) ?? all[0]; };
export const themeNow = (d: Doc, id: string): Theme => { const { draft, tab } = ui(); if (draft && tab === 'make') return draft; const all = allThemes(d); return all.find(t => t.id === id) ?? all[0]; };

export function load(doc: Doc, source: string, readAt = Date.now()) {
  st().open(doc, source);
  st().set({ layoutId: activeLayout(doc), themeId: activeTheme(doc), sel: [] });
  ui().set({ source, readAt, multi: false });
}
export function openText(name: string, text: string) {
  try {
    const { doc, what } = parse(text), cur = st().doc;
    if (doc.extra.settingsKnown || !cur) load(doc, name);
    else { const m = merge(cur, doc), l = doc.layouts[0], t = doc.themes[0]; st().edit(d => { d.layouts = m.layouts; d.themes = m.themes; }); if (l) st().set({ layoutId: l.id, sel: [] }); if (t) st().set({ themeId: t.id }); }
    ui().set({ sheet: '' }); toast(`Opened ${what}`); save();
  } catch (e) { toast((e as Error).message); }
}

// Everything needed to carry on where you left off, kept in the app's own storage.
// The theme and layout on show follow the ones in use, so Undo of a new theme shows the old one again.
useStore.subscribe((s, was) => {
  if (!s.doc || !was.doc || s.doc.settings === was.doc.settings) return;
  const id = (k: string, d: Doc) => d.settings[k]?.value;
  if (id('keyboard_theme_id', s.doc) !== id('keyboard_theme_id', was.doc)) s.set({ themeId: activeTheme(s.doc) });
  if (id('active_layout_id', s.doc) !== id('active_layout_id', was.doc)) s.set({ layoutId: activeLayout(s.doc), sel: [] });
});
/** The theme being made, kept between visits. Its screen fills these in, since it reads this file. */
export const making = { recipe: (): unknown => null, recall: (_: unknown) => { /* set by the screen */ } };
const keepMake = () => making.recipe();
let last: unknown, wait = 0;
export function save() {
  const { doc, base, layoutId, themeId, layer } = st(), { source, readAt, sentAt, fit, folded, got, pack, boards, board } = ui();
  bridge.put(JSON.stringify({ v: 1, doc, base, layoutId, themeId, layer, source, readAt, sentAt, fit, folded, got, pack, boards, board, make: keepMake(), find: { part: fi().part, scene: fi().scene, last: fi().last, pins: fi().pins } }));
}
useStore.subscribe(s => { if (s.doc === last || s.drag) return; last = s.doc; clearTimeout(wait); wait = window.setTimeout(save, 800); });
export function boot() {
  try {
    const s = JSON.parse(bridge.get() || 'null');
    // 0.3 and 0.4 kept one text size, for the settings list only.
    const fit = goodFit(s?.fit ?? (typeof s?.find?.fs === 'number' && s.find.fs !== 16 ? { text: s.find.fs + 1 } : null)); paintFit(fit); ui().set({ fit, folded: s?.folded === true, got: Array.isArray(s?.got) ? s.got.filter((x: unknown) => typeof x === 'string') : [], ...(typeof s?.pack === 'string' ? { pack: s.pack } : {}) });
    if (Array.isArray(s?.boards)) ui().set({ boards: s.boards.filter((b: any) => b?.id && b.settings && Array.isArray(b.layouts) && Array.isArray(b.themes)), board: String(s.board ?? '') });
    if (s?.make) making.recall(s.make);
    if (s?.find && P[s.find.part]) { const { part, scene, last, pins } = s.find; fi().set({ part, scene, last, pins }); }
    if (s?.v === 1 && s.doc && s.base) {
      load(s.base, s.source, s.readAt); useStore.setState({ doc: s.doc, base: s.base }); st().set({ layoutId: s.layoutId, themeId: s.themeId, layer: s.layer }); ui().set({ sentAt: s.sentAt ?? 0 }); return;
    }
  } catch { /* start fresh */ }
  load(starter(), '', 0);
}

// ---- edits
export function editLayer(fn: (l: Layer) => string[] | void) {
  const s = st(), lo = layoutNow(s.doc!, s.layoutId), v = view(s.doc!, lo, s.layer), after = clone(v.layer), sel = fn(after);
  if (v.fill && after.rows.length < v.layer.rows.length && JSON.stringify(after.rows[0]) !== JSON.stringify(v.layer.rows[0])) return toast('This row stands in for the number row, so it needs at least one key.');
  s.edit(d => {
    let t = d.layouts.find(l => l.id === lo.id);
    if (!t) { d.layouts.push(clone(lo)); t = d.layouts[d.layouts.length - 1]; }
    storeView(t, s.layer, v, after, layerOf(lo, s.layer));
  });
  if (sel) st().set({ sel });
}
// Changing a shipped theme makes your own copy of it and turns that on.
export function editTheme(fn: (t: Theme) => void) {
  const s = st(), own = s.doc!.themes.some(t => t.id === s.themeId);
  if (own) return s.edit(d => fn(d.themes.find(t => t.id === s.themeId)!));
  const from = THEMES.find(t => t.id === s.themeId) ?? THEMES[0], id = `custom_${Date.now()}`;
  s.edit(d => { const t = { ...clone(from), id, name: `My ${from.name}` } as Theme; fn(t); d.themes.push(t); d.settings.keyboard_theme_id = { type: 'string', value: id }; });
  s.set({ themeId: id });
}
export const put = (k: string, type: Pref['type'], value: unknown) => st().edit(d => { d.settings[k] = { type, value }; });
export function useTheme(id: string) { put('keyboard_theme_id', 'string', id); st().set({ themeId: id }); }
export function useLayout(id: string) {
  st().edit(d => {
    d.settings.active_layout_id = { type: 'string', value: id };
    const e = d.settings.enabled_layout_ids?.value; if (typeof e === 'string' && e && !e.split(',').includes(id)) d.settings.enabled_layout_ids = { type: 'string', value: `${e},${id}` };
  });
}
