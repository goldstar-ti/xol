// file: src/lib/names.ts
// Layout name builder: a fixed prefix, random words and tags read from the layout, in the order PJ picks.
import type { Layout } from './types';

export type Part = 'prefix' | 'words' | 'top' | 'lang' | 'rows' | 'num' | 'date' | 'seq';
export type NameOpts = { parts: Part[]; prefix: string; sep: string; case: 'lower' | 'title' | 'keep'; words: 1 | 2 };
export const PARTS: Part[] = ['prefix', 'words', 'top', 'lang', 'rows', 'num', 'date', 'seq'];
export const DEFAULT_NAME_OPTS: NameOpts = { parts: ['prefix', 'words', 'top', 'lang'], prefix: 'p', sep: '-', case: 'lower', words: 2 };

export const ADJECTIVES = ['amber', 'quiet', 'copper', 'velvet', 'brisk', 'silver', 'lucky', 'mellow', 'nimble', 'swift', 'cosy', 'crisp',
  'dusky', 'gentle', 'golden', 'hazel', 'ivory', 'jolly', 'lunar', 'misty', 'nifty', 'olive', 'plucky', 'rapid', 'rustic', 'sable', 'snappy',
  'solar', 'sunny', 'tidy', 'umber', 'vivid', 'witty', 'zesty', 'tawny', 'bold', 'calm', 'deft', 'fleet', 'keen'];
export const NOUNS = ['heron', 'lantern', 'finch', 'thumb', 'quill', 'otter', 'comet', 'pebble', 'falcon', 'maple', 'harbour', 'kestrel',
  'meadow', 'nib', 'orchid', 'parrot', 'quokka', 'raven', 'sparrow', 'tablet', 'tide', 'wren', 'willow', 'anchor', 'badger', 'cedar',
  'cipher', 'drum', 'ember', 'glyph', 'grove', 'ink', 'jay', 'ledger', 'lynx', 'marble', 'pixel', 'ribbon', 'scroll', 'tapir'];

// Top rows of named layouts, compared on the first 6 characters.
const KNOWN: Record<string, string> = { QWERTY: 'QWERTY', AZERTY: 'AZERTY', QWERTZ: 'QWERTZ', "',.PYF": 'Dvorak', PYFGCR: 'Dvorak', QWFPGJ: 'Colemak', QWFPBJ: 'Colemak-DH' };

const letters = (l: Layout | null) => l?.layers?.letters;
export function topRow(l: Layout | null): string {
  const row = letters(l)?.rows?.[0] ?? [];
  const s = row.map(k => k.label ?? '').filter(c => [...c].length === 1 && c.trim()).slice(0, 6).join('').toUpperCase();
  return s ? KNOWN[s] ?? s : '';
}
const pick = <T,>(xs: T[], rand: () => number) => xs[Math.floor(rand() * xs.length) % xs.length];
const yymmdd = (d: Date) => [d.getFullYear() % 100, d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('');

function tag(p: Part, l: Layout | null, o: NameOpts, rand: () => number, now: Date): string {
  const L = letters(l);
  switch (p) {
    case 'prefix': return o.prefix.trim();
    case 'words': return (o.words === 1 ? [pick(NOUNS, rand)] : [pick(ADJECTIVES, rand), pick(NOUNS, rand)]).join(o.sep);
    case 'top': return topRow(l);
    case 'lang': return l?.langId ?? '';
    case 'rows': return L ? `${L.rows.length + (L.numberRow?.length ? 1 : 0)}r` : '';
    case 'num': return L?.numberRow?.length ? 'num' : '';
    case 'date': return yymmdd(now);
    case 'seq': return '';             // numbered by buildName
  }
}
const cased = (s: string, c: NameOpts['case']) =>
  c === 'lower' ? s.toLowerCase() : c === 'title' ? s.replace(/(^|[^\p{L}\p{N}'])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : s;

// Build a name from the parts in `o.parts`, in that order, that is not in `taken`. Empty parts are skipped.
// `seq` is numbered from 1 where it stands; without it, a clash gets -2, -3 ... at the end.
export function buildName(l: Layout | null, o: NameOpts, taken: string[], rand: () => number = Math.random, now = new Date()): string {
  const used = new Set(taken.map(t => t.toLowerCase()));
  const free = (n: string) => !used.has(n.toLowerCase());
  const draw = () => o.parts.map(p => tag(p, l, o, rand, now));
  const join = (tags: string[], n: number | null) => cased(tags.map((t, i) => o.parts[i] === 'seq' ? (n === null ? '' : String(n)) : t)
    .filter(Boolean).join(o.sep), o.case) || 'layout';
  const seq = o.parts.includes('seq');
  let tags = draw();
  for (let i = 0; i < 20 && !seq && o.parts.includes('words') && !free(join(tags, null)); i++) tags = draw();
  if (seq) for (let n = 1; ; n++) { const c = join(tags, n); if (free(c)) return c; }
  const base = join(tags, null);
  if (free(base)) return base;
  for (let n = 2; ; n++) { const c = `${base}${o.sep}${n}`; if (free(c)) return c; }
}

const KEY = 'xol.nameOpts';
export function loadNameOpts(): NameOpts {
  try {
    const o = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? 'null');
    if (!o || typeof o !== 'object') return { ...DEFAULT_NAME_OPTS };
    const m = { ...DEFAULT_NAME_OPTS, ...o };
    m.parts = Array.isArray(o.parts) ? o.parts.filter((p: string) => PARTS.includes(p as Part)) : DEFAULT_NAME_OPTS.parts;
    return m;
  } catch { return { ...DEFAULT_NAME_OPTS }; }
}
export const saveNameOpts = (o: NameOpts) => { try { globalThis.localStorage?.setItem(KEY, JSON.stringify(o)); } catch { /* storage full or blocked */ } };
