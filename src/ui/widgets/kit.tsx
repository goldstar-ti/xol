// The parts every time-line preview widget shares: a stage, lanes on one axis, tick labels and a value readout.
import { useRef, type ReactNode, type RefObject } from 'react';
import { range, scale, usePreview, type Read } from '../../lib/preview';

export const AXIS = { min: 0, max: 1000, step: 10 };
const TICKS = [0, 250, 500, 750, 1000];
const pct = (v: number) => scale(undefined, 100)[0](v);

type Opts = { base?: number; lo?(): number; hi?(): number };
// Wires one field to a handle. `base` shifts the handle along the axis, `lo` and `hi` bound the written value.
export function useField(name: string, track: RefObject<HTMLElement | null>, { base = 0, lo, hi }: Opts = {}) {
  const p = usePreview(), r = p.get(name), rg = range(name), raw = useRef<number | null>(null);
  const shown: number = r.value ?? ((rg?.min ?? AXIS.min) + (rg?.max ?? AXIS.max)) / 2, at = shown + base;
  const put = (v: number) => p.put(name, Math.min(hi?.() ?? Infinity, Math.max(lo?.() ?? -Infinity, v)));
  const drag = (dx: number, _dy: number, byKey?: boolean) => {
    if (byKey) return put(shown + Math.sign(dx) * (rg?.step || AXIS.step));
    const w = track.current?.clientWidth || 1, [toPx, toVal] = scale({ ...rg, ...AXIS, step: rg?.step || AXIS.step }, w);
    raw.current = Math.min(w, Math.max(0, (raw.current ?? toPx(at)) + dx));
    put(toVal(raw.current) - base);
  };
  return { ...r, shown, at, left: `${pct(at)}%`, drag, end: () => { raw.current = null; }, set: r.from === 'yours' };
}

export const Stage = ({ children }: { children: ReactNode }) => <div className="xo-box">{children}</div>;

export const Axis = ({ now, since }: { now?: number | null; since?: string }) => <div className="xo-axis" aria-hidden="true">
  {TICKS.map(t => <span key={t} className="xo-tick" style={{ left: `${pct(t)}%` }}><span>{t === 1000 ? '1000 ms' : t}</span></span>)}
  <span className="xo-base" />
  {since && <span className="wb-note xo-since">{since}</span>}
  {now != null && <span className="xo-now" style={{ left: `${pct(now)}%` }} />}
</div>;

export const Readout = ({ r, unit = 'ms' }: { r: Read; unit?: string }) =>
  <>{r.from === 'yours' ? `${r.value} ${unit}` : r.value == null ? 'Default' : `Default, ${r.value} ${unit}`}</>;

type LaneProps = { label: string; track: RefObject<HTMLDivElement | null>; set: boolean; lit: boolean; at: number; bar?: [number, number]; text: ReactNode; children: ReactNode };
// A label, a track, an optional bar between two axis values, its handles and the value text beside the last one.
export const Lane = ({ label, track, set, lit, at, bar, text, children }: LaneProps) =>
  <div className="wb-lane">
    <label>{label}</label>
    <div ref={track} className="xo-track" data-set={set}>
      {bar && <div className="xo-span" data-set={set} data-lit={lit} style={{ left: `${pct(bar[0])}%`, width: `${pct(bar[1] - bar[0])}%` }} />}
      {children}
      <span className="wb-note xo-val" data-flip={at > 600} style={{ left: `${pct(at)}%` }}>{text}</span>
    </div>
  </div>;
