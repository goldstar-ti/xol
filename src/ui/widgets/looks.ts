// The value mappings the look widgets share: handle paths, the key press burst, font axes, tints, enum names and key shapes. Pure, so tests can reach them.
export type Dir = 'x' | 'y' | 'd';
export type Point = readonly [number, number];
// A handle walks from `a` (the field's minimum) to `b` (its maximum) while it is dragged along `dir`: x, y or d (up and to the right).
export type Path = { dir: Dir; a: Point; b: Point };

export const project = (dir: Dir, dx: number, dy: number) => dir === 'x' ? dx : dir === 'y' ? dy : (dx - dy) / Math.SQRT2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const along = (p: Path, v: number, min: number, max: number): Point => { const t = (v - min) / (max - min); return [lerp(p.a[0], p.b[0], t), lerp(p.a[1], p.b[1], t)]; };
// Field units per px of drag along the path. Negative when the maximum lies up or to the left.
export const unitsPerPx = (p: Path, min: number, max: number) => (max - min) / project(p.dir, p.b[0] - p.a[0], p.b[1] - p.a[1]);
export const snap = (v: number, min: number, max: number, step: number) => Number((Math.round(Math.min(max, Math.max(min, v)) / step) * step).toFixed(6));

// The burst: one dot per particle, flying out in a fan. `intensity` scales the count, held to 1 to 12 as the phone does; the base count of 6 at x1 is the editor's choice.
export const COUNT = { base: 6, min: 1, max: 12 };
const REACH = 70, DROP = 50, DOT = 8;
export type Burst = { spread: number; speed: number; gravity: number; size: number; intensity: number };
export function burst(b: Burst) {
  const n = Math.min(COUNT.max, Math.max(COUNT.min, Math.round(b.intensity * COUNT.base)));
  return Array.from({ length: n }, (_, i) => {
    const a = ((n === 1 ? 0.5 : i / (n - 1)) - 0.5) * Math.PI * b.spread - Math.PI / 2;
    return { x: Math.cos(a) * REACH * b.speed, y: Math.sin(a) * REACH * b.speed, g: DROP * b.gravity, s: DOT * b.size };
  });
}
export const hexColour = (s: unknown) => typeof s === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(s) ? s : undefined;

// `font_axes` is one JSON string: for each font id a FontAxesSpec, `{ keys: {axis: value}, hints?, strip?, popup? }`
// (FontAxesSettings.kt:21, FontAxesSpec.kt:22). The widget edits the key role and keeps every other role and font as it was.
type Spec = { keys?: Record<string, number> } & Record<string, unknown>;
export type Axes = Record<string, Spec>;
export const AXES = { wght: { min: 100, max: 900, step: 10, rest: 400 }, wdth: { min: 75, max: 125, step: 1, rest: 100 } };
export function parseAxes(raw: unknown): Axes {
  try { const v = JSON.parse(String(raw)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
export const axisOf = (raw: unknown, font: string, axis: string): number | undefined => parseAxes(raw)[font]?.keys?.[axis];
export function withAxis(raw: unknown, font: string, axis: string, v: number | null): string | null {
  const all = parseAxes(raw), spec: Spec = { ...all[font] }, keys = { ...spec.keys };
  if (v == null) delete keys[axis]; else keys[axis] = v;
  spec.keys = keys;
  const empty = !Object.keys(keys).length && !['hints', 'strip', 'popup'].some(r => spec[r] && Object.keys(spec[r] as object).length);
  if (empty) delete all[font]; else all[font] = spec;
  return Object.keys(all).length ? JSON.stringify(all) : null;
}
export const variation = (axes: Record<string, number> | undefined) => axes && Object.keys(axes).length ? Object.entries(axes).map(([k, v]) => `"${k}" ${v}`).join(', ') : 'normal';

// The incognito tint is one ARGB number; the handle moves its opacity and keeps its colour. With none set, the first drag starts from this colour.
export const TINT = 0xFF785AC8;
export const tintAlpha = (c: number | null | undefined) => c == null ? 0 : (c >>> 24) / 255;
export const withAlpha = (c: number | null | undefined, a: number) => ((Math.round(a * 255) << 24) | ((c ?? TINT) & 0xFFFFFF)) >>> 0;
export const percent = (v: number) => `${Math.round(v * 100)}%`;

// Enum values as the phone stores them, and the names shown for them.
export const named = (v: string) => (v.charAt(0) + v.slice(1).toLowerCase().replaceAll('_', ' ')).replace('center', 'centre');
export const SHAPES = ['NONE', 'ROUNDED', 'SHARP', 'PILL', 'CUT', 'SQUIRCLE', 'ARCH', 'LEAF', 'SLANT', 'HEXAGON', 'SCALLOP', 'TICKET', 'CIRCLE', 'COOKIE', 'SUNNY', 'FLOWER', 'CLOVER', 'OVAL',
  'SEMICIRCLE', 'TRIANGLE', 'ARROW', 'FAN', 'DIAMOND', 'CLAMSHELL', 'PENTAGON', 'GEM'] as const;
export const HINTS = ['TOP_START', 'TOP_CENTER', 'TOP_END', 'BOTTOM_START', 'BOTTOM_CENTER', 'BOTTOM_END'] as const;
export const PLACEMENTS = [['key', 'On the key'], ['float', 'Floating bubble']] as const;
export const VISION = [['NONE', 'None'], ['GRAYSCALE', 'Greyscale'], ['PROTANOPIA', 'Protanopia'], ['TRITANOPIA', 'Tritanopia']] as const;
export const hintAt = (v: string): Point => [v.endsWith('START') ? 0 : v.endsWith('CENTER') ? 0.5 : 1, v.startsWith('TOP') ? 0 : 1];

// The nine shapes drawn as themselves; the rest show their name. Where the phone draws a key, the same style is used.
export const DRAWN: Record<string, { borderRadius: string; clipPath?: string }> = {
  ROUNDED: { borderRadius: '25%' }, SHARP: { borderRadius: '0' }, PILL: { borderRadius: '999px' }, CUT: { borderRadius: '30% 0' }, SQUIRCLE: { borderRadius: '36%' },
  CIRCLE: { borderRadius: '50%' }, OVAL: { borderRadius: '50%' },
  HEXAGON: { borderRadius: '0', clipPath: 'polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0 50%)' },
  DIAMOND: { borderRadius: '0', clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)' },
};
export const shapeStyle = (name: string | undefined) => DRAWN[name ?? 'ROUNDED'] ?? DRAWN.ROUNDED;

// Colour vision simulations as 3 by 3 matrices, written out as feColorMatrix rows. Greyscale is a plain CSS filter. Other names the phone may accept are not confirmed.
const MATRIX: Record<string, number[]> = {
  PROTANOPIA: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  TRITANOPIA: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
export const matrixOf = (v: string) => MATRIX[v] && [0, 3, 6].map(i => `${MATRIX[v].slice(i, i + 3).join(' ')} 0 0`).concat('0 0 0 1 0').join(' ');
export const visionFilter = (v: string | undefined) => v === 'GRAYSCALE' ? 'grayscale(1)' : v && MATRIX[v] ? `url(#xo-cv-${v.toLowerCase()})` : undefined;
export const VISION_MATRICES = Object.keys(MATRIX);
