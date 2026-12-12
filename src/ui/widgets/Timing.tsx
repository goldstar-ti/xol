// Every delay on one time line, measured from the moment your finger lands. Drag a lime dot to set that delay; hold the test key to feel them pass.
import { useEffect, useRef, useState } from 'react';
import { usePreview } from '../../lib/preview';
import { Handle } from '../wb';
import { look, STATES } from './KeyStates';
import { AXIS, Axis, Lane, Readout, Stage, useField } from './kit';

type Def = { label: string; kind: 'point' | 'bar' | 'span' | 'repeat'; f: string[] };
export const MAIN: Def[] = [
  { label: 'Debounce', kind: 'point', f: ['key_debounce_ms'] },
  { label: 'Popup shown', kind: 'span', f: ['key_popup_min_duration', 'key_popup_max_duration'] },
  { label: 'Long press', kind: 'bar', f: ['long_press_delay'] },
  { label: 'Key repeat', kind: 'repeat', f: ['key_repeat_start_delay', 'key_repeat_interval'] },
  { label: 'Space hold', kind: 'point', f: ['space_hold_delay_ms'] },
  { label: 'Shift to caps lock', kind: 'bar', f: ['shift_caps_lock_ms'] },
  { label: 'Double space', kind: 'bar', f: ['double_space_window_ms'] },
  { label: 'Multitap', kind: 'bar', f: ['multitap_timeout_ms'] },
];
export const MORE: Def[] = [
  { label: 'Two-thumb pause', kind: 'point', f: ['gesture_two_thumb_pause_ms'] },
  { label: 'Two-thumb tap pause', kind: 'point', f: ['gesture_two_thumb_tap_pause_ms'] },
  { label: 'Two-thumb one letter', kind: 'point', f: ['gesture_two_thumb_one_letter_pause_ms'] },
  { label: 'Two-thumb retract', kind: 'point', f: ['gesture_two_thumb_retract_window_ms'] },
  { label: 'Toolbar hold', kind: 'point', f: ['toolbar_hold_delay'] },
  { label: 'Text edit repeat', kind: 'bar', f: ['text_edit_repeat_ms'] },
  { label: 'Globe typing guard', kind: 'point', f: ['globe_typing_guard_ms'] },
  { label: 'Handwriting commit', kind: 'bar', f: ['handwriting_commit_delay'] },
];
export const FIELDS = [...MAIN, ...MORE].flatMap(l => l.f);

export const lit = (elapsed: number | null, at: number) => elapsed != null && elapsed >= at;
export const ticks = (start: number, every: number) => Array.from({ length: Math.max(0, Math.floor((AXIS.max - start) / Math.max(every, 1))) }, (_, i) => start + (i + 1) * every);

function Row({ d, elapsed }: { d: Def; elapsed: number | null }) {
  const track = useRef<HTMLDivElement>(null), name = d.label;
  const a = useField(d.f[0], track, d.kind === 'span' ? { hi: () => b.shown } : {});
  const b = useField(d.f[1] ?? d.f[0], track, d.kind === 'repeat' ? { base: a.shown } : d.kind === 'span' ? { lo: () => a.shown } : {});
  const on = lit(elapsed, a.shown), one = <Handle label={name} left={a.left} onDrag={a.drag} onEnd={a.end} />;
  if (d.kind === 'span') return <Lane label={name} track={track} set={a.set || b.set} lit={on} at={b.shown} bar={[a.shown, b.shown]} text={<><Readout r={a} /> to <Readout r={b} /></>}>
    <Handle label={`${name} from`} left={a.left} onDrag={a.drag} onEnd={a.end} /><Handle label={name} left={b.left} onDrag={b.drag} onEnd={b.end} /></Lane>;
  if (d.kind === 'repeat') return <Lane label={name} track={track} set={a.set} lit={on} at={b.at} bar={[0, a.shown]} text={<><Readout r={a} />, then every <Readout r={b} /></>}>
    {ticks(a.shown, b.shown).map(t => <span key={t} className="xo-rtick" style={{ left: `${t / AXIS.max * 100}%` }} />)}
    {one}<Handle label={`${name} interval`} left={b.left} onDrag={b.drag} onEnd={b.end} /></Lane>;
  return <Lane label={name} track={track} set={a.set} lit={on} at={a.shown} bar={d.kind === 'bar' ? [0, a.shown] : undefined} text={<Readout r={a} />}>{one}</Lane>;
}

function useClock() {
  const [ms, setMs] = useState<number | null>(null), raf = useRef(0);
  const stop = () => { cancelAnimationFrame(raf.current); setMs(null); };
  const start = () => { stop(); const t0 = performance.now(), tick = () => { setMs(Math.min(AXIS.max, performance.now() - t0)); raf.current = requestAnimationFrame(tick); }; tick(); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { ms, start, stop };
}

export function Timing() {
  const [more, setMore] = useState(false), clock = useClock(), t = usePreview().theme, lanes = more ? [...MAIN, ...MORE] : MAIN;
  return <>
    <Stage>
      <Axis now={clock.ms} since="since finger down" />
      {lanes.map(d => <Row key={d.label} d={d} elapsed={clock.ms} />)}
    </Stage>
    <div className="xo-test">
      <button className="wb-key" aria-label="Test key" style={look(t, STATES[0])} onPointerDown={clock.start} onPointerUp={clock.stop} onPointerLeave={clock.stop} onPointerCancel={clock.stop}
        onKeyDown={e => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) clock.start(); }} onKeyUp={clock.stop}>a</button>
      <span className="xo-test-hint">Hold the test key. Each lane lights up as its moment passes, so you feel the change straight away.</span>
      <label className="xo-more"><input className="wb-toggle" type="checkbox" checked={more} onChange={e => setMore(e.target.checked)} />More lanes</label>
    </div>
  </>;
}
