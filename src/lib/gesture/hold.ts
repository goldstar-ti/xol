// Which entry a held finger is choosing, ported from AlternatesHold in KeyboardScreen.kt (AlternatesHoldTest.kt). `origin` is where the grid sits in key space.
import type { Hold, Pt, Rect } from './types';

const ZERO: Pt = { x: 0, y: 0 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const centre = (r: Rect): Pt => ({ x: (r.l + r.r) / 2, y: (r.t + r.b) / 2 });
const inflate = (r: Rect, d: number): Rect => ({ l: r.l - d, t: r.t - d, r: r.r + d, b: r.b + d });
const has = (r: Rect, p: Pt) => p.x >= r.l && p.x <= r.r && p.y >= r.t && p.y <= r.b;

export const openHold = (cell: Rect, origin: Pt, rects: Rect[]): Hold => ({ cell, origin, rects, anchor: null, steering: false, aim: null, selected: 0 });

// The entry a finger at `local` (key coordinates) is choosing, or -1 for none. `shift` moves where the finger aims.
export function indexAt(h: Hold, local: Pt, slop: number, shift: Pt = ZERO): number {
  if (!h.rects.length) return 0;
  const finger = { x: h.cell.l + local.x, y: h.cell.t + local.y }, point = { x: finger.x + shift.x, y: finger.y + shift.y };
  let best = -1, bestD = Infinity, l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  h.rects.forEach((q, i) => {
    const e = { l: q.l + h.origin.x, t: q.t + h.origin.y, r: q.r + h.origin.x, b: q.b + h.origin.y };
    l = Math.min(l, e.l); t = Math.min(t, e.t); r = Math.max(r, e.r); b = Math.max(b, e.b);
    const dx = Math.max(e.l - point.x, 0, point.x - e.r), dy = Math.max(e.t - point.y, 0, point.y - e.b), d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  });
  if (bestD === 0 && shift.x === 0 && shift.y === 0) return best;
  const popup = { l, t, r, b }, reachable = inflate({ l: Math.min(l, h.cell.l), t: Math.min(t, h.cell.t), r: Math.max(r, h.cell.r), b: Math.max(b, h.cell.b) }, slop);
  return has(reachable, finger) || has(inflate(popup, slop), point) ? best : -1;
}

function steeringShift(h: Hold, start: Pt): Pt | null {
  const first = h.rects[0];
  if (!first || first.r - first.l <= 0) return null;
  const c = centre(first), w = first.r - first.l;
  return { x: clamp(c.x + h.origin.x - (h.cell.l + start.x), -w, w), y: c.y + h.origin.y - (h.cell.t + start.y) };
}

// The finger moved. The pre-selection survives until it has gone `steer` from where the popup found it, then it steers from where it started.
export function moveTo(h: Hold, local: Pt, slop: number, steer: number): Hold {
  const start = h.anchor ?? local;
  if (!h.steering && Math.hypot(local.x - start.x, local.y - start.y) < steer) return { ...h, anchor: start };
  const aim = h.aim ?? steeringShift(h, start), shift = aim ?? ZERO;
  return { ...h, anchor: start, steering: true, aim, selected: indexAt(h, local, slop, shift) };
}
