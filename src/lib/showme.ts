// Show me: a value laid over a field for the preview only. The document is never touched; every card reads it through usePreview().
import { create } from 'zustand';
import { useCanvas } from './canvas';
import { current } from './helppanels';
import { useHelp } from './helpstate';
import { range, write } from './preview';
import { useStore } from './store';
import type { Doc, Theme } from './types';

type Which = 'lowest' | 'default' | 'highest';
export type Shown = { id: string; f: string; card: string; v?: unknown; which?: Which; unhid?: boolean };

export const showCards = { of: (_f: string) => undefined as { id: string; title: string } | undefined };

export const showValues = (f: string): Record<Which, number | undefined> => {
  const r = range(f);
  return { lowest: r?.min ?? undefined, default: r?.def ?? undefined, highest: r?.max ?? undefined };
};

export const useShow = create<{ shown: Shown | null; start(id: string, f: string, card: string): void; pick(which: Which): void; stop(): void }>((set, get) => ({
  shown: null,
  start: (id, f, card) => {
    const c = useCanvas.getState(), unhid = c.hidden.includes(card);
    if (unhid) c.show(card);
    set({ shown: { id, f, card, ...(unhid ? { unhid } : {}) } });
  },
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
  if (!shown || shown.v === undefined) return { settings, theme };
  const d = { settings: { ...settings } }, t = theme && { ...theme };
  if (d.settings[shown.f]) d.settings[shown.f] = { ...d.settings[shown.f] };
  write(d, shown.f, shown.v, { theme: t });
  return { settings: d.settings, theme: t };
}

useHelp.subscribe(h => {
  const s = useShow.getState().shown;
  if (s && !(h.open?.stage === 'rich' && h.open.id === s.id) && !h.panels.some(p => current(p) === s.id)) useShow.getState().stop();
});
