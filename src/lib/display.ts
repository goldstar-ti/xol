// file: src/lib/display.ts
// Whole-app zoom and text scale. Both live on :root as --wb-zoom and --wb-tscale (--wb-text is the colour token).
import { create } from 'zustand';

export const RANGE = { zoom: { min: 0.5, max: 3 }, text: { min: 0.7, max: 2 } } as const;
export type Axis = keyof typeof RANGE;
const KEY = 'wmks.display', STEP = 0.05, two = (n: number) => Math.round(n * 100) / 100;

export const snap = (axis: Axis, v: number) => { const r = RANGE[axis]; return two(Math.min(r.max, Math.max(r.min, Math.round(v / STEP) * STEP))); };
export const step = (axis: Axis, v: number, dir: 1 | -1) => snap(axis, two(snap(axis, v) + dir * STEP));

type Values = { zoom: number; text: number };
const read = (v: unknown, axis: Axis) => typeof v === 'number' && Number.isFinite(v) ? snap(axis, v) : 1;
export function load(): Values {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return { zoom: read(v?.zoom, 'zoom'), text: read(v?.text, 'text') }; }
  catch { return { zoom: 1, text: 1 }; }
}

type State = Values & { by(axis: Axis, dir: 1 | -1): void; reset(axis: Axis): void };
export const useDisplay = create<State>(set => ({
  ...load(),
  by: (axis, dir) => set(s => ({ [axis]: step(axis, s[axis], dir) })),
  reset: axis => set({ [axis]: 1 }),
}));

const apply = ({ zoom, text }: Values) => {
  try { localStorage.setItem(KEY, JSON.stringify({ zoom, text })); } catch { /* storage is optional */ }
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--wb-zoom', String(zoom));
  document.documentElement.style.setProperty('--wb-tscale', String(text));
};
useDisplay.subscribe(apply);
apply(useDisplay.getState());

// A card drawn scaled inside a wizard stage sets this to its scale while a pointer is down, so a drag still moves by the pointer's distance.
let stage = 1;
export const withStage = (k: number) => { stage = k; };
// A distance measured in client px (pointer deltas, rect offsets) becomes the app's own px.
export const toApp = (px: number) => px / (useDisplay.getState().zoom * stage);
