// step(state, event) -> { state, out[] }. Stage 1 is tap.ts, stage 2 the popup, stage 3 the flicks (flick.ts), stage 4 hold and repeat (hold.ts), stage 5 multitap (multitap.ts).
import type { Key } from '../types';
import { armOf, capitalOf, flickReturned, HALF_KEY_DP, hasFlicks, keyFlick, minTravel, resolveFlick, returnOf, withoutGlide } from './flick';
import { armRepeats, due, heldKey, holdRepeats, intervalOf, opensPopup, RATES, startRep } from './hold';
import { cycleOf, NO_RUN, press } from './multitap';
import { openPopup, popupItems, slide } from './popup';
import { tap, typeOut } from './tap';
import type { Ev, Flick, Out, Rates, Result, Shift, State } from './types';

const rule = (id: string): Out => ({ k: 'rule', id });
const closed: Out = { k: 'popup', open: false, items: [], selected: -1, rects: [] };
const NONE: Flick = { dir: null, ext: { x: 0, y: 0 }, extD: 0, returned: false };
const none = (s: State, out: Out[] = []): Result => ({ state: s, out });
const rates = (s: State): Rates => ({ ...RATES, ...s.cfg.rates });
const text = (k: Key, output: string, extra: object = {}) => ({ ...k, action: { type: 'text' }, output, shiftLabel: null, shiftText: null, ...extra }) as Key;

export const start = (cfg: State['cfg'], shift: Shift = 'off'): State => ({ cfg, shift, phase: 'idle', t0: 0, at: { x: 0, y: 0 }, hold: null, items: [], trail: [], fl: NONE, rep: null, run: NO_RUN, ran: '', now: 0, shiftAt: null });
const idle = (s: State): State => ({ ...s, phase: 'idle', hold: null, items: [], trail: [], fl: NONE, rep: null });

// A press of a key other than the one being tried, such as an arm's: the tap rules with that key in place of this one.
function pressKey(s: State, key: Key, rules: string[]): Result {
  const r = tap({ ...s, cfg: { ...s.cfg, key } });
  return { state: { ...r.state, cfg: s.cfg }, out: [...r.out, ...rules.map(rule)] };
}
const armKey = (k: Key, d: string): Key => { const a = armOf(k, d)!; return 'act' in a ? a.act : text(k, a.text, { shiftLabel: k.flickShift?.[d] ?? null }); };

function down(s: State, e: { x: number; y: number; t: number }): Result {
  const k = s.cfg.key, r = rates(s), held = heldKey(k), at = { x: e.x, y: e.y };
  const rep = held ? (armRepeats(held) ? startRep(held, e.t + s.cfg.delayMs, r.start, intervalOf(held, r, true), 'hold-action-repeat') : startRep(held, e.t + s.cfg.delayMs, Infinity, Infinity, 'hold-action'))
    : holdRepeats(k) && !opensPopup(k) ? startRep(k, e.t + r.start, intervalOf(k, r), intervalOf(k, r), 'hold-repeat') : null;
  return none({ ...s, phase: 'down', t0: e.t, at, hold: null, items: [], trail: [{ ...at, t: e.t }], fl: { ...NONE, ext: at }, rep });
}

function tick(s: State, t: number): Result {
  if (s.phase !== 'down') return none(s);
  if (s.rep) {
    const d = due(s.rep, t);
    if (!d.n) return none(s);
    let st: State = { ...s, rep: d.rep }, out: Out[] = [];
    for (let i = 0; i < d.n; i++) { const r = pressKey(st, s.rep.key, []); st = r.state; out = out.concat(r.out); }
    return none(st, [...out, ...(Number.isFinite(d.rep.ms) ? [{ k: 'repeat', n: d.rep.n } as Out] : []), rule(s.rep.why)]);
  }
  const items = popupItems(s.cfg.key);
  if (s.fl.dir || t - s.t0 < s.cfg.delayMs || !opensPopup(s.cfg.key) || !items.length) return none(s);
  const hold = { ...openPopup(s.cfg, items), anchor: s.at };
  return none({ ...s, phase: 'popup', hold, items }, [{ k: 'popup', open: true, items, selected: 0, rects: hold.rects }, rule('long-press-delay'), rule('popup-first'), rule('popup-rows'), rule('popup-values'), ...(s.cfg.columns ? [] : [rule('popup-auto')]), ...(s.cfg.key.actionAlternates?.length ? [rule('popup-order')] : [])]);
}

// The finger moved with the key down: the arm it pulls towards, the capital if it came back, and the repeat an arm may start.
function flick(s: State, e: { x: number; y: number; t: number }): Result {
  const k = s.cfg.key, from = s.trail[0], pos = { x: e.x, y: e.y }, d = Math.hypot(pos.x - from.x, pos.y - from.y), slop = s.cfg.flickDp ?? HALF_KEY_DP;
  const farther = d > s.fl.extD, ext = farther ? pos : s.fl.ext, extD = farther ? d : s.fl.extD, has = (x: string) => armOf(k, x) != null;
  const live = resolveFlick(pos.x - from.x, pos.y - from.y, slop, has), peak = resolveFlick(ext.x - from.x, ext.y - from.y, slop, has);
  const back = peak != null && !!(capitalOf(k, peak) || returnOf(k, peak)), dir = back ? peak : live;
  const returned = back && flickReturned(extD, Math.hypot(pos.x - ext.x, pos.y - ext.y)), changed = dir !== s.fl.dir || returned !== s.fl.returned;
  const arm = dir && armKey(k, dir), r = rates(s);
  const rep = dir === s.fl.dir ? s.rep : arm && armRepeats(arm) ? startRep(arm, e.t + r.start, intervalOf(arm, r, true), intervalOf(arm, r, true), 'arm-repeat') : null;
  return none({ ...s, at: pos, fl: { dir, ext, extD, returned }, rep }, changed ? [{ k: 'flick', dir, returned }] : []);
}

function release(s: State): Result {
  const item = s.items[s.hold!.selected], rest = { ...idle(s), run: NO_RUN };
  if (!item) return none(rest, [closed, rule('popup-away')]);
  const rules = [s.hold!.selected === 0 && !s.hold!.steering ? 'popup-rest' : 'popup-pick'];
  const r = item.text != null ? typeOut(rest, item.text, rules) : none(rest, [{ k: 'action', type: item.action?.type ?? '', extras: item.action ?? {} } as Out, ...rules.map(rule)]);
  return { state: r.state, out: [closed, ...r.out] };
}

// A plain tap of a key with a multitap cycle: the next entry, standing in for the last one while the run is live.
function cycle(s: State, t: number): Result {
  const k = s.cfg.key, ms = s.cfg.multitapMs ?? 1000, was = s.run.key != null, m = press(s.run, k, t, ms);
  const r = pressKey({ ...s, run: m.run }, m.run.step ? text(k, m.text) : k, ['multitap-cycle', ...(was && !m.replaces ? ['multitap-timeout'] : [])]);
  const typed = r.out.flatMap(o => o.k === 'type' ? [o.text] : []).join('');
  return { state: { ...r.state, ran: typed }, out: [...r.out.map(o => o.k === 'type' && m.replaces != null ? { ...o, replaces: s.ran } : o), { k: 'multitap', step: m.run.step, of: cycleOf(k).length }] };
}

function lift(s: State, t: number): Result {
  const k = s.cfg.key, c = s.cfg, off = s.fl.dir ? [{ k: 'flick', dir: null, returned: false } as Out] : [], rest = { ...idle(s), run: NO_RUN };
  if (s.rep?.n) return none(idle(s), off);
  const dir = s.fl.dir;
  if (dir) {
    const arm = armKey(k, dir), ret = s.fl.returned ? returnOf(k, dir) : null, cap = s.fl.returned ? capitalOf(k, dir) : null;
    const r = pressKey(rest, ret ?? (cap ? { ...arm, output: cap, shiftLabel: cap } as Key : arm), [ret ? 'flick-return-action' : cap ? 'flick-return' : 'flick-arm', ...('act' in armOf(k, dir)! ? ['flick-action'] : [])]);
    return { state: r.state, out: [...off, ...r.out] };
  }
  const h = c.h, hint = k.longPress?.[0];
  if (hint && opensPopup(k) && !Object.keys(k.flick ?? {}).length && k.action.type !== 'space' && keyFlick(s.trail, h, minTravel(h, c.flickDp ?? HALF_KEY_DP, 12), 'down', withoutGlide(c.delayMs)))
    return pressKey(rest, text(k, hint), ['hint-flick']);
  const late = t - s.t0 >= c.delayMs, r = k.action.type === 'text' && cycleOf(k).length > 1 ? cycle(idle(s), t) : pressKey({ ...idle(s), run: NO_RUN }, k, []);
  return { state: r.state, out: [...(late ? [rule('plain-hold')] : []), ...r.out] };
}

export function step(s0: State, e: Ev): Result {
  const s = 't' in e ? { ...s0, now: e.t } : s0;
  if (e.k === 'down') return down(s, e);
  if (e.k === 'cancel') return none(idle(s), [...(s.phase === 'popup' ? [closed] : []), ...(s.fl.dir ? [{ k: 'flick', dir: null, returned: false } as Out] : [])]);
  if (e.k === 'other') return none({ ...s, run: NO_RUN, shiftAt: null }, s.run.key ? [rule('multitap-end')] : []);
  if (e.k === 'tick') return tick(s, e.t);
  if (s.phase === 'idle') return none(s);
  if (e.k === 'move') {
    const at = { x: e.x, y: e.y }, moved = { ...s, at, trail: [...s.trail, { ...at, t: e.t }] };
    if (s.phase !== 'popup') return s.rep?.n || !hasFlicks(s.cfg.key) ? none(moved) : flick(moved, e);
    const hold = slide(s.hold!, at, s.cfg), why = hold.selected < 0 ? 'popup-away' : !hold.steering ? 'popup-jitter' : 'popup-step';
    return none({ ...s, at, hold }, [{ k: 'popup', open: true, items: s.items, selected: hold.selected, rects: hold.rects }, rule(why)]);
  }
  const due = tick(s, e.t);
  if (due.state.phase === 'popup') { const r = release(due.state); return { state: r.state, out: [...due.out, ...r.out] }; }
  const r = lift(due.state, e.t);
  return { state: r.state, out: [...due.out, ...r.out] };
}
