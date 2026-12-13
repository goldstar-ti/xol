import { toApp } from '../../lib/display';
// Try the one key the wizard is editing, large, with the phone's rules for taps, long presses, flicks, holds and multitap. Edits to the key show at once.
import { useEffect, useRef, useState } from 'react';
import { start, step } from '../../lib/gesture/machine';
import { RATES } from '../../lib/gesture/hold';
import { HALF_KEY_DP } from '../../lib/gesture/flick';
import type { Cfg, Ev, Out, Rect, Shift, State } from '../../lib/gesture/types';
import { CAPS_LOCK_MS, shown } from '../../lib/gesture/tap';
import { read } from '../../lib/preview';
import { NoKey, useTarget } from './key/useTarget';
import { label } from '../Field';
import { armRows, TryLog, type Line } from './TryLog';

const CELL = { w: 52, h: 44 }, STEER = 12, SLOP = 24, SHIFTS: [Shift, string][] = [['off', 'Shift off'], ['on', 'Shift on'], ['lock', 'Caps lock']];
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-CELL.w, 0], ArrowRight: [CELL.w, 0], ArrowUp: [0, -CELL.h], ArrowDown: [0, CELL.h] };
const say = (o: Out) => o.k === 'type' ? `types "${o.text}"` : o.k === 'shift' ? `shift is ${o.state}` : o.k === 'action' ? `runs the ${o.type} action (described, not performed)`
  : o.k === 'popup' ? (o.open ? `popup open, entry ${o.selected < 0 ? 'none' : o.selected + 1} chosen of ${o.items.length}` : 'popup closed')
  : o.k === 'flick' ? (o.dir ? `pulling towards ${label(o.dir).toLowerCase()}${o.returned ? ', and back past halfway' : ''}` : 'back at the centre')
  : o.k === 'repeat' ? `repeat ${o.n}` : o.k === 'multitap' ? `multitap entry ${o.step + 1} of ${o.of}` : '';
const SETTINGS = { start: 'key_repeat_start_delay', delete: 'key_repeat_delete', space: 'key_repeat_space', custom: 'key_repeat_custom', edit: 'text_edit_repeat_ms' };

export function TryKey() {
  const t = useTarget(), key = t.key, doc = t.s.doc ?? { settings: {} }, delay = read(doc, 'long_press_delay'), flickAt = read(doc, 'flick_distance_dp'), tapAt = read(doc, 'multitap_timeout_ms'), capsAt = read(doc, 'shift_caps_lock_ms'), run = useRef<State | null>(null), t0 = useRef(0);
  const [view, setView] = useState({ shift: 'off' as Shift, pressed: false }), [pop, setPop] = useState<{ items: { label: string }[]; selected: number; rects: Rect[] } | null>(null);
  const [text, setText] = useState(''), [status, setStatus] = useState(''), [live, setLive] = useState<{ dir: string | null; returned: boolean }>({ dir: null, returned: false }), [log, setLog] = useState<Line[]>([]), [used, setUsed] = useState<string[]>([]);
  const cfg = (): Cfg => ({ key: key!, delayMs: Number(delay.value), steerDp: STEER, slopDp: SLOP, w: CELL.w, h: CELL.h, columns: key!.alternateColumns ?? 0,
    capsLockMs: Number(capsAt.value ?? CAPS_LOCK_MS), flickDp: Number(flickAt.value ?? HALF_KEY_DP), multitapMs: Number(tapAt.value ?? 1000), rates: Object.fromEntries(Object.entries(SETTINGS).flatMap(([k, f]) => read(doc, f).value == null ? [] : [[k, Number(read(doc, f).value)]])) });
  const state = () => ({ ...(run.current ?? start(cfg())), cfg: cfg() });

  function send(e: Ev, now = performance.now()) {
    const r = step(state(), e.k === 'down' || e.k === 'move' ? { ...e, t: now } : e);
    run.current = r.state;
    if (e.k === 'down') { t0.current = now; setUsed([]); setStatus(''); }
    const at = Math.round(now - t0.current), words = r.out.map(say).filter(Boolean), ids = r.out.flatMap(o => o.k === 'rule' ? [o.id] : []);
    if (e.k !== 'tick' && e.k !== 'move') setLog(l => [...l, { t: at, text: e.k === 'down' ? 'finger down' : e.k === 'up' ? 'finger up' : e.k === 'other' ? 'another key pressed, so a multitap run ends' : 'cancelled' }]);
    if (words.length) setLog(l => [...l, ...words.map(w => ({ t: at, text: w }))]);
    if (ids.length) setUsed(u => [...u, ...ids.filter(i => !u.includes(i))]);
    for (const o of r.out) {
      if (o.k === 'type') setText(x => o.replaces && x.endsWith(o.replaces) ? x.slice(0, -o.replaces.length) + o.text : x + o.text);
      else if (o.k === 'popup') setPop(o.open ? o : null);
      else if (o.k === 'flick') setLive(o);
      else if (o.k === 'repeat') setStatus(`Held: repeated ${o.n} times.`);
      else if (o.k === 'multitap') setStatus(`Multitap: entry ${o.step + 1} of ${o.of}.`);
    }
    setView({ shift: r.state.shift, pressed: r.state.phase !== 'idle' });
  }
  useEffect(() => {
    if (!view.pressed) return;
    const id = setInterval(() => send({ k: 'tick', t: performance.now() }), 25);
    return () => clearInterval(id);
  });

  if (!key) return <NoKey />;
  // A share of the key's own box, so a press on the label inside it and the display zoom both measure the same.
  const local = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); return { x: toApp(e.clientX - r.left) / toApp(r.width) * CELL.w, y: toApp(e.clientY - r.top) / toApp(r.height) * CELL.h }; };
  const rows = pop ? Math.max(0, ...pop.rects.map(r => Math.round(-r.t / CELL.h))) : 0;
  const keys = (e: React.KeyboardEvent) => {
    const now = performance.now(), { phase, at } = state();
    if (e.key === ' ' && !e.repeat && phase === 'idle') send({ k: 'down', x: CELL.w / 2, y: CELL.h / 2, t: now });
    else if (e.key === 'Enter' && phase === 'idle') { send({ k: 'down', x: CELL.w / 2, y: CELL.h / 2, t: now }); send({ k: 'up', t: now }); }
    else if (e.key === 'Enter') send({ k: 'up', t: now });
    else if (KEYS[e.key] && phase !== 'idle') {
      const jump = (cfg().flickDp ?? HALF_KEY_DP) + 10, [dx, dy] = KEYS[e.key];
      send({ k: 'move', x: at.x + (e.shiftKey ? Math.sign(dx) * jump : dx), y: at.y + (e.shiftKey ? Math.sign(dy) * jump : dy), t: now });
    }
    else return;
    e.preventDefault();
  };
  const sk = view.shift, arms = armRows(key, sk, live);
  return <div className="xo-try">
    <p>Press the key with the mouse or finger, or use the keyboard: Space presses it, hold Space for a long press, the arrow keys slide, and Enter lets go. Shift and an arrow key moves the finger one flick out, so Shift and Up flicks up and Shift and Down then brings it back.</p>
    <div className="xo-cluster" role="group" aria-label="Shift">{SHIFTS.map(([id, name]) =>
      <button key={id} className="wb-btn" aria-pressed={sk === id} onClick={() => { run.current = { ...state(), shift: id }; setView(v => ({ ...v, shift: id })); }}>{name}</button>)}
      <button className="wb-btn" disabled={!key.multitap?.length} onClick={() => send({ k: 'other' })}>Press another key</button></div>
    <div className="xo-try-arms">
      {arms.map(a => <span key={a.dir} className="xo-try-arm" data-dir={a.dir} data-on={a.live || undefined} aria-hidden="true">{a.types}</span>)}
    <div className="xo-try-stage" style={{ '--xo-try-rows': rows } as React.CSSProperties}>
      {pop && <div className="xo-try-pop" aria-hidden="true">{pop.items.map((it, i) => <span key={i} className="wb-key xo-try-item" data-on={i === pop.selected || undefined} style={{ ...t.look,
        left: `${pop.rects[i].l / CELL.w * 100}%`, top: `${pop.rects[i].t / CELL.h * 100}%` }}>{it.label}</span>)}</div>}
      <button className="wb-key xo-try-key" data-draw aria-label="The key to try" style={t.look} onKeyDown={keys} onKeyUp={e => { if (e.key === ' ' && state().phase === 'down') send({ k: 'up', t: performance.now() }); }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus(); send({ k: 'down', ...local(e), t: 0 }); }}
        onPointerMove={e => view.pressed && send({ k: 'move', ...local(e), t: 0 })} onPointerUp={() => send({ k: 'up', t: performance.now() })} onPointerCancel={() => send({ k: 'cancel' })}>{shown(key, sk)}</button>
    </div>
    </div>
    {status && <p className="wb-note" aria-live="polite">{status}</p>}
    <TryLog text={text} log={log} used={used} arms={arms} onClear={() => { setText(''); setLog([]); setStatus(''); }}
      values={[['Long press delay', `${delay.value} ms (${delay.from === 'yours' ? 'from your file' : 'the default'})`], ['Alternate columns', String(cfg().columns || 'automatic')], ['Steering distance and reach', `${STEER} dp and ${SLOP} dp`],
        ['Flick distance', `${cfg().flickDp} dp (${flickAt.from === 'yours' ? 'from your file' : 'the default'})`], ['Caps lock interval', `${cfg().capsLockMs} ms (${capsAt.from === 'yours' ? 'from your file' : 'the default'})`], ['Multitap timeout', `${cfg().multitapMs} ms (${tapAt.from === 'yours' ? 'from your file' : 'the default'})`],
        ['Repeat delay and rate', `${cfg().rates?.start ?? RATES.start} ms, then every ${cfg().rates?.custom ?? RATES.custom} ms, or ${RATES.delete} ms for delete and ${RATES.space} ms for space`]]} />
  </div>;
}
