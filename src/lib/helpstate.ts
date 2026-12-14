// Help settings (hover on or off, the two delays) saved under wmks.help, and the help that is open right now (not saved).
import { create } from 'zustand';
import type { Rect } from './helpplace';

export type Open = { id?: string; text: string; anchor: Rect; stage: 'label' | 'rich' };
type Saved = { hover: boolean; labelDelay: number; richDelay: number };

const KEY = 'wmks.help', MAX = 5000, GRID = 100, DEFAULTS: Saved = { hover: true, labelDelay: 500, richDelay: 2000 };
export const snapMs = (v: number) => Math.min(MAX, Math.max(0, Math.round(v / GRID) * GRID));
const ms = (v: unknown, d: number) => typeof v === 'number' && Number.isFinite(v) ? snapMs(v) : d;
// The rich delay is never below the label delay.
export const ordered = (label: number, rich: number) => ({ labelDelay: label, richDelay: Math.max(rich, label) });

export function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return { hover: typeof v?.hover === 'boolean' ? v.hover : DEFAULTS.hover, ...ordered(ms(v?.labelDelay, DEFAULTS.labelDelay), ms(v?.richDelay, DEFAULTS.richDelay)) };
  } catch { return DEFAULTS; }
}

type State = Saved & { open: Open | null; setHover(on: boolean): void; setDelay(which: 'label' | 'rich', v: number): void; show(o: Open | null): void };
export const useHelp = create<State>((set, get) => ({
  ...load(), open: null,
  setHover: hover => set({ hover, ...(hover ? {} : { open: null }) }),
  setDelay: (which, v) => { const s = get(), n = snapMs(v); set(which === 'label' ? ordered(n, s.richDelay) : ordered(s.labelDelay, n)); },
  show: open => set({ open }),
}));

useHelp.subscribe(({ hover, labelDelay, richDelay }) => {
  try { localStorage.setItem(KEY, JSON.stringify({ hover, labelDelay, richDelay })); } catch { /* storage is optional */ }
});
