import { toApp } from '../../lib/display';
// Try the one key the wizard is editing, large, with the phone's rules for taps and long presses. Edits to the key show at once.
import { useEffect, useRef, useState } from 'react';
import { start, step } from '../../lib/gesture/machine';
import type { Cfg, Ev, Out, Rect, Shift, State } from '../../lib/gesture/types';
import { shown } from '../../lib/gesture/tap';
import { read } from '../../lib/preview';
import { NoKey, useTarget } from './key/useTarget';
import { TryLog, type Line } from './TryLog';

const CELL = { w: 52, h: 44 }, STEER = 12, SLOP = 24, SHIFTS: [Shift, string][] = [['off', 'Shift off'], ['on', 'Shift on'], ['lock', 'Caps lock']];
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-CELL.w, 0], ArrowRight: [CELL.w, 0], ArrowUp: [0, -CELL.h], ArrowDown: [0, CELL.h] };
const say = (o: Out) => o.k === 'type' ? `types "${o.text}"` : o.k === 'shift' ? `shift is ${o.state}` : o.k === 'action' ? `runs the ${o.type} action (described, not performed)`
  : o.k === 'popup' ? (o.open ? `popup open, entry ${o.selected < 0 ? 'none' : o.selected + 1} chosen of ${o.items.length}` : 'popup closed') : '';

export function TryKey() {
  const t = useTarget(), key = t.key, delay = read(t.s.doc ?? { settings: {} }, 'long_press_delay'), run = useRef<State | null>(null), t0 = useRef(0);
  const [view, setView] = useState({ shift: 'off' as Shift, pressed: false }), [pop, setPop] = useState<{ items: { label: string }[]; selected: number; rects: Rect[] } | null>(null);
  const [text, setText] = useState(''), [log, setLog] = useState<Line[]>([]), [used, setUsed] = useState<string[]>([]);
  const cfg = (): Cfg => ({ key: key!, delayMs: Number(delay.value), steerDp: STEER, slopDp: SLOP, w: CELL.w, h: CELL.h, columns: key!.alternateColumns ?? 0 });
  const state = () => ({ ...(run.current ?? start(cfg())), cfg: cfg() });

  function send(e: Ev, now = performance.now()) {
    const r = step(state(), e.k === 'down' ? { ...e, t: now } : e);
    run.current = r.state;
    if (e.k === 'down') { t0.current = now; setUsed([]); }
    const at = Math.round(now - t0.current), words = r.out.map(say).filter(Boolean), ids = r.out.flatMap(o => o.k === 'rule' ? [o.id] : []);
    if (e.k !== 'tick' && e.k !== 'move') setLog(l => [...l, { t: at, text: e.k === 'down' ? 'finger down' : e.k === 'up' ? 'finger up' : 'cancelled' }]);
    if (words.length) setLog(l => [...l, ...words.map(w => ({ t: at, text: w }))]);
    if (ids.length) setUsed(u => [...u, ...ids.filter(i => !u.includes(i))]);
    const typed = r.out.flatMap(o => o.k === 'type' ? [o.text] : []).join('');
    if (typed) setText(x => x + typed);
    for (const o of r.out) if (o.k === 'popup') setPop(o.open ? o : null);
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
    else if (KEYS[e.key] && phase !== 'idle') send({ k: 'move', x: at.x + KEYS[e.key][0], y: at.y + KEYS[e.key][1], t: now });
    else return;
    e.preventDefault();
  };
  const sk = view.shift;
  return <div className="xo-try">
    <p>Press the key with the mouse or finger, or use the keyboard: Space presses it, hold Space for a long press, the arrow keys slide, and Enter lets go.</p>
    <div className="xo-cluster" role="group" aria-label="Shift">{SHIFTS.map(([id, name]) =>
      <button key={id} className="wb-btn" aria-pressed={sk === id} onClick={() => { run.current = { ...state(), shift: id }; setView(v => ({ ...v, shift: id })); }}>{name}</button>)}</div>
    <div className="xo-try-stage" style={{ '--xo-try-rows': rows } as React.CSSProperties}>
      {pop && <div className="xo-try-pop" aria-hidden="true">{pop.items.map((it, i) => <span key={i} className="wb-key xo-try-item" data-on={i === pop.selected || undefined} style={{ ...t.look,
        left: `${pop.rects[i].l / CELL.w * 100}%`, top: `${pop.rects[i].t / CELL.h * 100}%` }}>{it.label}</span>)}</div>}
      <button className="wb-key xo-try-key" data-draw aria-label="The key to try" style={t.look} onKeyDown={keys} onKeyUp={e => { if (e.key === ' ' && state().phase === 'down') send({ k: 'up', t: performance.now() }); }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus(); send({ k: 'down', ...local(e), t: 0 }); }}
        onPointerMove={e => view.pressed && send({ k: 'move', ...local(e), t: 0 })} onPointerUp={() => send({ k: 'up', t: performance.now() })} onPointerCancel={() => send({ k: 'cancel' })}>{shown(key, sk)}</button>
    </div>
    <TryLog text={text} log={log} used={used} onClear={() => { setText(''); setLog([]); }}
      values={[['Long press delay', `${delay.value} ms (${delay.from === 'yours' ? 'from your file' : 'the default'})`], ['Alternate columns', String(cfg().columns || 'automatic')], ['Steering distance and reach', `${STEER} dp and ${SLOP} dp`]]} />
  </div>;
}
