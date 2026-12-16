// Where help windows sit, in app px: the edge a drag docks to, a box kept inside the view, where a new pinned panel stacks, and a panel's back and forward history.
import type { Box, Size } from './box';
import type { Rect } from './helpplace';

export type Edge = 'top' | 'right' | 'bottom' | 'left';
export type Pt = { x: number; y: number };
export type Hist = { ids: string[]; at: number };

export const EDGES: Edge[] = ['top', 'right', 'bottom', 'left'];
export const REACH = 24, MIN_DOCK = 240, BAR = 32, CAP = 50, MIN_BOX: Size = { w: 240, h: 120 };

// The nearest edge the pointer is within `reach` of; a tie goes to the earlier edge in EDGES.
export function edgeNear(p: Pt, view: Rect, reach: number): Edge | undefined {
  const d: Record<Edge, number> = { top: p.y - view.y, right: view.x + view.w - p.x, bottom: view.y + view.h - p.y, left: p.x - view.x };
  return EDGES.filter(e => d[e] <= reach).sort((a, b) => d[a] - d[b])[0];
}

export function fitBox(b: Box, view: Rect, min: Size): Box {
  const w = Math.min(view.w, Math.max(min.w, b.w));
  return { x: Math.max(view.x, Math.min(b.x, view.x + view.w - w)), y: Math.max(view.y, Math.min(b.y, view.y + view.h - BAR)), w, h: Math.max(min.h, b.h) };
}

// Under the lowest floating panel, at its x and width, when the whole size fits; else at the top of the next column to the left.
export function stackBox(pinned: Box[], size: Size, view: Rect, gap: number): Box | undefined {
  if (!pinned.length) return undefined;
  const low = pinned.reduce((a, b) => b.y + b.h > a.y + a.h ? b : a), y = low.y + low.h + gap;
  if (y + size.h <= view.y + view.h) return { x: low.x, y, w: low.w, h: size.h };
  return { x: Math.max(view.x, Math.min(...pinned.map(b => b.x)) - gap - size.w), y: view.y, w: size.w, h: size.h };
}

export const dockSize = (edge: Edge, size: number, view: Rect) =>
  Math.max(MIN_DOCK, Math.min(size, (edge === 'left' || edge === 'right' ? view.w : view.h) / 2));

// The sizes to draw: each docked edge capped as a drag caps it, and opposite docks shrunk together so the canvas keeps a third of the view. Saved sizes are not changed.
export function fitDocks(docks: Record<Edge, number>, edges: Edge[], view: Rect): Record<Edge, number> {
  const out: Record<Edge, number> = { top: 0, right: 0, bottom: 0, left: 0 };
  for (const e of edges) out[e] = dockSize(e, docks[e], view);
  for (const [a, b, len] of [['left', 'right', view.w], ['top', 'bottom', view.h]] as const) {
    const total = out[a] + out[b], room = len * 2 / 3;
    if (out[a] && out[b] && total > room) { out[a] = Math.floor(out[a] * room / total); out[b] = Math.floor(out[b] * room / total); }
  }
  return out;
}

export const go = (h: Hist, id: string): Hist => {
  if (h.ids[h.at] === id) return h;
  const ids = [...h.ids.slice(0, h.at + 1), id].slice(-CAP);
  return { ids, at: ids.length - 1 };
};
export const back = (h: Hist): Hist => ({ ...h, at: Math.max(0, h.at - 1) });
export const forward = (h: Hist): Hist => ({ ...h, at: Math.min(h.ids.length - 1, h.at + 1) });
