// What the panel widgets share: a slider for a field whose 0 means automatic.
import { useRef } from 'react';
import { range, usePreview } from '../../lib/preview';

// Drags a field along x or y. An unset or 0 field draws as `rest`; a drag below `lo` writes 0, so the phone picks the size itself.
export function useAuto(name: string, k: number, dir: 'x' | 'y', rest: number, lo = 0) {
  const p = usePreview(), r = p.get(name), step = range(name)?.step || 1, raw = useRef<number | null>(null), shown: number = r.value || rest;
  const put = (v: number) => p.put(name, v < lo / 2 ? 0 : Math.max(lo, v));
  const drag = (dx: number, dy: number, byKey?: boolean) => {
    const d = dir === 'x' ? dx : dy;
    if (!d) return;
    if (byKey) return put(shown + Math.sign(d * k) * step);
    raw.current = (raw.current ?? shown) + d * k;
    put(raw.current);
  };
  return { ...r, shown, drag, end: () => { raw.current = null; } };
}
