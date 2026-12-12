import { create } from 'zustand';
import arrangement from './arrangement.json';

export type Box = { x: number; y: number; w: number; h: number };
type Size = { w: number; h: number };

export const STEP = 8;
export const snap = (n: number) => Math.round(n / STEP) * STEP;
export type Mode = 'move' | 'size';
export const shift = (b: Box, mode: Mode, dx: number, dy: number): Box => mode === 'move' ? { ...b, x: b.x + dx, y: b.y + dy } : { ...b, w: b.w + dx, h: b.h + dy };

export const clamp = (b: Box, canvasW: number, min: Size): Box => {
  const w = Math.max(min.w, b.w), h = Math.max(min.h, b.h);
  return { x: Math.min(Math.max(b.x, -(w - 64)), canvasW - 64), y: Math.max(0, b.y), w, h };
};

// What a drag or an arrow key saves: the one card, snapped. Every other card keeps packing to the width.
export const dropped = (id: string, mode: Mode, b: Box, canvasW: number, min: Size): Record<string, Box> =>
  ({ [id]: clamp(mode === 'move' ? { ...b, x: snap(b.x), y: snap(b.y) } : { ...b, w: snap(b.w), h: snap(b.h) }, canvasW, min) });

const key = (id: string) => 'wmks.canvas.' + id;

export type Saved = { box?: Box; hidden?: boolean; pinned?: boolean };
type Cards = Record<string, Saved>;

const isBox = (v: unknown): v is Box => ['x', 'y', 'w', 'h'].every(k => typeof (v as Record<string, unknown> | null)?.[k] === 'number');

export function load(id: string): Cards | null {
  try {
    const v = JSON.parse(localStorage.getItem(key(id)) ?? 'null');
    if (!v || typeof v !== 'object') return null;
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, isBox(e) ? { box: e, hidden: false, pinned: false } : e as Saved]));
  } catch { return null; }
}
export const store = (id: string, cards: Cards) => localStorage.setItem(key(id), JSON.stringify(cards));

export const GAP = 16, SCREEN = 5000, MARGIN = 24, TOP = 84;
const designed: Record<string, Box> = arrangement.cards;
const reading = Object.entries(designed).sort(([, a], [, b]) => a.x - b.x || a.y - b.y).map(([id]) => id);

type Item = Size & { id: string };
export function defaults(items: Item[]): Record<string, Box> {
  let y = TOP;
  const x = Math.max(...Object.values(designed).map(d => d.x + d.w)) + GAP;
  return Object.fromEntries(items.map(c => {
    const d = designed[c.id]; if (d) return [c.id, { x: d.x, y: d.y, w: d.w, h: d.h }];
    const b = { x, y, w: c.w, h: c.h }; y += c.h + GAP; return [c.id, b];
  }));
}

export function pack(width: number, cards: (Item & { fixed?: Box })[]): Record<string, Box> {
  const home = defaults(cards), out: Record<string, Box> = {};
  const placed: Box[] = [];
  for (const c of cards) if (c.fixed) { out[c.id] = c.fixed; placed.push(c.fixed); }
  const rest = cards.filter(c => !c.fixed);
  if (width >= SCREEN) { for (const c of rest) out[c.id] = home[c.id]; return out; }
  const pos = (id: string) => { const i = reading.indexOf(id); return i < 0 ? reading.length : i; };
  for (const c of [...rest].sort((a, b) => pos(a.id) - pos(b.id))) {
    const { w, h } = home[c.id], xs = [MARGIN, ...placed.map(p => p.x + p.w + GAP)].filter(x => x + w <= width - MARGIN);
    const fit = (x: number) => Math.max(MARGIN, ...placed.filter(p => p.x < x + w + GAP && p.x + p.w + GAP > x).map(p => p.y + p.h + GAP));
    const x = (xs.length ? xs : [MARGIN]).reduce((best, n) => fit(n) < fit(best) || (fit(n) === fit(best) && n < best) ? n : best);
    out[c.id] = { x, y: fit(x), w, h }; placed.push(out[c.id]);
  }
  return out;
}

const hiddenOf = (cards: Cards, def: string[]) => [...new Set([...def, ...Object.keys(cards)])].filter(id => cards[id]?.hidden ?? def.includes(id));

type State = {
  cid: string; cards: Cards; defHidden: string[]; hidden: string[];
  open(cid: string, defHidden: string[]): void; show(id: string): void; hide(id: string): void;
  pin(id: string, box?: Box): void; put(boxes: Record<string, Box>): void; reset(): void;
};
export const useCanvas = create<State>((set, get) => {
  const write = (cards: Cards) => { store(get().cid, cards); set({ cards, hidden: hiddenOf(cards, get().defHidden) }); };
  const patch = (id: string, p: Saved) => write({ ...get().cards, [id]: { ...get().cards[id], ...p } });
  return {
    cid: '', cards: {}, defHidden: [], hidden: [],
    open: (cid, defHidden) => { const cards = load(cid) ?? {}; set({ cid, cards, defHidden, hidden: hiddenOf(cards, defHidden) }); },
    show: id => patch(id, { hidden: false }),
    hide: id => patch(id, { hidden: true }),
    pin: (id, box) => patch(id, { pinned: !get().cards[id]?.pinned, ...(box && { box }) }),
    put: boxes => write({ ...get().cards, ...Object.fromEntries(Object.entries(boxes).map(([id, box]) => [id, { ...get().cards[id], box }])) }),
    reset: () => { localStorage.removeItem(key(get().cid)); set({ cards: {}, hidden: get().defHidden }); },
  };
});

export function centred(canvasW: number, sizes: Size[], gap: number): Box[] {
  const total = sizes.reduce((n, s) => n + s.w, 0) + gap * (sizes.length - 1);
  let x = Math.max(gap, (canvasW - total) / 2);
  return sizes.map(s => { const b = { x, y: gap, ...s }; x += s.w + gap; return b; });
}

// Horizontal room the board needs: body padding (--nb-space-5, 24) + outline offset (--nb-space-2, 8) + outline (1), both sides.
