import { useRef, type PointerEvent, type ReactNode } from 'react';
import { bridge } from './bridge';
const P: Record<string, ReactNode> = {
  keys: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" /></>,
  theme: <><path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.2-.5-1.4.3-2.8 2-2.8H18a3 3 0 0 0 3-3C21 7 17 3 12 3Z" /><circle cx="7.5" cy="11" r="1.2" fill="currentColor" /><circle cx="12" cy="7.5" r="1.2" fill="currentColor" /><circle cx="16.5" cy="11" r="1.2" fill="currentColor" /></>,
  size: <path d="M12 2.5v19M8 6.5l4-4 4 4M8 17.5l4 4 4-4M3 12h18" />,
  settings: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.6" /><circle cx="8" cy="17" r="2.6" /></>,
  undo: <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />, redo: <path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />,
  send: <path d="M12 20V5M5 12l7-7 7 7" />, get: <path d="M12 4v15M5 12l7 7 7-7" />, down: <path d="m6 9 6 6 6-6" />, close: <path d="M5 5l14 14M19 5 5 19" />,
  plus: <path d="M12 4v16M4 12h16" />, minus: <path d="M4 12h16" />, trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />, copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></>,
  many: <><rect x="3" y="3" width="8" height="8" rx="1.5" fill="currentColor" /><rect x="13" y="3" width="8" height="8" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /><rect x="13" y="13" width="8" height="8" rx="1.5" fill="currentColor" /></>,
  left: <path d="M20 12H4M11 5l-7 7 7 7" />, right: <path d="M4 12h16M13 5l7 7-7 7" />, up: <path d="M12 20V4M5 11l7-7 7 7" />, dn: <path d="M12 4v16M5 13l7 7 7-7" />,
  shift: <path d="M12 3 3 13h5v7h8v-7h5Z" />, delete: <path d="M9 5h12v14H9l-7-7ZM12 9l6 6M18 9l-6 6" />, enter: <path d="M20 5v8H5M10 8l-5 5 5 5" />,
  language_switch: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>, emoji: <><circle cx="12" cy="12" r="9" /><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01" /></>,
  text: <path d="M5 6V4h14v2M12 4v16M9 20h6" />, space: <path d="M4 10v5h16v-5" />, tab: <path d="M3 12h13M11 7l5 5-5 5M20 5v14" />, clip: <><rect x="5" y="5" width="14" height="16" rx="2" /><path d="M9 3h6v4H9zM9 12h6M9 16h6" /></>,
  gear: <><path d="M10 3h4l.6 2.700 2 1.150 2.600-.850 2 3.400-2 1.900v1.400l2 1.900-2 3.400-2.600-.850-2 1.150L14 21h-4l-.6-2.700-2-1.150-2.600.850-2-3.400 2-1.900v-1.400l-2-1.900 2-3.400 2.600.850 2-1.150Z" /><circle cx="12" cy="12" r="2.800" /></>,
  grid: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
  home: <path d="M3 11.500 12 4l9 7.500M5.500 9.500V20h13V9.500M10 20v-6h4v6" />,
  play: <path d="M7 4v16l13-8Z" fill="currentColor" />, check: <path d="m4 13 5 5L20 6" />, warn: <path d="M12 3 2 20h20ZM12 9v5M12 17h.01" />, file: <path d="M6 3h8l5 5v13H6ZM14 3v5h5" />, open: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />, search: <><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4.5 4.5" /></>,
};
export const has = (id: string) => id in P;
export const Icon = ({ id, s = 24 }: { id: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[id]}</svg>;
export const Btn = ({ icon, children, main, on, danger, small, ...p }: { icon?: string; children?: ReactNode; main?: boolean; on?: boolean; danger?: boolean; small?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button {...p} aria-pressed={on} className={`btn${main ? ' main' : ''}${danger ? ' danger' : ''}${small ? ' small' : ''} ${p.className ?? ''}`}>{icon && <Icon id={icon} />}{children && <span>{children}</span>}</button>;
export const Seg = <T extends string>({ items, value, onPick, label }: { items: readonly (readonly [NoInfer<T>, string])[]; value: T; onPick(v: NoInfer<T>): void; label: string }) =>
  <div className="seg" role="group" aria-label={label}>{items.map(([v, n]) => <button key={v} aria-pressed={v === value} onClick={() => onPick(v)}>{n}</button>)}</div>;

// A drag surface: calls back with the pointer's place in the box, 0 to 1 each way.
export function useDrag(onAt: (x: number, y: number) => void, begin?: () => void, end?: () => void) {
  const on = useRef(false);
  const at = (e: PointerEvent<HTMLElement>) => { const b = e.currentTarget.getBoundingClientRect(); onAt(Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))); };
  const stop = () => { if (on.current) { on.current = false; end?.(); } };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); on.current = true; begin?.(); at(e); },
    onPointerMove: (e: PointerEvent<HTMLElement>) => { if (on.current) at(e); }, onPointerUp: stop, onPointerCancel: stop,
  };
}
export function Slider({ name, value, min, max, step, unit = '', note, fmt, onChange, begin, end }: { name: string; value: number; min: number; max: number; step: number; unit?: string; note?: string; fmt?: (v: number) => string; onChange(v: number): void; begin?(): void; end?(): void }) {
  const fix = (v: number) => +Math.min(max, Math.max(min, Math.round(v / step) * step)).toFixed(3), last = useRef(value);
  const go = (v: number) => { const x = fix(v); if (x !== last.current) { last.current = x; onChange(x); } };
  const drag = useDrag(x => go(min + x * (max - min)), () => { last.current = value; begin?.(); }, end), pct = `${((value - min) / (max - min)) * 100}%`;
  return <div className="slider"><div className="sl-top"><b>{name}</b><output>{fmt ? fmt(value) : `${value}${unit && ` ${unit}`}`}</output></div>
    <div className="sl-row"><button className="sq" aria-label={`Less: ${name}`} onClick={() => { bridge.buzz(); onChange(fix(value - step)); }}><Icon id="minus" /></button>
      <div className="track" {...drag} role="slider" tabIndex={0} aria-label={name} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
        onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) onChange(fix(value + d * step)); }}><i style={{ width: pct }} /><u style={{ left: pct }} /></div>
      <button className="sq" aria-label={`More: ${name}`} onClick={() => { bridge.buzz(); onChange(fix(value + step)); }}><Icon id="plus" /></button></div>
    {note && <small>{note}</small>}</div>;
}
