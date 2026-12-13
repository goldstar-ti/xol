export type Box = { x: number; y: number; w: number; h: number };
export type Size = { w: number; h: number };

export const STEP = 8;
export const snap = (n: number) => Math.round(n / STEP) * STEP;
export type Mode = 'move' | 'size' | 'left';
// The height that shows a card's whole content: rounded up to the grid so nothing is cut, and no taller than the room on screen.
export const fitHeight = (natural: number, room: number, min: number) => Math.max(min, Math.min(Math.ceil(natural / STEP) * STEP, Math.floor(room / STEP) * STEP));
export const shift = (b: Box, mode: Mode, dx: number, dy: number): Box =>
  mode === 'move' ? { ...b, x: b.x + dx, y: b.y + dy } : mode === 'size' ? { ...b, w: b.w + dx, h: b.h + dy } : { ...b, x: b.x + dx, w: b.w - dx, h: b.h + dy };

// The move grip sits at the left end of the title bar, so a card never starts left of the canvas, and keeps
// REACH px inside its right edge. The left bound wins when the canvas is narrower than REACH.
export const REACH = 64;
export const clamp = (b: Box, canvasW: number, min: Size): Box => {
  const w = Math.max(min.w, b.w), h = Math.max(min.h, b.h);
  return { x: Math.max(0, Math.min(b.x, canvasW - REACH)), y: Math.max(0, b.y), w, h };
};

// What a drag or an arrow key saves: the one card, snapped. Every other card keeps packing to the width.
// The left grip keeps the right edge fixed.
export const dropped = (id: string, mode: Mode, b: Box, canvasW: number, min: Size): Record<string, Box> => {
  if (mode === 'left') {
    const r = b.x + b.w, x = Math.max(0, Math.min(snap(b.x), r - min.w));
    return { [id]: clamp({ x, y: b.y, w: r - x, h: snap(b.h) }, canvasW, min) };
  }
  return { [id]: clamp(mode === 'move' ? { ...b, x: snap(b.x), y: snap(b.y) } : { ...b, w: snap(b.w), h: snap(b.h) }, canvasW, min) };
};
