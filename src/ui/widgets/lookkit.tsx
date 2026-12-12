// Parts the look widgets share: a field driven by a handle on a path, the handle itself, and a value tag beside it.
import { useRef, type ReactNode } from 'react';
import { range, usePreview } from '../../lib/preview';
import { Handle } from '../wb';
import { px } from './kit';
import { project, snap, unitsPerPx, type Path } from './looks';

type Lim = { min?: number; max?: number; step?: number; rest?: number };
// Drags one field along `path`. The limits come from the field's range; `lim` fills in what the range does not give.
export function useAmount(name: string, path: Path, lim: Lim = {}) {
  const p = usePreview(), r = p.get(name), rg = range(name), raw = useRef<number | null>(null);
  const min = lim.min ?? rg?.min ?? 0, max = lim.max ?? rg?.max ?? 1, step = lim.step ?? rg?.step ?? 0.01, shown: number = r.value ?? lim.rest ?? (min + max) / 2, k = unitsPerPx(path, min, max);
  const drag = (dx: number, dy: number, byKey?: boolean) => {
    const d = project(path.dir, dx, dy);
    if (!d) return;
    if (byKey) return p.put(name, snap(shown + Math.sign(d * k) * step, min, max, step));
    raw.current = Math.min(max, Math.max(min, (raw.current ?? shown) + d * k));
    p.put(name, snap(raw.current, min, max, step));
  };
  return { ...r, shown, min, max, drag, end: () => { raw.current = null; } };
}
export type Amount = ReturnType<typeof useAmount>;

// A lime handle at a point, with an optional note for the tooltip and the screen reader.
export const Dot = ({ label, note, at, a }: { label: string; note?: string; at: readonly [string, string]; a: Amount }) =>
  <span className="xo-spot" style={{ left: at[0], top: at[1] }}><Handle label={label} note={note} onDrag={a.drag} onEnd={a.end} /></span>;

// A value tag at a point. On the left side it sits to the left of the point.
export const Tag = ({ at, left, children }: { at: readonly [number, number]; left?: boolean; children: ReactNode }) =>
  <span className="xo-ttag xo-lk-tag" data-flip={!!left} style={{ left: px(at[0] + (left ? -1 : 1) * 14), top: px(at[1] - 9) }}>{children}</span>;

// Field props for a text setting or theme field that is empty until you type in it.
export function useText(f: string) {
  const p = usePreview(), r = p.get(f);
  return { f: { k: f.replace(/^theme\./, ''), t: 'text' as const, g: '', nullable: true }, value: r.from === 'yours' ? r.value : undefined, onChange: (v: unknown) => p.put(f, v) };
}
