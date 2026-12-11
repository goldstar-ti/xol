export type Box = { x: number; y: number; w: number; h: number };
type Size = { w: number; h: number };

export const snap = (n: number) => Math.round(n / 8) * 8;

export const clamp = (b: Box, canvasW: number, min: Size): Box => {
  const w = Math.max(min.w, b.w), h = Math.max(min.h, b.h);
  return { x: Math.min(Math.max(b.x, -(w - 64)), canvasW - 64), y: Math.max(0, b.y), w, h };
};

const key = (id: string) => 'wmks.canvas.' + id;

export function load(id: string): Record<string, Box> | null {
  try { const v = JSON.parse(localStorage.getItem(key(id)) ?? 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; }
}
export const store = (id: string, boxes: Record<string, Box>) => localStorage.setItem(key(id), JSON.stringify(boxes));

export function centred(canvasW: number, sizes: Size[], gap: number): Box[] {
  const total = sizes.reduce((n, s) => n + s.w, 0) + gap * (sizes.length - 1);
  let x = Math.max(gap, (canvasW - total) / 2);
  return sizes.map(s => { const b = { x, y: gap, ...s }; x += s.w + gap; return b; });
}

// Horizontal room the board needs: body padding (--nb-space-5, 24) + outline offset (--nb-space-2, 8) + outline (1), both sides.
export const BOARD_INSET = 2 * (24 + 8 + 1);
