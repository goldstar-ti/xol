// Where the help box goes: beside the control on the first side with room, never over it, always inside the view.
export type Rect = { x: number; y: number; w: number; h: number };
export type Side = 'right' | 'left' | 'below' | 'above';
export type Placed = { x: number; y: number; side: Side; w: number; h: number };

const SIDES: Side[] = ['right', 'left', 'below', 'above'];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));

// `w` and `h` come back smaller than `size` only when no side holds the whole box; the box then fills the roomiest side, so it still clears the anchor.
export function place(a: Rect, size: { w: number; h: number }, view: Rect, gap: number): Placed {
  const room: Record<Side, number> = {
    right: view.x + view.w - (a.x + a.w) - gap, left: a.x - gap - view.x,
    below: view.y + view.h - (a.y + a.h) - gap, above: a.y - gap - view.y,
  };
  const wide = (s: Side) => s === 'right' || s === 'left';
  const fits = (s: Side) => room[s] >= (wide(s) ? size.w : size.h) && (wide(s) ? size.h <= view.h : size.w <= view.w);
  const side = SIDES.find(fits) ?? SIDES.reduce((best, s) => room[s] > room[best] ? s : best);
  const w = Math.min(size.w, wide(side) ? Math.max(0, room[side]) : view.w), h = Math.min(size.h, wide(side) ? view.h : Math.max(0, room[side]));
  const x = side === 'right' ? a.x + a.w + gap : side === 'left' ? a.x - gap - w : a.x + a.w / 2 - w / 2;
  const y = side === 'below' ? a.y + a.h + gap : side === 'above' ? a.y - gap - h : a.y + a.h / 2 - h / 2;
  return { side, w, h, x: clamp(x, view.x, view.x + view.w - w), y: clamp(y, view.y, view.y + view.h - h) };
}

// Whether any part of the anchor is still inside the view.
export const visible = (a: Rect, view: Rect) => a.x < view.x + view.w && view.x < a.x + a.w && a.y < view.y + view.h && view.y < a.y + a.h;
