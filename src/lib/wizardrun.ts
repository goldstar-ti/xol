// The running wizard: one at a time. Each step is one undo group; Cancel puts the document and its history back exactly.
import { create } from 'zustand';
import { diff } from './io';
import { useStore } from './store';
import type { Doc } from './types';
import { revertArea, stepsFor, type Step, type Wizard } from './wizard';

type Past = ReturnType<typeof useStore.getState>['past'];
type Run = {
  wizard: Wizard | null; goal: string; extra: string[]; at: number; start: Doc | null; startPast: Past; startSel: string[]; live: Doc | null; skip: string[];
  begin(w: Wizard): void; choose(goal: string): void; more(id: string): void; go(at: number): void; next(): void; back(): void;
  compare(on: boolean): void; toggle(g: string): void; dirty(): boolean; finish(): void; cancel(): void;
};
const st = () => useStore.getState();
export const stepList = (run: Pick<Run, 'wizard' | 'goal' | 'extra'>, doc: Doc | null): Step[] => {
  if (!run.wizard) return [];
  const { shown, more } = stepsFor(run.wizard, run.goal, doc);
  const all = [...shown, ...more.filter(s => run.extra.includes(s.id))];
  return [...all.filter(s => !s.last), ...all.filter(s => s.last)];
};
const idle = { wizard: null, goal: '', extra: [], at: 0, start: null, startPast: [], startSel: [], live: null, skip: [] };

export const useRun = create<Run>((set, get) => {
  const path = () => stepList(get(), get().start);
  const release = () => { const { live } = get(); if (live) { st().set({ doc: live }); set({ live: null }); } };
  const enter = (at: number) => { st().endGroup(); release(); set({ at }); if (at >= 0 && at < path().length) st().beginGroup(); };
  return {
    ...idle,
    begin: wizard => { const { doc, past, sel } = st(); if (!doc || get().wizard) return; set({ ...idle, wizard, start: doc, startPast: past, startSel: sel, at: -1 }); },
    choose: goal => { set({ goal }); enter(0); },
    more: id => { set(s => ({ extra: [...s.extra, id] })); enter(path().length - 1); },
    go: at => get().wizard && enter(Math.max(-1, Math.min(path().length, at))),
    next: () => get().go(get().at + 1),
    back: () => get().go(get().at - 1),
    compare: on => {
      const { live, start } = get();
      if (on && !live && start) { set({ live: st().doc }); st().set({ doc: start }); } else if (!on) release();
    },
    toggle: g => set(s => ({ skip: s.skip.includes(g) ? s.skip.filter(x => x !== g) : [...s.skip, g] })),
    dirty: () => { const { start, live } = get(); return diff(start, live ?? st().doc).length > 0; },
    finish: () => {
      const { start, skip } = get(); st().endGroup(); release();
      if (start && skip.length) { st().beginGroup(); st().edit(d => skip.forEach(g => revertArea(d, start, g))); st().endGroup(); }
      set({ ...idle });
    },
    cancel: () => { const { start, startPast, startSel } = get(); st().endGroup(); st().set({ doc: start, past: startPast, future: [], sel: startSel }); set({ ...idle }); },
  };
});
