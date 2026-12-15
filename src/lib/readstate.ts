// Reading settings, their presets and the bar's layout, saved under wmks.reading. Separate from helpstate: the Manual card reads them outside help.
import { create } from 'zustand';
import { applyPreset, clean, cleanPresets, DEFAULTS, deletePreset, savePreset, type Preset, type Reading } from './reading';

export const LAYOUTS = ['row', 'six', 'pairs'] as const;
export type Layout = (typeof LAYOUTS)[number];
type Saved = { reading: Reading; presets: Preset[]; layout: Layout };

const KEY = 'wmks.reading';

export function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return { reading: clean(v?.reading), presets: cleanPresets(v?.presets), layout: LAYOUTS.includes(v?.layout) ? v.layout : 'row' };
  } catch { return { reading: clean(null), presets: [], layout: 'row' }; }
}

type State = Saved & { open: boolean; set(patch: Partial<Reading>): void; reset(): void; setLayout(l: Layout): void; toggle(): void; save(name: string): void; apply(name: string): void; remove(name: string): void };
export const useReading = create<State>((set, get) => ({
  ...load(), open: false,
  set: patch => set(s => ({ reading: clean({ ...s.reading, ...patch }) })),
  reset: () => set({ reading: { ...DEFAULTS } }),
  setLayout: layout => set({ layout }),
  toggle: () => set(s => ({ open: !s.open })),
  save: name => set(s => ({ presets: savePreset(s.presets, name, s.reading) })),
  apply: name => { const r = applyPreset(get().presets, name); if (r) set({ reading: r }); },
  remove: name => set(s => ({ presets: deletePreset(s.presets, name) })),
}));

useReading.subscribe(({ reading, presets, layout }) => {
  try { localStorage.setItem(KEY, JSON.stringify({ reading, presets, layout })); } catch { /* storage is optional */ }
});
