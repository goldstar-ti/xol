// Pinned help panels as pure functions of the panel list, so helpstate only wires them to the store.
import { STEP, type Box } from './box';
import { toApp } from './display';
import type { Rect } from './helpplace';
import { back, CAP, EDGES, fitBox, forward, go, MIN_BOX, stackBox, type Edge, type Hist } from './helpwin';

export type Tab = 'help' | 'manual' | 'ask';
export type Panel = { key: string; hist: Hist; box: Box; dock?: Edge; locked: boolean; tab?: Tab; page?: string };

export const appView = (): Rect => typeof innerWidth === 'undefined' ? { x: 0, y: 0, w: 1e5, h: 1e5 } : { x: 0, y: 0, w: toApp(innerWidth), h: toApp(innerHeight) };
export const current = (p: Panel) => p.hist.ids[p.hist.at];

const upd = (ps: Panel[], key: string, f: (p: Panel) => Panel) => ps.map(p => p.key === key ? f(p) : p);
let n = 0;
export const pinned = (ps: Panel[], id: string, box: Box, tab?: Tab): Panel[] =>
  [...ps, { ...(tab && { tab }), key: `${Date.now().toString(36)}${n++}`, hist: { ids: [id], at: 0 }, box: stackBox(ps.filter(p => !p.dock).map(p => p.box), box, appView(), STEP) ?? box, locked: false }];
export const moved = (ps: Panel[], key: string, box: Box) => upd(ps, key, p => ({ ...p, box }));
export const docked = (ps: Panel[], key: string, dock: Edge | undefined, box?: Box) => upd(ps, key, p => ({ ...p, dock, ...(box ? { box } : {}) }));
export const tabbed = (ps: Panel[], key: string, tab: Tab) => upd(ps, key, p => ({ ...p, tab }));
export const paged = (ps: Panel[], key: string, page: string) => upd(ps, key, p => p.page === page ? p : { ...p, page });
export const locked = (ps: Panel[], key: string) => upd(ps, key, p => ({ ...p, locked: !p.locked }));
export const navigated = (ps: Panel[], key: string, to: 'back' | 'forward') => upd(ps, key, p => ({ ...p, hist: (to === 'back' ? back : forward)(p.hist), page: undefined }));
export const refit = (ps: Panel[]) => ps.map(p => p.dock ? p : { ...p, box: fitBox(p.box, appView(), MIN_BOX) });
// The newest panel that is not locked, the one Follow mode sends the next help to.
export const target = (ps: Panel[]) => [...ps].reverse().find(p => !p.locked);
export const routed = (ps: Panel[], key: string, id: string) => upd(ps, key, p => ({ ...p, hist: go(p.hist, id), page: undefined }));

const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
export function panelOf(v: any): Panel | null {
  const h = v?.hist, b = v?.box;
  const ok = typeof v?.key === 'string' && Array.isArray(h?.ids) && h.ids.length > 0 && h.ids.length <= CAP && h.ids.every((i: unknown) => typeof i === 'string')
    && Number.isInteger(h.at) && h.at >= 0 && h.at < h.ids.length && [b?.x, b?.y, b?.w, b?.h].every(num) && b.w > 0 && b.h > 0
    && typeof v.locked === 'boolean' && (v.dock === undefined || EDGES.includes(v.dock));
  return ok ? { key: v.key, hist: { ids: h.ids, at: h.at }, box: fitBox({ x: b.x, y: b.y, w: b.w, h: b.h }, appView(), MIN_BOX), dock: v.dock, locked: v.locked, ...(v.tab === 'help' || v.tab === 'manual' || v.tab === 'ask' ? { tab: v.tab } : {}), ...(typeof v.page === 'string' ? { page: v.page } : {}) } : null;
}
