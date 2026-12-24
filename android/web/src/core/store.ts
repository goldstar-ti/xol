// file: src/lib/store.ts
import { create } from 'zustand';
import { applyPatches, enablePatches, produceWithPatches, type Patch } from 'immer';
import type { Doc } from './types';
enablePatches();

type Step = { redo: Patch[]; undo: Patch[]; at: number };
const WINDOW = 1000;
const key = (ps: Patch[]) => ps.map(p => p.path.join('/')).join('|');
const mergeable = (prev: Step | undefined, redo: Patch[], now: number) =>
  !!prev && now - prev.at < WINDOW && redo.every(p => p.op === 'replace') && prev.redo.every(p => p.op === 'replace') && key(prev.redo) === key(redo);
export type Version = { name: string; at: number; doc: Doc };
type State = {
  doc: Doc | null; base: Doc | null; file: string;
  past: Step[]; future: Step[]; versions: Version[]; drag: Pick<Step, 'redo' | 'undo'> | null; group: boolean;
  layoutId: string; layer: string; themeId: string; sel: string[];
  open(doc: Doc, file: string): void;
  edit(fn: (d: Doc) => void): void;
  beginDrag(): void; endDrag(): void;
  beginGroup(): void; endGroup(): void;
  undo(): void; redo(): void;
  startBackup(): void;
  keep(name: string): void; restore(i: number): void;
  set(p: Partial<State>): void;
};

export const useStore = create<State>((set, get) => ({
  doc: null, base: null, file: '', past: [], future: [], versions: [], drag: null, group: false, layoutId: '', layer: 'letters', themeId: '', sel: [],
  open: (doc, file) => set({
    doc, base: doc, file, past: [], future: [], versions: [], drag: null, group: false, sel: [], layer: 'letters',
    layoutId: doc.layouts[0]?.id ?? '', themeId: doc.settings.keyboard_theme_id?.value ?? doc.themes[0]?.id ?? '',
  }),
  edit: fn => {
    const { doc, past, drag } = get(); if (!doc) return;
    const [next, redo, undo] = produceWithPatches(doc, d => { fn(d); });
    if (!redo.length) return;
    if (drag) return set({ doc: next, future: [], drag: { redo: [...drag.redo, ...redo], undo: [...undo, ...drag.undo] } });
    const now = Date.now(), prev = past.at(-1);
    set({ doc: next, future: [], past: mergeable(prev, redo, now) ? [...past.slice(0, -1), { redo, undo: prev!.undo, at: now }] : [...past, { redo, undo, at: now }].slice(-200) });
  },
  beginDrag: () => { if (get().group) return; get().endDrag(); set({ drag: { redo: [], undo: [] } }); },
  endDrag: () => { const { drag, past, group } = get(); if (drag && !group) set({ drag: null, past: drag.redo.length ? [...past, { ...drag, at: -Infinity }].slice(-200) : past }); },
  beginGroup: () => { get().endGroup(); get().endDrag(); set({ drag: { redo: [], undo: [] }, group: true }); },
  endGroup: () => { set({ group: false }); get().endDrag(); },
  undo: () => { if (get().group) return; get().endDrag(); const { doc, past, future } = get(), s = past.at(-1), p = past.slice(0, -1); if (doc && s) set({ doc: applyPatches(doc, s.undo), past: p.length ? [...p.slice(0, -1), { ...p[p.length - 1], at: -Infinity }] : p, future: [s, ...future], sel: [] }); },
  redo: () => { if (get().group) return; get().endDrag(); const { doc, past, future } = get(), s = future[0]; if (doc && s) set({ doc: applyPatches(doc, s.redo), past: [...past, { ...s, at: -Infinity }], future: future.slice(1), sel: [] }); },
  startBackup: () => {
    const { doc } = get(); if (!doc || doc.kind !== 'layouts') return;
    const { appVersion, appVersionName } = doc.env;
    const next: Doc = { kind: 'config', env: { format: 'wmkeyboard-config', version: 1, appVersion, appVersionName }, settings: {}, themes: [], layouts: doc.layouts, extra: {}, partial: true };
    set({ doc: next, base: next, past: [], future: [], drag: null });
  },
  keep: name => { const { doc, versions } = get(); if (doc) set({ versions: [...versions, { name, at: Date.now(), doc }] }); },
  restore: i => { get().endDrag(); const v = get().versions[i]; if (v) set({ doc: v.doc, past: [], future: [], sel: [] }); },
  set,
}));

// Selectors for the active layout, layer and theme.
export const cur = (s: State) => {
  const layout = s.doc?.layouts.find(l => l.id === s.layoutId), theme = s.doc?.themes.find(t => t.id === s.themeId);
  return { layout, layer: layout?.layers[s.layer], theme, li: s.doc?.layouts.indexOf(layout!) ?? -1, ti: s.doc?.themes.indexOf(theme!) ?? -1 };
};
