import { create } from 'zustand';
import { bridge, type Info } from './bridge';
import { activeLayout, activeTheme, allLayouts, allThemes, clone, layerOf, merge, parse, starter, store as storeView, THEMES, view } from './core/doc';
import { useStore } from './core/store';
import { fi, P } from './find';
import type { Doc, Layer, Layout, Pref, Theme } from './core/types';

export type Tab = 'home' | 'look' | 'keys' | 'theme' | 'size' | 'settings';
export type Sheet = '' | 'send' | 'get' | 'layouts' | 'try' | 'actions';
type Ui = {
  tab: Tab; was: Tab | ''; sheet: Sheet; multi: boolean; part: string; colouring: boolean; ime: number; top: number; bottom: number; toast: string; info: Info; source: string; readAt: number; sentAt: number;
  ghost: { x: number; y: number; label: string } | null; drop: [number, number] | null; zoom: { src: string; alt: string } | null; set(p: Partial<Ui>): void;
};
const info = bridge.info();
export const useUi = create<Ui>(set => ({
  tab: 'home', was: '', sheet: '', multi: false, part: 'key', colouring: false, ime: 0, top: info.top, bottom: info.bottom, toast: '', info, source: '', readAt: 0, sentAt: 0, ghost: null, drop: null, zoom: null, set,
}));
export const ui = () => useUi.getState();
let timer = 0;
export const toast = (t: string) => { ui().set({ toast: t }); clearTimeout(timer); timer = window.setTimeout(() => ui().set({ toast: '' }), 4200); };

// Home remembers where you were, so it can offer the way back.
export const show = (tab: Tab) => { const was = ui().tab; ui().set({ tab, multi: false, was: was === 'home' ? ui().was : was }); st().set({ sel: [] }); };
export const st = () => useStore.getState();
export const layoutNow = (d: Doc, id: string): Layout => { const all = allLayouts(d); return all.find(l => l.id === id) ?? all[0]; };
export const themeNow = (d: Doc, id: string): Theme => { const all = allThemes(d); return all.find(t => t.id === id) ?? all[0]; };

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
let last: unknown, wait = 0;
export function save() {
  const { doc, base, layoutId, themeId, layer } = st(), { source, readAt, sentAt } = ui();
  bridge.put(JSON.stringify({ v: 1, doc, base, layoutId, themeId, layer, source, readAt, sentAt, find: { part: fi().part, scene: fi().scene, fs: fi().fs, last: fi().last, pins: fi().pins } }));
}
useStore.subscribe(s => { if (s.doc === last || s.drag) return; last = s.doc; clearTimeout(wait); wait = window.setTimeout(save, 800); });
export function boot() {
  try {
    const s = JSON.parse(bridge.get() || 'null');
    if (s?.find && P[s.find.part]) fi().set(s.find);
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
