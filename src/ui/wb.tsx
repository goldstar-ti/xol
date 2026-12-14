// file: src/ui/wb.tsx
// Workbench primitives. Styles live in src/styles/wb-controls.css and wb-widgets.css.
import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { toApp } from '../lib/display';
import { useStore } from '../lib/store';
import { Icon } from './Icon';

export const Row = ({ label, set, help, children }: { label: string; set?: boolean; help?: string; children?: ReactNode }) =>
  <div className={set ? 'wb-row wb-row-set' : 'wb-row'} data-help={help} data-tip={help ? label : undefined}><label>{label}</label><div>{children}</div></div>;

export const Head = ({ title, note, children }: { title: string; note?: string; children?: ReactNode }) =>
  <div className="wb-head"><h3>{title}</h3>{note && <span>{note}</span>}<div>{children}</div></div>;

export const Seg = ({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange(v: string): void }) =>
  <div className="wb-seg" role="group" aria-label={label}>
    {options.map(o => <button key={o} aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>)}
  </div>;

type IconBtnProps = { icon: string; label: string; onClick?(e: MouseEvent<HTMLButtonElement>): void; bare?: boolean; pressed?: boolean; disabled?: boolean; hint?: string };
export const IconBtn = ({ icon, label, onClick, bare, pressed, disabled, hint }: IconBtnProps) =>
  <button className={bare ? 'wb-icon-bare' : 'wb-icon'} aria-label={label} data-tip={hint} aria-pressed={pressed} disabled={disabled} onClick={onClick}><Icon id={`${icon}-icon`} /></button>;

export const Tag = ({ children }: { children: ReactNode }) => <span className="wb-tag">{children}</span>;

export const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
type HandleProps = { label: string; note?: string; left?: string; resize?: boolean; line?: boolean; onDrag(dx: number, dy: number, byKey?: boolean): void; onEnd?(): void };
export function Handle({ label, note, left, resize, line, onDrag, onEnd }: HandleProps) {
  const last = useRef<[number, number] | null>(null);
  const finish = () => { if (!last.current) return; last.current = null; useStore.getState().endDrag(); onEnd?.(); };
  useEffect(() => () => { if (last.current) useStore.getState().endDrag(); }, []);   // a drag cut short by the handle leaving still closes its undo step
  const text = note ? `${label}. ${note}` : label;
  return <button className="wb-handle" aria-label={text} style={{ left }} data-resize={resize || undefined} data-line={line || undefined}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); last.current = [e.clientX, e.clientY]; useStore.getState().beginDrag(); }}
    onPointerMove={e => { if (!last.current) return; onDrag(toApp(e.clientX - last.current[0]), toApp(e.clientY - last.current[1])); last.current = [e.clientX, e.clientY]; }}
    onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
    onKeyDown={e => { const s = ARROWS[e.key]; if (!s) return; e.preventDefault(); useStore.getState().beginDrag(); onDrag(...s, true); useStore.getState().endDrag(); onEnd?.(); }} />;
}
