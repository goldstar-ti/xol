import { create } from 'zustand';
import type { Box, Size } from './box';

export * from './box';
export * from './pack';
export { fitSize } from './fitsize';

const key = (id: string) => 'wmks.canvas.' + id;

export type Saved = { box?: Box; hidden?: boolean; pinned?: boolean; size?: Size };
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

const hiddenOf = (cards: Cards, def: string[]) => [...new Set([...def, ...Object.keys(cards)])].filter(id => cards[id]?.hidden ?? def.includes(id));

type State = {
  cid: string; cards: Cards; defHidden: string[]; hidden: string[];
  open(cid: string, defHidden: string[]): void; show(id: string): void; hide(id: string): void;
  pin(id: string, box?: Box): void; put(boxes: Record<string, Box>): void; reset(): void;
  fit(id: string, size: Size, at: Box): void; tidy(sizes: Record<string, Size>): void;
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
    fit: (id, size, at) => patch(id, { box: { ...(get().cards[id]?.box ?? at), ...size } }),
    tidy: sizes => write({ ...get().cards, ...Object.fromEntries(Object.entries(sizes).filter(([id]) => !get().cards[id]?.pinned && !get().hidden.includes(id)).map(([id, size]) => [id, { ...get().cards[id], box: undefined, size }])) }),
    reset: () => { localStorage.removeItem(key(get().cid)); set({ cards: {}, hidden: get().defHidden }); },
  };
});

export function centred(canvasW: number, sizes: Size[], gap: number): Box[] {
  const total = sizes.reduce((n, s) => n + s.w, 0) + gap * (sizes.length - 1);
  let x = Math.max(gap, (canvasW - total) / 2);
  return sizes.map(s => { const b = { x, y: gap, ...s }; x += s.w + gap; return b; });
}
