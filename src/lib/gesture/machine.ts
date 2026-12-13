// step(state, event) -> { state, out[] }. Stage 1 is tap.ts, stage 2 is the popup. P8.8 adds flicks, hold and repeat, and multitap here.
import { openPopup, popupItems, slide } from './popup';
import { tap, typeOut } from './tap';
import type { Cfg, Ev, Out, Result, Shift, State } from './types';

const rule = (id: string): Out => ({ k: 'rule', id });
const closed: Out = { k: 'popup', open: false, items: [], selected: -1, rects: [] };

export const start = (cfg: Cfg, shift: Shift = 'off'): State => ({ cfg, shift, phase: 'idle', t0: 0, at: { x: 0, y: 0 }, hold: null, items: [] });

function tick(s: State, t: number): Result {
  if (s.phase !== 'down' || t - s.t0 < s.cfg.delayMs) return { state: s, out: [] };
  const items = popupItems(s.cfg.key);
  if (!items.length) return { state: s, out: [] };
  const hold = { ...openPopup(s.cfg, items), anchor: s.at };
  return { state: { ...s, phase: 'popup', hold, items }, out: [{ k: 'popup', open: true, items, selected: 0, rects: hold.rects }, rule('long-press-delay'), rule('popup-first'), rule('popup-rows'), rule('popup-values'), ...(s.cfg.columns ? [] : [rule('popup-auto')]), ...(s.cfg.key.actionAlternates?.length ? [rule('popup-order')] : [])] };
}

function release(s: State): Result {
  const item = s.items[s.hold!.selected], idle = { ...s, phase: 'idle' as const, hold: null, items: [] };
  if (!item) return { state: idle, out: [closed, rule('popup-away')] };
  const rules = [s.hold!.selected === 0 && !s.hold!.steering ? 'popup-rest' : 'popup-pick'];
  const r = item.text != null ? typeOut(idle, item.text, rules) : { state: idle, out: [{ k: 'action', type: item.action?.type ?? '', extras: item.action ?? {} } as Out, ...rules.map(rule)] };
  return { state: r.state, out: [closed, ...r.out] };
}

export function step(s: State, e: Ev): Result {
  if (e.k === 'down') return { state: { ...s, phase: 'down', t0: e.t, at: { x: e.x, y: e.y }, hold: null, items: [] }, out: [] };
  if (e.k === 'cancel') return { state: { ...s, phase: 'idle', hold: null, items: [] }, out: s.phase === 'popup' ? [closed] : [] };
  if (e.k === 'tick') return tick(s, e.t);
  if (s.phase === 'idle') return { state: s, out: [] };
  if (e.k === 'move') {
    const at = { x: e.x, y: e.y };
    if (s.phase !== 'popup') return { state: { ...s, at }, out: [] };
    const hold = slide(s.hold!, at, s.cfg);
    const why = hold.selected < 0 ? 'popup-away' : !hold.steering ? 'popup-jitter' : 'popup-step';
    return { state: { ...s, at, hold }, out: [{ k: 'popup', open: true, items: s.items, selected: hold.selected, rects: hold.rects }, rule(why)] };
  }
  const due = tick(s, e.t), cur = due.state;
  if (cur.phase === 'popup') { const r = release(cur); return { state: r.state, out: [...due.out, ...r.out] }; }
  const idle = { ...cur, phase: 'idle' as const }, r = tap(idle);
  const late = e.t - s.t0 >= s.cfg.delayMs;
  return { state: r.state, out: [...(late ? [rule('plain-hold')] : []), ...r.out] };
}
