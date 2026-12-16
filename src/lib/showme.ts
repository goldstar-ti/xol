// Show me: a value laid over a field for the preview only. The document is never touched; every card reads it through usePreview().
import { create } from 'zustand';
import { useCanvas } from './canvas';
import { current } from './helppanels';
import { useHelp } from './helpstate';
import { range, write } from './preview';
import { useStore } from './store';
import type { Doc, Theme } from './types';

type Which = 'lowest' | 'default' | 'highest';
// `also` holds more fields shown at once (a proposed-changes preview); `f` and `v` stay the first, which the lowest, default and highest buttons act on.
export type Shown = { id: string; f: string; card: string; v?: unknown; which?: Which; unhid?: boolean; also?: Record<string, unknown> };
// Ids the Ask box shows and stops itself, so a change of help panel does not end them.
export const holds = new Set<string>();

export const showCards = { of: (_f: string) => undefined as { id: string; title: string } | undefined };

export const showValues = (f: string): Record<Which, number | undefined> => {
  const r = range(f);
  return { lowest: r?.min ?? undefined, default: r?.def ?? undefined, highest: r?.max ?? undefined };
};

export const useShow = create<{ shown: Shown | null; start(id: string, f: string, card: string): void; preview(id: string, values: Record<string, unknown>): void; pick(which: Which): void; stop(): void }>((set, get) => ({
  shown: null,
  start: (id, f, card) => {
    const c = useCanvas.getState(), unhid = c.hidden.includes(card);
    if (unhid) c.show(card);
    set({ shown: { id, f, card, ...(unhid ? { unhid } : {}) } });
  },
  preview: (id, values) => { const [f] = Object.keys(values), { [f]: v, ...also } = values; set({ shown: { id, f, card: '', v, also } }); },
  pick: which => set(s => s.shown ? { shown: { ...s.shown, which, v: showValues(s.shown.f)[which] } } : {}),
  stop: () => {
    const s = get().shown;
    if (s?.unhid) useCanvas.getState().hide(s.card);
    set({ shown: null });
  },
}));

const MANUAL_ID = 'card:manual';
// The Manual card, unhidden as Show me unhides a card, when a file is open; with none open, a pinned help panel on its Manual tab.
export function openManual() {
  if (useStore.getState().doc) {
    useCanvas.getState().show('manual');
    setTimeout(() => [...document.querySelectorAll<HTMLElement>('.xo-widget')].find(w => w.querySelector(':scope > header h2')?.textContent === 'Manual')?.scrollIntoView({ block: 'center', inline: 'center' }), 60);
    return;
  }
  const h = useHelp.getState();
  h.pin(MANUAL_ID, { x: 80, y: 80, w: 720, h: 600 }, 'manual'); h.refit();
}

// The settings and theme with the shown value laid over a copy; the inputs and their nested objects are not changed.
export function overlay(settings: Doc['settings'], theme: Theme | undefined, shown: Shown | null) {
  if (!shown || (shown.v === undefined && !shown.also)) return { settings, theme };
  const d = { settings: { ...settings } }, t = theme && { ...theme };
  for (const [f, v] of Object.entries({ [shown.f]: shown.v, ...shown.also })) {
    if (v === undefined) continue;
    if (d.settings[f]) d.settings[f] = { ...d.settings[f] };
    write(d, f, v, { theme: t });
  }
  return { settings: d.settings, theme: t };
}

useHelp.subscribe(h => {
  const s = useShow.getState().shown;
  if (s && !holds.has(s.id) && !s.id.startsWith('ask:') && !(h.open?.stage === 'rich' && h.open.id === s.id) && !h.panels.some(p => current(p) === s.id)) useShow.getState().stop();
});
