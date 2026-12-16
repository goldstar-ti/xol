// Help settings (hover, the two delays, Follow or Stay, dock sizes) and the pinned panels, saved under wmks.help; and the help that is open right now (not saved).
import { create } from 'zustand';
import type { Box } from './box';
import { docked, locked, moved, navigated, paged, panelOf, pinned, refit, routed, tabbed, target, type Panel, type Tab } from './helppanels';
import type { Rect } from './helpplace';
import { EDGES, MIN_DOCK, type Edge } from './helpwin';

export type Open = { id?: string; text: string; anchor: Rect; stage: 'label' | 'rich' };
type Docks = Record<Edge, number>;
type Saved = { hover: boolean; labelDelay: number; richDelay: number; follow: boolean; panels: Panel[]; docks: Docks; internal: boolean; advice: boolean; hiddenAdvice: string[] };

const KEY = 'wmks.help', MAX = 5000, GRID = 100;
const SIDES: Docks = { left: 480, right: 480, top: 320, bottom: 320 };
const DEFAULTS = (): Saved => ({ hover: true, labelDelay: 500, richDelay: 2000, follow: true, panels: [], docks: { ...SIDES }, internal: false, advice: true, hiddenAdvice: [] });
export const snapMs = (v: number) => Math.min(MAX, Math.max(0, Math.round(v / GRID) * GRID));
const ms = (v: unknown, d: number) => typeof v === 'number' && Number.isFinite(v) ? snapMs(v) : d;
// The rich delay is never below the label delay.
export const ordered = (label: number, rich: number) => ({ labelDelay: label, richDelay: Math.max(rich, label) });

export function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const d = DEFAULTS();
    return {
      hover: typeof v?.hover === 'boolean' ? v.hover : d.hover, ...ordered(ms(v?.labelDelay, d.labelDelay), ms(v?.richDelay, d.richDelay)),
      follow: typeof v?.follow === 'boolean' ? v.follow : d.follow, internal: typeof v?.internal === 'boolean' ? v.internal : d.internal,
      advice: typeof v?.advice === 'boolean' ? v.advice : d.advice,
      hiddenAdvice: Array.isArray(v?.hiddenAdvice) ? [...new Set<string>(v.hiddenAdvice.filter((x: unknown) => typeof x === 'string'))] : [],
      panels: Array.isArray(v?.panels) ? v.panels.flatMap((p: unknown) => panelOf(p) ?? []) : [],
      docks: Object.fromEntries(EDGES.map(e => [e, typeof v?.docks?.[e] === 'number' && Number.isFinite(v.docks[e]) ? Math.max(MIN_DOCK, v.docks[e]) : d.docks[e]])) as Docks,
    };
  } catch { return DEFAULTS(); }
}

type State = Saved & {
  open: Open | null; setHover(on: boolean): void; setDelay(which: 'label' | 'rich', v: number): void; show(o: Open | null): void;
  pin(id: string, box: Box, tab?: Tab): void; setTab(key: string, tab: Tab): void; setPage(key: string, page: string): void; close(key: string): void; move(key: string, box: Box): void; dock(key: string, edge: Edge | undefined, box?: Box): void;
  lock(key: string): void; nav(key: string, to: 'back' | 'forward'): void; setFollow(on: boolean): void; setInternal(on: boolean): void; setAdvice(on: boolean): void; hideAdvice(id: string): void; showAllAdvice(): void; go(key: string, id: string): void; setDock(edge: Edge, size: number): void;
  route(id: string): boolean; refit(): void;
};
export const useHelp = create<State>((set, get) => ({
  ...load(), open: null,
  setHover: hover => set({ hover, ...(hover ? {} : { open: null }) }),
  setDelay: (which, v) => { const s = get(), n = snapMs(v); set(which === 'label' ? ordered(n, s.richDelay) : ordered(s.labelDelay, n)); },
  show: open => set({ open }),
  pin: (id, box, tab) => set(s => ({ panels: pinned(s.panels, id, box, tab), open: null })),
  setTab: (key, tab) => set(s => ({ panels: tabbed(s.panels, key, tab) })),
  setPage: (key, page) => set(s => ({ panels: paged(s.panels, key, page) })),
  close: key => set(s => ({ panels: s.panels.filter(p => p.key !== key) })),
  move: (key, box) => set(s => ({ panels: moved(s.panels, key, box) })),
  dock: (key, edge, box) => set(s => ({ panels: docked(s.panels, key, edge, box) })),
  lock: key => set(s => ({ panels: locked(s.panels, key) })),
  nav: (key, to) => set(s => ({ panels: navigated(s.panels, key, to) })),
  setFollow: follow => set({ follow }),
  setInternal: internal => set({ internal }),
  setAdvice: advice => set({ advice }),
  hideAdvice: id => set(s => ({ hiddenAdvice: s.hiddenAdvice.includes(id) ? s.hiddenAdvice : [...s.hiddenAdvice, id] })),
  showAllAdvice: () => set({ hiddenAdvice: [] }),
  go: (key, id) => set(s => ({ panels: routed(s.panels, key, id) })),
  setDock: (edge, size) => set(s => ({ docks: { ...s.docks, [edge]: size } })),
  route: id => {
    const s = get(), p = s.follow ? target(s.panels) : undefined;
    if (p) set({ panels: routed(s.panels, p.key, id) });
    return !!p;
  },
  refit: () => set(s => ({ panels: refit(s.panels) })),
}));

useHelp.subscribe(({ hover, labelDelay, richDelay, follow, panels, docks, internal, advice, hiddenAdvice }) => {
  try { localStorage.setItem(KEY, JSON.stringify({ hover, labelDelay, richDelay, follow, panels, docks, internal, advice, hiddenAdvice })); } catch { /* storage is optional */ }
});
