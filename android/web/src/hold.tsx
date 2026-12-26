// Holding a part of the drawn keyboard. Keep it down and move, and the part moves or changes size under the finger. Let go without moving, and what can be done there by hand shows as buttons.
import { useState } from 'react';
import { bridge } from './bridge';
import { Icon } from './bits';
import { num, ROW, view } from './core/doc';
import { dropAt, type Rect } from './core/geom';
import { addRow, at, duplicate, insertKey, move, moveRow, nudge, pick, remove, slide } from './core/ops';
import { useStore } from './core/store';
import type { Key, Layer } from './core/types';
import { actOf } from './data/demos';
import { P, setRow, valOf, type Spot } from './find';
import { editLayer, layoutNow, st, themeNow, toast, ui } from './state';

export type Target = { part: string; spot: Spot };
export type Drag = { move(x: number, y: number): void; end(moved: boolean): void };
export const BARS = ['bar', 'strip', 'chips', 'toolbox', 'clips', 'voice', 'room', 'text'];

/** A key as you would say it. */
export const nameOf = (k?: Key) => { if (!k) return 'key'; const t = (k.label ?? '').trim(); return k.action.type === 'text' ? (t || 'blank') : k.action.type === 'space' ? 'space' : actOf(k.action)?.name?.toLowerCase() ?? (t || k.action.type.replace(/_/g, ' ')); };
export const layerNow = (): Layer => { const s = st(); return view(s.doc!, layoutNow(s.doc!, s.layoutId), 'letters').layer; };
export const keyOf = (l: Layer, a?: string): Key | undefined => { if (!a) return undefined; const [r, i] = at(a); return (r < 0 ? l.numberRow : l.rows[r])?.[i]; };
export const rowName = (r?: number) => (r === undefined ? 'Row' : r < 0 ? 'Number row' : `Row ${r + 1}`);
/** What the place is called, for the title and the buttons. */
export function titleOf(part: string, spot: Spot, l: Layer, sel: string[]): string {
  const k = spot.a ? keyOf(l, sel[0]) : undefined, by = spot.by?.map(a => nameOf(keyOf(l, a)));
  if (k && ['letters', 'nums', 'comma'].includes(part)) return `The ${nameOf(k)} key`;
  return part === 'gap' && by?.length === 2 ? `Space between ${by[0]} and ${by[1]}` : part === 'ends' ? rowName(spot.row) : P[part].n;
}
const edit = (fn: (l: Layer) => string[] | void) => { st().set({ layer: 'letters' }); editLayer(fn); };
const set = (k: string, v: number) => { const r = ROW.get(k)!, [a, z, step] = r.r!; setRow(r, +Math.min(z, Math.max(a, Math.round(v / step) * step)).toFixed(3), true); };
const now = (k: string) => { const r = ROW.get(k)!, v = valOf(st().doc!, r); return typeof v === 'number' ? v : num(st().doc!, k); };
const barFixed = () => typeof themeNow(st().doc!, st().themeId).toolbarHeightDp === 'number';
const setBar = (v: number) => (barFixed() ? toast('Your theme sets this height itself.') : set('toolbar_height', v));

// ---- the buttons
type Act = { n: string; icon: string; pic?: boolean; on?: boolean; off?: boolean; run(): void };
const flip = (k: string, n: string, yes: unknown = true, no: unknown = false): Act => { const r = ROW.get(k)!, is = valOf(st().doc!, r) === yes; return { n, icon: is ? 'check' : 'plus', on: is, run: () => setRow(r, is ? no : yes, true) }; };
const newRow = (r: number): void => edit(l => { l.rows.splice(r, 0, []); const h: unknown = l.rowHeights; if (Array.isArray(h) && h.length === l.rows.length - 1) h.splice(r, 0, h[Math.min(r, h.length - 1)]); insertKey(l, r, 0); return []; });
const MORE = (): Act[] => [flip('number_row', 'Number row'), flip('arrow_row', 'Arrow keys'), flip('symbol_row_enabled', 'Symbol row'), flip('emoji_bar_mode', 'Emoji row', 'ALWAYS', 'OFF'), flip('toolbar_second_row', '2nd toolbar')];
export function acts(part: string, spot: Spot): Act[] {
  const s = st(), l = layerNow(), n = l.rows.length, full = n >= 8, sel = s.sel;
  if (spot.a) {
    if (!keyOf(l, sel[0])) return [];
    const [r, i] = at(sel[0]);
    return [{ n: 'Narrower', icon: 'minus', run: () => edit(x => nudge(x, sel, -0.25)) }, { n: 'Wider', icon: 'plus', run: () => edit(x => nudge(x, sel, 0.25)) }, { n: 'Left', icon: 'left', run: () => edit(x => slide(x, sel, -1)) }, { n: 'Right', icon: 'right', run: () => edit(x => slide(x, sel, 1)) },
      { n: 'Add before', icon: 'plus', run: () => edit(x => insertKey(x, r, i)) }, { n: 'Add after', icon: 'plus', run: () => edit(x => insertKey(x, r, i + 1)) }, { n: 'Copy', icon: 'copy', run: () => edit(x => { duplicate(x, sel); return sel; }) }, { n: 'Delete', icon: 'trash', run: () => { edit(x => { remove(x, sel); return []; }); ui().set({ quick: false }); } }];
  }
  if (part === 'gap') { const [r, i] = spot.to ?? [0, 0];
    return [{ n: 'Add a key', icon: 'plus', run: () => edit(x => { insertKey(x, r, i); return []; }) }, { n: 'Row above', icon: 'plus', off: full || r < 0, run: () => newRow(r) }, { n: 'Row below', icon: 'plus', off: full, run: () => newRow(r + 1) }, { n: 'Closer', icon: 'minus', run: () => set('key_gap_scale', now('key_gap_scale') - 0.1) }, { n: 'Further', icon: 'plus', run: () => set('key_gap_scale', now('key_gap_scale') + 0.1) }]; }
  if (part === 'ends') { const r = spot.row ?? 0, shift = (d: number) => { edit(x => { moveRow(x, r, r + d); return []; }); aim({ row: r + d, end: spot.end }); }, keys = () => (r < 0 ? l.numberRow : l.rows[r]) ?? [];
    return [{ n: 'Key at left', icon: 'plus', run: () => edit(x => { insertKey(x, r, 0); return []; }) }, { n: 'Key at right', icon: 'plus', run: () => edit(x => { insertKey(x, r, 99); return []; }) }, { n: 'Row up', icon: 'up', off: r < 1, run: () => shift(-1) }, { n: 'Row down', icon: 'dn', off: r < 0 || r >= n - 1, run: () => shift(1) },
      { n: 'Row above', icon: 'plus', off: full || r < 0, run: () => { newRow(r); aim({ row: r + 1, end: spot.end }); } }, { n: 'Row below', icon: 'plus', off: full, run: () => newRow(r + 1) }, { n: 'Make equal', icon: 'many', run: () => edit(x => { const ks = pick(x, keys().map((_, j) => `${r}:${j}`)), w = +(ks.reduce((a, k) => a + k.width, 0) / ks.length).toFixed(2); ks.forEach(k => { k.width = w; }); return []; }) },
      { n: 'Delete row', icon: 'trash', off: r >= 0 && n < 2, run: () => { if (r < 0) setRow(ROW.get('number_row')!, false, true); else edit(x => { remove(x, x.rows[r].map((_, j) => `${r}:${j}`)); return []; }); ui().set({ quick: false }); } }]; }
  if (part === 'under') return [{ n: 'New row', icon: 'plus', off: full, run: () => edit(x => { addRow(x); return []; }) }, ...MORE().slice(1, 2), { n: 'Less space', icon: 'minus', run: () => set('bottom_padding', now('bottom_padding') - 4) }, { n: 'More space', icon: 'plus', run: () => set('bottom_padding', now('bottom_padding') + 4) }];
  if (BARS.includes(part)) return [{ n: 'Shorter', icon: 'minus', run: () => setBar(now('toolbar_height') - 4) }, { n: 'Taller', icon: 'plus', run: () => setBar(now('toolbar_height') + 4) }, ...MORE()];
  return part === 'rows' || part === 'size' ? MORE() : [];
}
// The options above follow the part, so what the buttons act on follows it too.
let aim: (s: Spot) => void = () => {};
export const onAim = (f: (s: Spot) => void) => { aim = f; };
export function Acts({ part, spot }: { part: string; spot: Spot }) {
  useStore(s => s.doc); useStore(s => s.sel);
  const list = acts(part, spot); if (!list.length) return null;
  return <div className="doit" role="group" aria-label="Do it here">{list.map(a => <button key={a.n} disabled={a.off} aria-pressed={a.on} onClick={() => { bridge.buzz(); a.run(); }}><Icon id={a.icon} s={17} />{a.n}</button>)}</div>;
}
/** The buttons after a hold, on the half of the keyboard the finger isn't on. */
export function Quick({ part, spot, low }: Target & { low: boolean }) {
  const sel = useStore(s => s.sel); useStore(s => s.doc);
  const how = spot.a ? 'Hold and drag to move it' : part === 'gap' ? 'Hold and drag to change the space' : part === 'ends' ? 'Hold and drag up or down to move it, or in to narrow the keyboard' : part === 'under' || BARS.includes(part) && part !== 'text' ? 'Hold and drag up or down to size it' : 'Add to your keyboard';
  return <div className={`quick ${low ? 'up' : 'dn'}`}><header><b>{titleOf(part, spot, layerNow(), sel)}</b><span>{how}</span><button aria-label="Close these" onClick={() => ui().set({ quick: false })}><Icon id="close" s={20} /></button></header><Acts part={part} spot={spot} /></div>;
}

// ---- the drag
type Board = { rects: Rect[]; H: number; W: number; at(x: number, y: number): { x: number; y: number } };
export type Held = { lift?: { x: number; y: number }; row?: number; note?: string } | null;
export function useHold(b: Board) {
  const [held, setHeld] = useState<Held>(null);
  const start = (t: Target, cx: number, cy: number): Drag => {
    const s = st(), { part, spot } = t, p0 = b.at(cx, cy), key = spot.a, base = { bar: now('toolbar_height'), foot: num(s.doc!, 'bottom_padding'), col: now('key_gap_column_scale'), row: now('key_gap_row_scale'), wide: now('keyboard_width_percent') };
    let way = '', to = spot.row ?? 0;
    ui().set({ quick: false }); setHeld(key ? { lift: p0 } : { note: 'Move, or let go' }); if (!key) s.beginDrag();
    const pc = (v: number) => `${Math.round(v * 100)}%`;
    return {
      move(x, y) {
        // How far on the screen, since the keyboard itself moves while its height changes.
        const p = b.at(x, y), dx = x - cx, dy = y - cy;
        if (key) { setHeld({ lift: p }); ui().set({ drop: dropAt(b.rects, b.H, p.x, p.y) }); return; }
        way ||= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (part === 'gap') { const k = way === 'x' ? 'key_gap_column_scale' : 'key_gap_row_scale'; set(k, (way === 'x' ? base.col : base.row) + (way === 'x' ? dx : -dy) / 60); setHeld({ note: `${ROW.get(k)!.n} ${pc(now(k))}` }); }
        else if (part === 'ends' && way === 'x') { set('keyboard_width_percent', base.wide - ((spot.end === 'right' ? -dx : dx) * 200) / b.W); setHeld({ note: `Keyboard width ${now('keyboard_width_percent')}%` }); }
        else if (part === 'ends') { if (to < 0 && (spot.row ?? 0) < 0) return setHeld({ note: 'The number row stays on top' }); const last = Math.max(...b.rects.map(k => k.r)); to = Math.min(last, Math.max(0, dropAt(b.rects, b.H, p.x, Math.min(p.y, b.H))[0])); setHeld({ row: to, note: `${rowName(spot.row)} to row ${to + 1}` }); }
        else if (part === 'under') { set('bottom_padding', base.foot - dy / 2); setHeld({ note: `Bottom padding ${now('bottom_padding')} dp` }); }
        else if (BARS.includes(part) && part !== 'text') { if (barFixed()) return setHeld({ note: 'Your theme sets this height' }); set('toolbar_height', base.bar - dy / 2); setHeld({ note: `Toolbar height ${now('toolbar_height')} dp` }); }
      },
      end(moved) {
        setHeld(null);
        if (key) { const drop = ui().drop; ui().set({ drop: null }); if (moved && drop) edit(l => move(l, useStore.getState().sel, drop[0], drop[1])); }
        else { if (moved && part === 'ends' && way === 'y' && to !== spot.row && (spot.row ?? -1) >= 0) { s.endDrag(); edit(l => { moveRow(l, spot.row!, to); return []; }); aim({ row: to, end: spot.end }); } else s.endDrag(); }
        if (!moved) ui().set({ quick: true });
      },
    };
  };
  return { held, start };
}
