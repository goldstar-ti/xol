import { fitHeight, STEP } from './box';

// A card whose content scales to its width keeps the width it has, on the grid.
export const keepWidth = (w: number) => Math.floor(w / STEP) * STEP;

type Measure = (w: number) => { h: number; cut: number };

// The narrowest grid width where nothing is cut sideways (and the natural height fits the room, if any width allows that).
// `cut` counts clipped elements; the count at `hi` is the baseline, so something that is always clipped cannot force the widest card.
export function fitSize(measure: Measure, lo: number, hi: number, room: number, minH: number): { w: number; h: number } {
  const a = Math.ceil(lo / STEP), z = Math.max(a, Math.floor(hi / STEP));
  const base = measure(z * STEP).cut;
  const first = (ok: (w: number) => boolean) => {
    let l = a, r = z;
    while (l < r) { const m = (l + r) >> 1; if (ok(m * STEP)) r = m; else l = m + 1; }
    return l * STEP;
  };
  const uncut = (w: number) => measure(w).cut <= base;
  const w = first(v => uncut(v) && measure(v).h <= room);
  const fits = uncut(w) && measure(w).h <= room;
  const best = fits ? w : first(uncut);
  return { w: best, h: fitHeight(measure(best).h, room, Math.ceil(minH / STEP) * STEP) };
}
