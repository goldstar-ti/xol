// A wizard is data. The engine in wizardrun.ts runs any of them.
import { diff, type Change } from './io';
import type { Stop } from './tour';
import type { Doc } from './types';

export type Start = { name: string; values: Record<string, unknown> };
export type Step = { id: string; title: string; help: string[]; fields: string[]; stage: string; last?: boolean; starts?: Start[]; card?: string; below?: string; note?: string; skip?(doc: Doc): boolean };
export type Goal = { id: string; text: string; steps: string[] };
export type Wizard = { id: string; title: string; goals: Goal[]; steps: Step[]; tour?: Stop[] };

export const WIZARDS: Wizard[] = [];

// The goal's steps in the wizard's own order, then every other step as "More steps". A step whose skip() is true for this document is left out of both.
export function stepsFor(w: Wizard, goal: string | undefined, doc: Doc | null) {
  const want = new Set(w.goals.find(g => g.id === goal)?.steps ?? []), live = w.steps.filter(s => !(doc && s.skip?.(doc)));
  return { shown: live.filter(s => want.has(s.id)), more: live.filter(s => !want.has(s.id)) };
}

export const area = (path: string) => path.split('.').slice(0, 3).join('.');
export function groupChanges(changes: Change[]): Map<string, Change[]> {
  const groups = new Map<string, Change[]>();
  for (const c of changes) { const g = area(c.path); groups.set(g, [...(groups.get(g) ?? []), c]); }
  return groups;
}
export const changed = (start: Doc | null, now: Doc | null) => groupChanges(diff(start, now));

const at = (o: any, parts: string[]) => parts.reduce((x, k) => x?.[k], o);
// Puts one changed area back as it was in `start`, the way Changes.tsx reverts it.
export function revertArea(d: Doc, start: Doc, g: string) {
  const parts = g.split('.'), last = parts.pop()!, parent = at(d, parts), was = at(start, [...parts, last]);
  if (!parent) return;
  if (was === undefined) delete parent[last]; else parent[last] = was;
}
