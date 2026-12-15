// Reading settings, pure: types, limits, the font caps table, cleaning of saved values, greyed controls, the CSS variables and presets.
export const THEMES = ['app', 'paper', 'sepia', 'night'] as const;
export const FONT_IDS = ['interface', 'roboto-flex', 'literata', 'atkinson', 'own'] as const;
export type Theme = (typeof THEMES)[number];
export type FontId = (typeof FONT_IDS)[number];
export type Face = FontId | 'mono';
export type NumKey = 'size' | 'lineHeight' | 'measure' | 'width' | 'weight' | 'tracking' | 'wordSpacing' | 'paraSpacing' | 'columns' | 'grade' | 'tableSize' | 'codeSize';
export type Reading = {
  theme: Theme; font: FontId; ownFont: string; size: number; lineHeight: number; measure: number | null; width: number; weight: number; tracking: number;
  wordSpacing: number; paraSpacing: number; align: 'start' | 'justify'; hyphens: boolean; columns: number; opsz: boolean; grade: number;
  text: string | null; background: string | null; link: string | null; tableSize: number | null; codeSize: number | null; tableFont: Face | null; codeFont: Face | null;
};
export type Preset = { name: string; reading: Reading };

// The entry's size is 12 px today, so 12 is the default and an untouched bar changes nothing.
export const LIMITS: Record<NumKey, { min: number; max: number; step: number; def: number | null }> = {
  size: { min: 10, max: 40, step: 1, def: 12 }, lineHeight: { min: 1, max: 2.4, step: 0.05, def: 1.45 }, measure: { min: 30, max: 160, step: 5, def: null },
  width: { min: 25, max: 151, step: 1, def: 100 }, weight: { min: 100, max: 1000, step: 10, def: 400 }, tracking: { min: -0.05, max: 0.3, step: 0.01, def: 0 },
  wordSpacing: { min: 0, max: 0.6, step: 0.02, def: 0 }, paraSpacing: { min: 0, max: 2, step: 0.05, def: 0.5 }, columns: { min: 1, max: 4, step: 1, def: 1 },
  grade: { min: -200, max: 150, step: 10, def: 0 }, tableSize: { min: 10, max: 40, step: 1, def: null }, codeSize: { min: 10, max: 40, step: 1, def: null },
};
const NUMS = Object.keys(LIMITS) as NumKey[];
export const DEFAULTS = { theme: 'app', font: 'interface', ownFont: '', ...Object.fromEntries(NUMS.map(k => [k, LIMITS[k].def])), align: 'start', hyphens: false, opsz: true,
  text: null, background: null, link: null, tableFont: null, codeFont: null } as Reading;

type Font = { label: string; face: string; fallback: string; weight: [number, number]; width: boolean; opsz: boolean; grade: boolean };
export const FONTS: Record<FontId, Font> = {
  interface: { label: 'Figtree', face: 'Figtree Variable', fallback: 'sans-serif', weight: [300, 900], width: false, opsz: false, grade: false },
  'roboto-flex': { label: 'Roboto Flex', face: 'Roboto Flex Variable', fallback: 'sans-serif', weight: [100, 1000], width: true, opsz: true, grade: true },
  literata: { label: 'Literata', face: 'Literata Variable', fallback: 'serif', weight: [200, 900], width: false, opsz: true, grade: false },
  atkinson: { label: 'Atkinson Hyperlegible Next', face: 'Atkinson Hyperlegible Next Variable', fallback: 'sans-serif', weight: [200, 800], width: false, opsz: false, grade: false },
  own: { label: 'An installed font', face: '', fallback: 'sans-serif', weight: [100, 1000], width: false, opsz: false, grade: false },
};

export const familyOf = (id: Face, own = ''): string | null => id === 'mono' ? 'var(--wb-mono)' : id === 'interface' ? 'var(--wb-sans)'
  : id === 'own' ? own.trim() ? `"${own.trim()}", var(--wb-sans)` : null : `'${FONTS[id].face}', ${FONTS[id].fallback}`;

const round = (x: number) => +x.toFixed(4);
export const snap = (k: NumKey, x: unknown): number | null => {
  const { min, max, step, def } = LIMITS[k];
  return typeof x === 'number' && Number.isFinite(x) ? round(Math.min(max, Math.max(min, min + Math.round((x - min) / step) * step))) : def;
};
const pick = <T extends string>(x: unknown, list: readonly T[], def: T) => list.includes(x as T) ? x as T : def;
const colour = (x: unknown) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) ? x.toLowerCase() : null;
const FACES: readonly Face[] = [...FONT_IDS, 'mono'];

export function clean(v: unknown): Reading {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, d = DEFAULTS;
  return { ...Object.fromEntries(NUMS.map(k => [k, snap(k, o[k])])) as Pick<Reading, NumKey>,
    theme: pick(o.theme, THEMES, d.theme), font: pick(o.font, FONT_IDS, d.font), ownFont: typeof o.ownFont === 'string' ? o.ownFont.replace(/["\\;{}<>]/g, '').slice(0, 60) : d.ownFont,
    align: pick(o.align, ['start', 'justify'], d.align), hyphens: typeof o.hyphens === 'boolean' ? o.hyphens : d.hyphens, opsz: typeof o.opsz === 'boolean' ? o.opsz : d.opsz,
    text: colour(o.text), background: colour(o.background), link: colour(o.link),
    tableFont: FACES.includes(o.tableFont as Face) ? o.tableFont as Face : null, codeFont: FACES.includes(o.codeFont as Face) ? o.codeFont as Face : null };
}

export type Axis = 'width' | 'opsz' | 'grade';
const AXES: [Axis, string][] = [['width', 'width axis'], ['opsz', 'optical size axis'], ['grade', 'grade axis']];
// The controls the chosen font cannot honour, with the reason to show.
export const greyed = (r: Reading): Partial<Record<Axis, string>> => Object.fromEntries(AXES.filter(([a]) => !FONTS[r.font][a])
  .map(([a, n]) => [a, r.font === 'own' ? `An installed font's ${n} is not known, so this stays off.` : `${FONTS[r.font].label} has no ${n}.`]));

const px = (n: number) => `calc(${n}px * var(--wb-tscale, 1))`, em = (n: number) => `${n}em`;
const NUM_VARS: [NumKey, string, (n: number) => string][] = [['size', 'size', px], ['lineHeight', 'lh', String], ['measure', 'measure', n => `${n}ch`], ['width', 'width', n => `${n}%`],
  ['tracking', 'track', em], ['wordSpacing', 'word', em], ['paraSpacing', 'gap', em], ['columns', 'cols', String], ['tableSize', 'table-size', px], ['codeSize', 'code-size', px]];

// Only a changed setting becomes a variable, so an untouched bar leaves every rule on its own fallback. A greyed control never does.
export function toVars(r: Reading): Record<string, string> {
  const g = greyed(r), v: Record<string, string> = {}, d = DEFAULTS, [lo, hi] = FONTS[r.font].weight, w = Math.min(hi, Math.max(lo, r.weight));
  for (const [k, n, f] of NUM_VARS) if (r[k] !== null && r[k] !== d[k] && !(k === 'width' && g.width)) v[`--xo-read-${n}`] = f(r[k]);
  if (r.size !== d.size) v['--xo-read-title'] = px(round(r.size * 14 / 12));
  if (w !== d.weight) v['--xo-read-weight'] = String(w);
  if (r.align !== d.align) v['--xo-read-align'] = r.align;
  if (r.hyphens) v['--xo-read-hyphens'] = 'auto';
  if (!r.opsz && !g.opsz) v['--xo-read-opsz'] = 'none';
  if (r.grade !== d.grade && !g.grade) v['--xo-read-grade'] = `"GRAD" ${r.grade}`;
  const fam = r.font === 'interface' ? null : familyOf(r.font, r.ownFont), table = r.tableFont && familyOf(r.tableFont, r.ownFont), code = r.codeFont && familyOf(r.codeFont, r.ownFont);
  if (fam) v['--xo-read-font'] = fam;
  if (table) v['--xo-read-table-font'] = table;
  if (code) v['--xo-read-code-font'] = code;
  for (const [k, n] of [['text', 'text'], ['background', 'bg'], ['link', 'link']] as const) if (r[k]) v[`--xo-read-${n}`] = r[k];
  return v;
}

export const savePreset = (list: Preset[], name: string, r: Reading): Preset[] => {
  const n = name.trim().slice(0, 40), at = list.findIndex(p => p.name === n), p = { name: n, reading: clean(r) };
  return !n ? list : at < 0 ? [...list, p] : list.map((q, i) => i === at ? p : q);
};
export const deletePreset = (list: Preset[], name: string) => list.filter(p => p.name !== name);
export const applyPreset = (list: Preset[], name: string): Reading | undefined => { const p = list.find(q => q.name === name); return p && clean(p.reading); };
export const cleanPresets = (v: unknown): Preset[] => Array.isArray(v)
  ? v.reduce<Preset[]>((a, p) => typeof p?.name === 'string' ? savePreset(a, p.name, clean(p.reading)) : a, []) : [];
