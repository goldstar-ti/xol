// Parts the theme widgets share: a typed value tag, a bar slider, an angle drag and an image picker.
import { useRef, useState, type ReactNode } from 'react';
import { fileToBase64, imageProblem } from '../../lib/assets';
import { Handle } from '../wb';
import { px } from './kit';
import { dialAngle, dialPoint } from './mapping';

// A value you can click to type an exact one. Enter or clicking away hands the text to `on`, Escape drops it.
export function Num({ show, value, on, label, hint, help }: { show: string; value: string | number; on(raw: string): void; label: string; hint?: string; help?: string }) {
  const [open, setOpen] = useState(false), live = useRef(false);
  const done = (v: string) => { if (!live.current) return; live.current = false; setOpen(false); if (v.trim() !== '') on(v.trim()); };
  if (open) return <input className="xo-typed-in" autoFocus aria-label={label} defaultValue={value} onBlur={e => done(e.target.value)}
    onKeyDown={e => { if (e.key === 'Enter') done(e.currentTarget.value); if (e.key === 'Escape') { live.current = false; setOpen(false); } }} />;
  return <button className="xo-typed" data-tip={hint ?? 'Click to type an exact value'} data-help={help} onClick={() => { live.current = true; setOpen(true); }}>{show}</button>;
}

type BarProps = { label: string; v: number; min: number; max: number; step: number; w: number; on(v: number): void; hint?: string; help?: string };
// A track with one lime handle. Dragging along it, or pressing an arrow key on the handle, writes through `on`.
export function Bar({ label, v, min, max, step, w, on, hint, help }: BarProps) {
  const raw = useRef<number | null>(null), pos = Math.min(1, Math.max(0, (v - min) / (max - min)));
  const put = (x: number) => on(Number((Math.round(Math.min(max, Math.max(min, x)) / step) * step).toFixed(6)));
  const drag = (dx: number, _dy: number, key?: boolean) => {
    if (key) return put(v + Math.sign(dx) * step);
    raw.current = Math.min(max, Math.max(min, (raw.current ?? v) + dx * (max - min) / w));
    put(raw.current);
  };
  return <span className="xo-slide" data-tip={hint} data-help={help} style={{ width: px(w) }}>
    <span className="xo-slidefill" style={{ width: `${pos * 100}%` }} />
    <Handle label={label} left={`${pos * 100}%`} onDrag={drag} onEnd={() => { raw.current = null; }} />
  </span>;
}

// Turns an angle by dragging a point that sits `r` px from a centre. The pointer's own position is rebuilt from the drag so it can wrap past 360.
export function useTurn(deg: number, put: (d: number) => void, r: number) {
  const at = useRef<[number, number] | null>(null);
  return {
    drag: (dx: number, dy: number, key?: boolean) => {
      if (key) return put((deg + Math.sign(dx + dy) * 5 + 360) % 360);
      const [x, y] = at.current ?? dialPoint(deg, r);
      at.current = [x + dx, y + dy];
      put(dialAngle(...at.current));
    },
    end: () => { at.current = null; },
  };
}

type PickProps = { label: string; onPick(b64: string): void; children: ReactNode; disabled?: boolean; hint?: string };
// A button that opens the file chooser and hands back the chosen image as stored base64.
export function Pick({ label, onPick, children, disabled, hint }: PickProps) {
  const ref = useRef<HTMLInputElement>(null), [problem, setProblem] = useState<string | null>(null);
  const choose = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const why = imageProblem(f.name, f.size, new Uint8Array(await f.slice(0, 12).arrayBuffer()));
    setProblem(why);
    if (!why) onPick(await fileToBase64(f));
  };
  return <>
    <button disabled={disabled} data-tip={hint} aria-label={label} onClick={() => ref.current?.click()}>{children}</button>
    <input ref={ref} type="file" accept="image/*" hidden aria-label={`${label} file`} onChange={choose} />
    {problem && <small role="alert">{problem}</small>}
  </>;
}
