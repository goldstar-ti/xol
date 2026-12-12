// The value mappings the theme widgets share: clock times, dial angles, gradient stops and decal geometry. Pure, so tests can reach them.
import { css } from '../../lib/colour';
import type { Decal } from '../../lib/assets';

export const DAY = 1440;
const two = (n: number) => String(n).padStart(2, '0');
export const hhmm = (m: number) => `${two(Math.floor(m / 60))}:${two(m % 60)}`;
export const parseTime = (s: string) => {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(s.trim()), v = m ? +m[1] * 60 + +m[2] : NaN;
  return m && +m[1] < 24 && +m[2] < 60 ? v : null;
};
// The day as pieces, each lit as day or night. Night after day starts and before it ends; if the night comes first, the pieces swap.
export function segments(day: number, night: number) {
  const [a, b] = day <= night ? [day, night] : [night, day], inner = day <= night;
  return [{ from: 0, to: a, day: !inner }, { from: a, to: b, day: inner }, { from: b, to: DAY, day: !inner }].filter(s => s.to > s.from);
}

export const dialPoint = (deg: number, r: number): [number, number] => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)];
export const dialAngle = (x: number, y: number) => Math.round((Math.atan2(x, -y) * 180 / Math.PI + 360) % 360) % 360;

export type Gradient = { type: string; colors: number[]; angleDeg: number };
export const TYPES = ['LINEAR', 'RADIAL', 'SWEEP'];
export const STOPS = { min: 2, max: 8 };
export const newGradient = (a: number, b: number): Gradient => ({ type: 'LINEAR', colors: [a, b], angleDeg: 45 });
export function gradientCss(g: Gradient) {
  const cs = g.colors.map(c => css(c)).join(', ');
  return g.type === 'RADIAL' ? `radial-gradient(circle, ${cs})` : g.type === 'SWEEP' ? `conic-gradient(from 0deg, ${cs})` : `linear-gradient(${g.angleDeg}deg, ${cs})`;
}
export const stopAt = (i: number, n: number) => n < 2 ? 0 : i / (n - 1);
export function mix(a: number, b: number, t: number) {
  const ch = (s: number) => Math.round(((a >>> s) & 255) * (1 - t) + ((b >>> s) & 255) * t) << s;
  return (ch(24) | ch(16) | ch(8) | ch(0)) >>> 0;
}
export function moveStop(cs: number[], i: number, frac: number) {
  const out = [...cs], [c] = out.splice(i, 1);
  out.splice(Math.min(cs.length - 1, Math.max(0, Math.round(frac * (cs.length - 1)))), 0, c);
  return out;
}
export function addStop(cs: number[], frac: number) {
  if (cs.length >= STOPS.max) return cs;
  const k = Math.min(cs.length - 2, Math.max(0, Math.floor(frac * (cs.length - 1)))), t = frac * (cs.length - 1) - k;
  return [...cs.slice(0, k + 1), mix(cs[k], cs[k + 1], Math.min(1, Math.max(0, t))), ...cs.slice(k + 1)];
}
export const dropStop = (cs: number[], i: number) => cs.length > STOPS.min ? cs.filter((_, j) => j !== i) : cs;

const lim = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const dp = (v: number, n = 4) => Number(v.toFixed(n));
// The phone sets no limit on a decal (docs/SCHEMA.md, "no clamp found"), so only what keeps it in the preview stays: the centre on the grid and a width that draws.
export const SCALE = { min: 0.01 };
export const clampDecal = (d: Decal): Decal => ({ ...d, x: dp(lim(d.x, 0, 1)), y: dp(lim(d.y, 0, 1)), scale: dp(Math.max(SCALE.min, d.scale)), rotationDeg: Math.round(d.rotationDeg), opacity: dp(d.opacity, 2) });
// A drag of a corner (signs sx, sy) on a box turned by `rot` degrees, as a change of width fraction on a grid `w` px wide.
export function scaleBy(dx: number, dy: number, sx: number, sy: number, rot: number, w: number) {
  const r = rot * Math.PI / 180, ux = sx * Math.cos(r) - sy * Math.sin(r), uy = sx * Math.sin(r) + sy * Math.cos(r);
  return (dx * ux + dy * uy) / w;
}
