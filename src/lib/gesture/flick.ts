// Flicks as the phone judges them: which arm a stroke pulls towards, whether a stroke is a flick at all, and whether it is a flick or a glided word.
// Ported from FlickResolve.kt, FlickLimits.kt, HintFlick.kt and FlickGlide.kt (feature/ime). Distances are dp, bearings are degrees with up at 0, clockwise.
import { DIRECTIONS } from '../../schema/key.fields';
import type { Key } from '../types';
import type { Pt, Rect, Stamp } from './types';

export const COMPASS: Record<string, number> = { up: 0, up_right: 45, right: 90, down_right: 135, down: 180, down_left: 225, left: 270, up_left: 315 };
const DEG = 180 / Math.PI, CONE = 67.5, HINT_CONE = 30, DETOUR = 1.4, MIN_HEIGHTS = 0.5, MAX_HEIGHTS = 2, MAX_MS = 250, LOOSE_CONE = 45, LOOSE_MS = 500, CLEARANCE = 20, EXACT = 30, TURN = 0.35, CORE = 0.2;
export const HALF_KEY_DP = 22;

export const bearing = (dx: number, dy: number) => { const b = Math.atan2(dx, -dy) * DEG; return b < 0 ? b + 360 : b; };
export const gap = (a: number, b: number) => { const r = Math.abs(a - b) % 360; return r > 180 ? 360 - r : r; };
const nearest = (b: number, has: (d: string) => boolean, at: (d: string) => number, max: number): string | null => {
  let best: string | null = null, least = Infinity;
  for (const d of DIRECTIONS) if (has(d)) { const g = gap(b, at(d)); if (g < least) { least = g; best = d; } }
  return least <= max ? best : null;
};

// The arm a stroke of (dx, dy) takes among the arms the key has, or null for the centre tap: inside the slop, or no arm within 67.5 degrees.
export const resolveFlick = (dx: number, dy: number, slop: number, has: (d: string) => boolean) => Math.hypot(dx, dy) < slop ? null : nearest(bearing(dx, dy), has, d => COMPASS[d], CONE);
// More than halfway back from the farthest point towards the down means the arm's shifted form.
export const flickReturned = (extreme: number, back: number) => extreme > 0 && back * back > extreme * extreme / 4;

// A corner arm points at the cell's own corner, which is 33 degrees off vertical on a key half again as tall as wide.
export function armBearing(d: string, w: number, h: number) {
  if (!d.includes('_') || w <= 0 || h <= 0) return COMPASS[d];
  const c = Math.atan2(w, h) * DEG;
  return d === 'up_right' ? c : d === 'down_right' ? 180 - c : d === 'down_left' ? 180 + c : 360 - c;
}

const takesActions = (k: Key) => k.action.type === 'space' || !k.repeatOnHold || k.action.type === 'delete' || k.action.type === 'forward_delete';
export const armOf = (k: Key, d: string): { text: string } | { act: Key } | null => {
  const a = k.flickActions?.[d];
  if (a && takesActions(k)) return { act: { label: a.label, action: a.action } as Key };
  const t = k.flick?.[d];
  return t ? { text: t } : null;
};
export const hasFlicks = (k: Key) => DIRECTIONS.some(d => armOf(k, d));
// The capital an arm's out-and-back types: its flickShift entry, else the text in capitals when that differs.
export const capitalOf = (k: Key, d: string) => {
  const a = armOf(k, d);
  if (!a || !('text' in a)) return null;
  const up = k.flickShift?.[d] || a.text.toUpperCase();
  return up !== a.text ? up as string : null;
};
export const returnOf = (k: Key, d: string): Key | null => { const r = k.flickReturn?.[d]; return armOf(k, d) && r && r.action?.type !== 'text' ? { label: r.label, action: r.action } as Key : null; };

export type Limits = { maxMs: number; cone: number; maxHeights: number };
export const GLIDE: Limits = { maxMs: MAX_MS, cone: HINT_CONE, maxHeights: MAX_HEIGHTS };
// Where no glide can start the clock follows the hold: a flick ends 20 ms before it, between 250 and 500 ms.
export const withoutGlide = (holdMs: number): Limits => ({ maxMs: Math.min(LOOSE_MS, Math.max(MAX_MS, holdMs - CLEARANCE)), cone: LOOSE_CONE, maxHeights: Infinity });
export const minTravel = (keyH: number, dist: number, floor: number) => Math.max(keyH * MIN_HEIGHTS * (dist / HALF_KEY_DP), floor);

// Whether a stroke is the short, straight, quick flick off a key, up for the capital or down for the corner hint.
export function keyFlick(pts: Stamp[], keyH: number, min: number, dir: 'up' | 'down', lim: Limits = GLIDE, lands: (x: number, y: number) => boolean = () => false): boolean {
  if (keyH <= 0 || pts.length < 2) return false;
  const a = pts[0], z = pts[pts.length - 1];
  if (z.t - a.t > lim.maxMs) return false;
  const dx = z.x - a.x, dy = dir === 'down' ? z.y - a.y : a.y - z.y;
  if (dy <= 0) return false;
  const direct = Math.hypot(dx, dy), lean = Math.atan2(Math.abs(dx), dy) * DEG;
  if (direct < min || direct > keyH * lim.maxHeights || lean > lim.cone || (lean > HINT_CONE && dy < min)) return false;
  let path = 0;
  for (let i = 1; i < pts.length; i++) path += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return path <= direct * DETOUR && !lands(z.x, z.y);
}

// Whether a point is in the core of a letter key other than `cell`: the cell inset by a fifth a side. The seams between keys belong to no key.
const same = (a: Rect, b: Rect) => a.l === b.l && a.t === b.t && a.r === b.r && a.b === b.b;
const inCore = (p: Pt, c: Rect) => { const ix = (c.r - c.l) * CORE, iy = (c.b - c.t) * CORE; return p.x >= c.l + ix && p.x <= c.r - ix && p.y >= c.t + iy && p.y <= c.b - iy; };
export function inAnotherLetterCore(p: Pt, cell: Rect, at: (x: number, y: number) => Rect | null): boolean {
  const c = at(p.x, p.y);
  return !!c && !same(c, cell) && inCore(p, c);
}

export type Verdict = 'flick' | 'word' | 'key';
export type ArbiterIn = { down: Pt; cell: Rect; has(d: string): boolean; reach: number; slop: number; keyW: number; minWordReach: number; ontoLetterGlides: boolean; at(x: number, y: number): Rect | null };
// Whether a stroke from a key with arms is a flick or a glided word. `step` is true once it can only be a glide; `lift` judges one still undecided.
export function arbiter(o: ArbiterIn) {
  const pts: Pt[] = [o.down], seen = new Set<string>([JSON.stringify(o.cell)]), w = o.cell.r - o.cell.l, h = o.cell.b - o.cell.t;
  let ext = o.down, extD = 0;
  const core = (p: Pt) => { const c = o.at(p.x, p.y); return c && inCore(p, c) ? c : null; };
  const arm = () => extD < o.slop ? null : nearest(bearing(ext.x - o.down.x, ext.y - o.down.y), o.has, d => armBearing(d, w, h), EXACT);
  const turned = () => {
    const lx = ext.x - o.down.x, ly = ext.y - o.down.y, len = Math.hypot(lx, ly);
    return len >= o.slop && pts.some(p => Math.abs((p.x - o.down.x) * ly - (p.y - o.down.y) * lx) / len > o.keyW * TURN);
  };
  const step = (p: Pt) => {
    pts.push(p);
    const d = Math.hypot(p.x - o.down.x, p.y - o.down.y);
    if (d > extD) { extD = d; ext = p; }
    const c = core(p);
    if (c) seen.add(JSON.stringify(c));
    return extD > o.reach || (seen.size >= 2 && (arm() == null || turned()));
  };
  const lift = (p: Pt): Verdict => {
    step(p);
    const c = core(p);
    if (arm()) return o.ontoLetterGlides && c && JSON.stringify(c) !== JSON.stringify(o.cell) ? 'word' : 'flick';
    return seen.size >= 2 && extD >= o.minWordReach ? 'word' : 'key';
  };
  return { step, lift };
}
