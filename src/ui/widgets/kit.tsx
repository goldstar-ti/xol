// The parts every time-line preview widget shares: a stage, lanes on one axis, tick labels and a value readout.
import { useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { css } from '../../lib/colour';
import { helpId } from '../../lib/help';
import { range, scale, usePreview, type Read } from '../../lib/preview';
import { Field } from '../Field';
import { Handle } from '../wb';
import { look, STATES } from './KeyStates';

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

const fmt = (v: unknown, u: string) => u === 'x' ? `x${v}` : u === '%' ? `${v}%` : u ? `${v} ${u}` : `${v}`;
export const px = (n: number) => `${n}px`;
// A handle's position pulled in so the whole dot stays inside a frame of `size` px.
export const inside = (v: number, size: number) => Math.min(size - 8, Math.max(8, v));

// A value you can click to type an exact number. Clicking away or pressing Enter writes it, Escape drops it.
function Typed({ f, pre }: { f: string; pre?: string }) {
  const p = usePreview(), r = p.get(f), u = (range(f) as { unit?: string } | undefined)?.unit ?? '', [open, setOpen] = useState(false), live = useRef(false);
  const done = (v: string) => { if (!live.current) return; live.current = false; setOpen(false); if (v.trim() !== '' && Number.isFinite(+v)) p.put(f, +v); };
  if (open) return <input className="xo-typed-in" type="number" autoFocus aria-label={pre ?? f} defaultValue={r.value ?? ''} step={range(f)?.step}
    onBlur={e => done(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') done(e.currentTarget.value); if (e.key === 'Escape') { live.current = false; setOpen(false); } }} />;
  const text = r.value == null ? 'Default' : r.from === 'yours' ? fmt(r.value, u) : `Default, ${fmt(r.value, u)}`;
  return <button className="xo-typed" data-tip="Click to type an exact value" data-help={helpId(f)} onClick={() => { live.current = true; setOpen(true); }}>{pre && `${pre} `}{text}</button>;
}

type ReadoutProps = { r?: Read; unit?: string; f?: string; pre?: string };
// The live value of a field. With `f` it is a button that opens a box for typing an exact number.
export const Readout = ({ r, unit = 'ms', f, pre }: ReadoutProps) => f ? <Typed f={f} pre={pre} /> : !r ? null :
  <>{r.from === 'yours' ? `${r.value} ${unit}` : r.value == null ? 'Default' : `Default, ${r.value} ${unit}`}</>;

const proj = { x: (dx: number) => dx, y: (_: number, dy: number) => dy, d: (dx: number, dy: number) => (dx - dy) / Math.SQRT2, s: (dx: number, dy: number) => (dx + dy) / Math.SQRT2 };
// Drags one field. `k` is field units per px along `dir` (x, y, up-right d, down-right s); a negative `k` flips it. `rest` is what an unset field draws as.
export function useSlide(name: string, k: number, dir: keyof typeof proj = 'x', rest?: number) {
  const p = usePreview(), r = p.get(name), rg = range(name), raw = useRef<number | null>(null);
  const min = rg?.min ?? 0, max = rg?.max ?? 1, step = rg?.step || 0.01, shown: number = r.value ?? rest ?? (min + max) / 2;
  const put = (v: number) => p.put(name, Number((Math.round(Math.min(max, Math.max(min, v)) / step) * step).toFixed(6)));
  const drag = (dx: number, dy: number, byKey?: boolean) => {
    const d = proj[dir](dx, dy);
    if (!d) return;
    if (byKey) return put(shown + Math.sign(d * k) * step);
    raw.current = Math.min(max, Math.max(min, (raw.current ?? shown) + d * k));
    put(raw.current);
  };
  return { ...r, shown, drag, end: () => { raw.current = null; } };
}
export type Slide = ReturnType<typeof useSlide>;

// A lime handle at a point, driving one field or two (x then y). It writes nothing until it is dragged.
export const Spot = ({ label, at, a, b }: { label: string; at: [string, string]; a: Slide; b?: Slide }) =>
  <span className="xo-spot" style={{ left: at[0], top: at[1] }}>
    <Handle label={label} onDrag={(dx, dy, key) => { a.drag(dx, dy, key); b?.drag(dx, dy, key); }} onEnd={() => { a.end(); b?.end(); }} />
  </span>;

export const Pin = ({ at, children }: { at: [string, string]; children: ReactNode }) => <span className="xo-pin" style={{ left: at[0], top: at[1] }}>{children}</span>;

const ROWS = [10, 9, 7, 4];
// A small keyboard in the open theme's colours, placed by `at`.
export function Board({ at, rows = ROWS }: { at: CSSProperties; rows?: number[] }) {
  const t = usePreview().theme;
  return <div className="xo-pkb" style={{ ...look(t, STATES[0]), background: css(t?.boardBackground, 'var(--wb-ink)'), ...at }}>
    {rows.map((n, i) => <div key={i} className="xo-pkrow">{Array.from({ length: n }, (_, j) => <span key={j} className="xo-pkkey" />)}</div>)}</div>;
}

// One phone-shaped frame with a caption; its children are placed inside the screen.
export const PHONE = { w: 150, h: 325, pad: 2 };
export const Phone = ({ title, hint, children }: { title: string; hint: string; children: ReactNode }) =>
  <figure className="xo-pframe"><div className="xo-pscreen" style={{ width: px(PHONE.w), height: px(PHONE.h) }}>{children}</div><figcaption><b>{title}</b><span>{hint}</span></figcaption></figure>;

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

export const UNSURE = 'Not confirmed on the phone';
// The fields a card has no drag handle for, as labelled number boxes. `note` goes in the tooltip.
export function Extras({ items }: { items: readonly (readonly [string, string, string?])[] }) {
  const p = usePreview();
  return <div className="xo-extras">{items.map(([f, name, note]) => <div key={f} className="xo-cf" data-tip={note}><span>{name}</span><Field compact {...p.props(f)} /></div>)}</div>;
}
