// Colours for a theme, worked out from three: the backdrop, the keys and the accent. Any of them can be chosen; the rest are filled in by a harmony.
// The sums are done in OKLCH, where the same step looks like the same step in every hue, so shades of yellow and blue match.
import type { Theme } from './types';

export type Lch = [l: number, c: number, h: number];
export type Role = 'back' | 'keys' | 'accent';
export type Trio = Record<Role, number>;
export type Picks = Partial<Trio>;
export const ROLES: [Role, string][] = [['back', 'Backdrop'], ['keys', 'Keys'], ['accent', 'Accent']];

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export const parts = (c: number): [number, number, number] => [(c >>> 16) & 255, (c >>> 8) & 255, c & 255];
export const solid = (c: number) => (c | 0xff000000) >>> 0;
export const see = (c: number, a: number) => (((Math.round(a * 255) << 24) | (c & 0xffffff)) >>> 0);
export function lab(c: number): [number, number, number] {
  const [r, g, b] = parts(c).map(v => lin(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function lch(c: number): Lch { const [l, a, b] = lab(c); return [l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360]; }
function raw(l: number, c: number, h: number): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180), L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3, M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
}
/** The nearest colour a screen can show: the same lightness and hue, with less strength when it has to. */
export function ink(l: number, c: number, h: number): number {
  l = Math.min(1, Math.max(0, l)); let lo = 0, hi = Math.max(0, c), v = raw(l, hi, h);
  const fits = (x: number[]) => x.every(n => n >= -0.0005 && n <= 1.0005);
  if (!fits(v)) { for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (fits(raw(l, m, h))) lo = m; else hi = m; } v = raw(l, lo, h); }
  const [r, g, b] = v.map(n => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, n))))) * 255));
  return ((255 << 24) | (r << 16) | (g << 8) | b) >>> 0;
}

export const light = (c: number) => { const [r, g, b] = parts(c).map(v => lin(v / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a: number, b: number) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** How different two colours look, whether by shade or by hue. */
export const apart = (a: number, b: number) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** A see-through colour laid over a solid one. */
export function over(top: number, under: number): number { const a = (top >>> 24) / 255, u = parts(under), [r, g, b] = parts(top).map((v, i) => Math.round(v * a + u[i] * (1 - a))); return ((255 << 24) | (r << 16) | (g << 8) | b) >>> 0; }
/** A label that can be read on every one of these faces: tinted if it can be, plain black or white if it has to be. */
export function label(faces: number[], want: number, hue: number, c = 0.03, dark?: boolean): number {
  const worst = (x: number) => Math.min(...faces.map(f => ratio(x, f)));
  dark ??= worst(0xff000000) >= worst(0xffffffff); const steps = Array.from({ length: 24 }, (_, i) => (dark ? 0.34 - i * 0.0148 : 0.9 + i * 0.0043)) as number[];
  for (const l of steps) { const x = ink(l, c, hue); if (worst(x) >= want) return x; }
  return dark ? 0xff000000 : 0xffffffff;
}

// ---- harmonies: where the keys and the accent sit on the colour wheel, in degrees round from the backdrop
export type Harmony = { id: string; n: string; about: string; keys: number; accent: number; quiet?: boolean };
export const HARMONIES: Harmony[] = [
  { id: 'same', n: 'One family', about: 'Shades of one colour. The calmest.', keys: 0, accent: 0 },
  { id: 'near', n: 'Neighbours', about: 'Colours that sit side by side, like aqua and lime.', keys: 24, accent: -52 },
  { id: 'facing', n: 'Opposites', about: 'Two colours from across the wheel. Enter stands out most.', keys: 0, accent: 180 },
  { id: 'split', n: 'Near opposites', about: 'The two either side of the opposite. Lively but softer.', keys: 210, accent: 150 },
  { id: 'three', n: 'Three-way', about: 'Three colours spaced evenly round the wheel.', keys: 240, accent: 120 },
  { id: 'quiet', n: 'Quiet', about: 'Greys, with your colour kept for Enter.', keys: 0, accent: 0, quiet: true },
];
export type Look = { dark: boolean; /** 0 soft, 1 clear, 2 strong */ power: number };
const BACK = { light: [[0.955, 0.018], [0.905, 0.06], [0.82, 0.095]], dark: [[0.2, 0.014], [0.235, 0.034], [0.29, 0.062]] };
const KEYS = { light: [[0.992, 0.004], [0.985, 0.012], [0.965, 0.026]], dark: [[0.335, 0.016], [0.37, 0.034], [0.42, 0.058]] };
const ACC = { light: [[0.76, 0.09], [0.72, 0.135], [0.62, 0.18]], dark: [[0.8, 0.085], [0.8, 0.13], [0.78, 0.17]] };

/** A chosen colour is used as it is where it suits, and in a lighter or darker shade of itself where it would not. */
export function suits(role: Role, c: number, dark: boolean) { const l = lch(c)[0]; return role === 'accent' || (dark ? l <= (role === 'back' ? 0.42 : 0.52) : l >= (role === 'back' ? 0.58 : 0.66)); }
/** A strong colour behind the whole keyboard is tiring, so Soft and Clear use a paler shade of it and Strong uses it as it is. */
export const paler = (role: Role, c: number, look: Look) => role === 'back' && look.power < 2 && lch(c)[1] > BACK[look.dark ? 'dark' : 'light'][look.power][1] * 1.25;
export function trio(picks: Picks, h: Harmony, look: Look, seed: number): Trio {
  const mode = look.dark ? 'dark' : 'light', at = { back: 0, keys: h.keys, accent: h.accent }, own = (['back', 'accent', 'keys'] as Role[]).filter(r => picks[r] !== undefined && lch(picks[r]!)[1] > 0.012);
  const lead = own[0], start = lead ? lch(picks[lead]!)[2] - at[lead] : seed, set = { back: BACK[mode], keys: KEYS[mode], accent: ACC[mode] };
  const out = {} as Trio;
  for (const [r] of ROLES) {
    const p = picks[r], [l, c] = set[r][look.power];
    if (p !== undefined) { const [, pc, ph] = lch(p); out[r] = suits(r, p, look.dark) && !paler(r, p, look) ? solid(p) : ink(l, Math.min(pc, c * 1.25), ph); continue; }
    // With both of the others chosen, the keys lean to one or the other, which gives six different sets of keys.
    const hue = r === 'keys' && picks.back !== undefined && picks.accent !== undefined && (h.id === 'facing' || h.id === 'three') ? lch(picks.accent)[2] : start + at[r];
    // Yellow and lime only look like themselves when they are light.
    const sun = r === 'accent' ? Math.max(0, 1 - Math.abs(((hue - 115 + 900) % 360) - 180) / 45) : 0;
    const c2 = h.quiet && r !== 'accent' ? 0.004 : c + sun * 0.05; let l2 = l + sun * (0.9 - l) * 0.95;
    out[r] = ink(l2, c2, hue);
    // Enter has to stand apart from the backdrop, whatever the two hues are.
    if (r === 'accent') { const way = look.dark || lch(out.back)[0] < 0.5 ? 1 : -1; for (let i = 0; i < 24 && apart(out.accent, out.back) < 0.17; i++) { l2 += way * 0.02; out.accent = ink(l2, c2, hue); } }
  }
  return out;
}

// ---- the whole theme
export type Make = { shape: string; radius: number; /** How solid the keys are, 0.3 to 1. */ body: number; edge: 'auto' | 'none' | 'fine' | 'clear'; strong: boolean };
export type Under = { /** What can lie behind a key: the darkest and lightest parts, and any between. */ tones: number[]; image?: string; scrim: number };
export type Made = { theme: Theme; keys: number; enter: number; special: number; lift: number };
export function build(t: Trio, h: Harmony, look: Look, make: Make, under: Under | null, id: string, name: string): Made {
  const { dark, power } = look, back = lch(t.back), key = lch(t.keys), acc = lch(t.accent), want = make.strong ? 10 : 7, d = dark ? 1 : -1;
  const tones = under?.tones.length ? under.tones : [t.back], on = (face: number) => tones.map(x => over(face, x));
  // Shift, delete and ?123: between the keys and the backdrop, leaning to the harmony's own hue.
  const mod = ink(dark ? Math.max(back[0] + 0.065, back[0] * 0.45 + key[0] * 0.55) : Math.min(key[0] - 0.05, (key[0] * 0.45 + back[0] * 0.55) - 0.035), h.quiet ? 0.006 : Math.min(0.02 + power * 0.028 + 0.012, Math.max(key[1], back[1]) + 0.012), h.quiet ? back[2] : h.keys ? key[2] : back[2]);
  const face = see(t.keys, make.body), modFace = see(mod, Math.min(1, make.body + 0.05)), lift = Math.min(...on(face).map((f, i) => ratio(f, tones[i])));
  const low = Math.min(lift * 0.94, ...on(modFace).map((f, i) => ratio(f, tones[i]))), edge = make.edge === 'auto' ? (low < 1.12 ? 'fine' : 'none') : make.edge;
  const text = label(on(face), want, back[2], 0.03, !dark), modText = label(on(modFace), want, back[2], 0.03, !dark), enterText = label([t.accent], make.strong ? 7 : 4.5, acc[2], 0.04), circle = ink(Math.min(0.99, Math.max(0.05, back[0] + (dark ? 0.09 : back[0] > 0.9 ? -0.05 : 0.07))), back[1], back[2]), disc = under ? see(circle, 0.75) : circle, barText = label([...tones, ...tones.map(x => over(disc, x))], make.strong ? 7 : 4.5, back[2], 0.03, !dark);
  let rim: number | null = null;
  if (edge !== 'none') { const need = edge === 'clear' ? 3 : 1.7; for (let i = 0; i < 40 && rim === null; i++) { const x = ink(key[0] + d * (0.06 + i * 0.022), 0.05, back[2]); if (Math.min(...tones.map(y => ratio(x, y))) >= need) rim = x; } rim ??= text; }
  const theme = {
    id, name, dark, keyOverrides: {}, assets: {},
    boardBackground: under ? see(t.back, under.scrim) : solid(t.back), ...(under?.image ? { backgroundImageBase64: under.image } : {}),
    keyBackground: face, keyText: text, modifierKeyBackground: modFace, modifierKeyText: modText, enterKeyBackground: solid(t.accent), enterKeyText: enterText,
    pressedKeyBackground: ink(key[0] + (dark ? 0.12 : -0.1), Math.max(key[1], 0.03) + 0.04, acc[2]), accent: solid(t.accent), gestureTrailColor: solid(t.accent),
    hintText: label(on(face), 4.5, back[2], 0.05, !dark), popupBackground: ink(dark ? key[0] + 0.05 : 0.995, key[1], key[2]), popupText: label([ink(dark ? key[0] + 0.05 : 0.995, key[1], key[2])], want, back[2]),
    toolbarIcon: barText, suggestionText: barText, toolCircleBackground: disc, chipBackground: under ? see(circle, 0.85) : circle, toolCircleActiveBackground: solid(t.accent),
    keyShape: make.shape, keyCornerRadiusDp: make.radius, ...(rim !== null ? { keyBorderColor: rim, keyBorderWidthDp: edge === 'clear' ? 1.5 : 1 } : {}),
  } as unknown as Theme;
  const least = (x: number, f: number[]) => Math.min(...f.map(y => ratio(x, y)));
  return { theme, keys: least(text, on(face)), special: least(modText, on(modFace)), enter: ratio(enterText, t.accent), lift: rim !== null ? Math.min(...tones.map(y => ratio(rim!, y))) : lift };
}

// ---- a name for a colour, for the theme's own name
const NAMES: [number, string][] = [[18, 'Rose'], [45, 'Coral'], [72, 'Amber'], [100, 'Honey'], [124, 'Lime'], [150, 'Leaf'], [178, 'Mint'], [200, 'Aqua'], [232, 'Sky'], [264, 'Blue'], [292, 'Iris'], [322, 'Plum'], [350, 'Berry'], [361, 'Rose']];
export function called(c: number): string { const [l, k, h] = lch(c); return k < 0.014 ? (l > 0.9 ? 'Chalk' : l < 0.3 ? 'Charcoal' : 'Stone') : NAMES.find(n => h < n[0])![1]; }
export const title = (t: Trio) => { const a = called(t.back), b = called(t.accent); return a === b ? a : `${a} and ${b.toLowerCase()}`; };

// ---- colours from a picture
/** Six colours that are really in the picture and differ from each other, the most telling first. Groups the pixels in OKLab, on the phone. */
export function fromPixels(px: Uint8ClampedArray, many = 6): number[] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 128) pts.push(lab(((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]) >>> 0));
  if (!pts.length) return [];
  const far = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 * 0.6 + (a[1] - b[1]) ** 2 * 2.2 + (a[2] - b[2]) ** 2 * 2.2, K = Math.min(12, pts.length);
  // Start from points far apart, so the same picture always gives the same colours and a small bright subject is not lost.
  const mid = [pts[Math.floor(pts.length / 2)].slice()]; const near = pts.map(p => far(p, mid[0]));
  while (mid.length < K) { let b = 0; near.forEach((v, i) => { if (v > near[b]) b = i; }); if (near[b] < 1e-5) break; mid.push(pts[b].slice()); pts.forEach((p, i) => { near[i] = Math.min(near[i], far(p, mid[mid.length - 1])); }); }
  let n: number[] = [];
  for (let r = 0; r < 12; r++) {
    const sum = mid.map(() => [0, 0, 0]); n = mid.map(() => 0);
    for (const p of pts) { let b = 0, d = Infinity; mid.forEach((m, i) => { const x = far(p, m); if (x < d) { d = x; b = i; } }); n[b]++; p.forEach((v, i) => { sum[b][i] += v; }); }
    mid.forEach((m, i) => { if (n[i]) m.forEach((_, j) => { m[j] = sum[i][j] / n[i]; }); });
  }
  const all = mid.map((m, i) => ({ m, n: n[i] / pts.length, c: Math.hypot(m[1], m[2]) })).filter(x => x.n > 0.004).sort((a, b) => score(b) - score(a)), out: typeof all = [];
  for (const gap of [0.012, 0.004, 0]) for (const x of all) if (out.length < many && !out.includes(x) && out.every(o => far(o.m, x.m) > gap)) out.push(x);
  return out.map(x => ink(x.m[0], x.c, (Math.atan2(x.m[2], x.m[1]) * 180) / Math.PI + 360));
}
const score = (x: { n: number; c: number }) => Math.sqrt(x.n) * (0.25 + Math.min(x.c, 0.2) * 5);
/** Which of a picture's colours suits each part: the most telling one behind, the one that differs most from it for Enter. */
export function castOf(cs: number[], dark: boolean): Picks {
  if (!cs.length) return {};
  const back = cs.find(c => suits('back', c, dark)) ?? cs[0], b = lab(back), far = (c: number) => { const x = lab(c); return Math.hypot(x[1] - b[1], x[2] - b[2]) + 0.6 * lch(c)[1]; };
  return { back, accent: cs.filter(c => c !== back).sort((x, y) => far(y) - far(x))[0] ?? back };
}
