import arrangement from './arrangement.json';
import { clamp, snap, type Box, type Size } from './box';

export const GAP = 16, SCREEN = 5000, MARGIN = 24, TOP = 84;
// arrangement.json owns each card's column (x), width, height and place in its column. The y is derived: a card sits
// GAP below the lowest card above it that it overlaps sideways, so a card can grow without hand-moving the ones below.
export function stack(cards: Record<string, Box>): Record<string, Box> {
  const placed: Box[] = [];
  return Object.fromEntries(Object.entries(cards).sort(([, a], [, b]) => a.y - b.y || a.x - b.x).map(([id, c]) => {
    const y = Math.max(TOP, ...placed.filter(p => p.x < c.x + c.w && c.x < p.x + p.w).map(p => p.y + p.h + GAP));
    const b = { x: c.x, y, w: c.w, h: c.h }; placed.push(b); return [id, b];
  }));
}
const designed = stack(arrangement.cards);
const reading = Object.entries(designed).sort(([, a], [, b]) => a.x - b.x || a.y - b.y).map(([id]) => id);

type Item = Size & { id: string; size?: Size; extra?: number };
export function defaults(items: Item[]): Record<string, Box> {
  let y = TOP;
  const x = Math.max(...Object.values(designed).map(d => d.x + d.w)) + GAP;
  return Object.fromEntries(items.map(c => {
    const d = designed[c.id]; if (d) return [c.id, { x: d.x, y: d.y, w: d.w, h: d.h }];
    const b = { x, y, w: c.w, h: c.h }; y += c.h + GAP; return [c.id, b];
  }));
}

const near = (a: Box, b: Box) => a.x < b.x + b.w + GAP && b.x < a.x + a.w + GAP && a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP;
const across = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w;
// The lowest y at or below `from` where the box keeps GAP clear of every placed box, so it can use holes above fixed cards.
export function free(x: number, w: number, h: number, placed: Box[], from: number): number {
  const ys = [from, ...placed.map(p => p.y + p.h + GAP).filter(y => y > from)].sort((a, b) => a - b);
  return ys.find(y => !placed.some(p => near({ x, y, w, h }, p))) ?? from;
}

export function pack(width: number, cards: (Item & { fixed?: Box })[]): Record<string, Box> {
  const home = defaults(cards), out: Record<string, Box> = {}, placed: Box[] = [];
  for (const c of cards) home[c.id].h += c.extra ?? 0;   // a card's own extra (its advice line) joins its home height, never a saved size or a fixed box
  const put = (id: string, b: Box) => { out[id] = b; placed.push(b); };
  // At the designed width every designed card keeps its column and order, resting under the cards above it, so a
  // hidden or moved card leaves no hole, and it steps down past a fixed card. A card the arrangement has no spot for packs into the room left over.
  // Wider than the designed screen plus one more column (zoomed out), the room is packed instead, so it fills.
  const room = SCREEN + Math.min(...cards.map(c => home[c.id].w)) + GAP;
  const atHome = (c: Item) => width >= SCREEN && width < room && !!designed[c.id] && !c.size;
  for (const c of cards) if (c.fixed) put(c.id, c.fixed);
  const homed = cards.filter(c => !c.fixed && atHome(c)).sort((a, b) => designed[a.id].y - designed[b.id].y || designed[a.id].x - designed[b.id].x);
  const stacked: Box[] = [];
  for (const c of homed) {
    const { x, w, h } = home[c.id], top = Math.max(TOP, ...stacked.filter(p => across(p, home[c.id])).map(p => p.y + p.h + GAP));
    const b = { x, y: free(x, w, h, placed, top), w, h }; put(c.id, b); stacked.push(b);
  }
  const pos = (id: string) => { const i = reading.indexOf(id); return i < 0 ? reading.length : i; };
  for (const c of cards.filter(c => !c.fixed && !atHome(c)).sort((a, b) => pos(a.id) - pos(b.id))) {
    const { w, h } = c.size ?? home[c.id], xs = [MARGIN, ...placed.map(p => p.x + p.w + GAP)].filter(x => x + w <= width - MARGIN);
    const slots = (xs.length ? xs : [MARGIN]).map(x => ({ x, y: free(x, w, h, placed, MARGIN) }));
    const s = slots.reduce((best, n) => n.y < best.y || (n.y === best.y && n.x < best.x) ? n : best);
    put(c.id, { x: s.x, y: s.y, w, h });
  }
  return out;
}

const SNAP = 24;
// A dropped card's left or right edge snaps to a nearby card edge (or that edge plus a gap), the nearest first.
const edgeSnap = (b: Box, others: Box[]): number => {
  const d = others.flatMap(p => [p.x - b.x, p.x + p.w + GAP - b.x, p.x + p.w - (b.x + b.w), p.x - GAP - (b.x + b.w)]);
  return d.reduce((best, n) => Math.abs(n) < Math.abs(best) ? n : best, SNAP + 1);
};

// A pointer drop rests GAP under the lowest card above it (one whose middle is above the drop's top), or at `top`,
// then steps down past any fixed card it would cover. Arrow-key moves skip this, so a nudge stays exact.
export function rest(b: Box, others: Box[], fixed: Box[], top: number): Box {
  const above = others.filter(p => across(p, b) && p.y + p.h / 2 < b.y);
  return { ...b, y: free(b.x, b.w, b.h, fixed, Math.max(top, ...above.map(p => p.y + p.h + GAP))) };
}

// What a pointer drop saves: the one card, edge-snapped, then rested. `others` are the other laid cards.
export function settle(id: string, b: Box, others: Box[], fixed: Box[], canvasW: number, min: Size): Record<string, Box> {
  const x = snap(b.x), s = edgeSnap({ ...b, x }, others), top = Math.max(MARGIN, others.length ? Math.min(...others.map(p => p.y)) : 0);
  return { [id]: clamp(rest({ ...b, x: Math.abs(s) <= SNAP ? x + s : x, y: snap(b.y) }, others, fixed, top), canvasW, min) };
}
