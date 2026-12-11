// file: src/lib/store.ts
import { create } from 'zustand';
import { applyPatches, enablePatches, produceWithPatches, type Patch } from 'immer';
import type { Doc } from './types';
enablePatches();

type Step = { redo: Patch[]; undo: Patch[] };
export type Version = { name: string; at: number; doc: Doc };
type State = {
  doc: Doc | null; base: Doc | null; file: string;
  past: Step[]; future: Step[]; versions: Version[];
  layoutId: string; layer: string; themeId: string; sel: string[];
  open(doc: Doc, file: string): void;
  edit(fn: (d: Doc) => void): void;
  undo(): void; redo(): void;
  keep(name: string): void; restore(i: number): void;
  set(p: Partial<State>): void;
};

export const useStore = create<State>((set, get) => ({
  doc: null, base: null, file: '', past: [], future: [], versions: [], layoutId: '', layer: 'letters', themeId: '', sel: [],
  open: (doc, file) => set({
    doc, base: doc, file, past: [], future: [], versions: [], sel: [], layer: 'letters',
    layoutId: doc.layouts[0]?.id ?? '', themeId: doc.settings.keyboard_theme_id?.value ?? doc.themes[0]?.id ?? '',
  }),
  edit: fn => {
    const { doc, past } = get(); if (!doc) return;
    const [next, redo, undo] = produceWithPatches(doc, d => { fn(d); });
    if (redo.length) set({ doc: next, past: [...past, { redo, undo }].slice(-200), future: [] });
  },
  undo: () => { const { doc, past, future } = get(), s = past.at(-1); if (doc && s) set({ doc: applyPatches(doc, s.undo), past: past.slice(0, -1), future: [s, ...future], sel: [] }); },
  redo: () => { const { doc, past, future } = get(), s = future[0]; if (doc && s) set({ doc: applyPatches(doc, s.redo), past: [...past, s], future: future.slice(1), sel: [] }); },
  keep: name => { const { doc, versions } = get(); if (doc) set({ versions: [...versions, { name, at: Date.now(), doc }] }); },
  restore: i => { const v = get().versions[i]; if (v) set({ doc: v.doc, past: [], future: [], sel: [] }); },
  set,
}));

// Selectors for the active layout, layer and theme.
export const cur = (s: State) => {
  const layout = s.doc?.layouts.find(l => l.id === s.layoutId), theme = s.doc?.themes.find(t => t.id === s.themeId);
  return { layout, layer: layout?.layers[s.layer], theme, li: s.doc?.layouts.indexOf(layout!) ?? -1, ti: s.doc?.themes.indexOf(theme!) ?? -1 };
};
