// Pure helpers for the manual reader: the contents grouping, search snippets, the glossary filter and the reader's page references.
import { HAN, queryTerms, tokenize } from './search';

export type Entry = { path: string; title: string; description?: string; order?: number; sections: { id: string; depth: number; heading: string }[] };
export type Group = { name: string; label: string; pages: Entry[] };
export type Term = { term: string; meaning: string };
export type Snip = { text: string; marks: [number, number][] };

const label = (s: string) => { const t = s.replace(/-/g, ' '); return t[0].toUpperCase() + t.slice(1); };

// Pages grouped by their first path segment (the home page first, then A to Z), each group by order, then title.
export function groups(index: Entry[]): Group[] {
  const by = new Map<string, Entry[]>();
  for (const e of index) by.set(e.path.split('/')[0], [...by.get(e.path.split('/')[0]) ?? [], e]);
  return [...by].sort(([a], [b]) => a === 'index' ? -1 : b === 'index' ? 1 : a < b ? -1 : 1)
    .map(([name, pages]) => ({ name, label: name === 'index' ? 'Start here' : label(name), pages: [...pages].sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999) || a.title.localeCompare(b.title)) }));
}

export const homeOf = (index: Entry[]) => (index.find(e => e.path === 'index') ?? index[0])?.path;

// A reader location is "path" or "path#anchor".
export const ref = (path: string, anchor = '') => anchor ? `${path}#${anchor}` : path;
export const unref = (r: string): [string, string] => { const i = r.indexOf('#'); return i < 0 ? [r, ''] : [r.slice(0, i), r.slice(i + 1)]; };

// About n characters of text around the first match, with the matched words as [start, end) ranges in the returned text.
export function snippet(text: string, terms: string[], n: number): Snip {
  const want = new Set(terms), found: [number, number][] = [];
  for (const m of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    const at = m.index!;
    if (HAN.test(m[0])) [...m[0]].forEach((c, i) => { if (want.has(c)) found.push([at + i, at + i + c.length]); });
    else if (tokenize(m[0]).some(t => want.has(t))) found.push([at, at + m[0].length]);
  }
  const first = found[0]?.[0] ?? 0;
  let from = Math.max(0, first - Math.floor(n / 4));
  if (from > 0) { const sp = text.indexOf(' ', from); if (sp >= 0 && sp < first) from = sp + 1; }
  const to = Math.min(text.length, from + n), cut = text.slice(from, to), pre = from > 0 ? '… ' : '', post = to < text.length ? ' …' : '';
  return { text: `${pre}${cut}${post}`, marks: found.filter(([s, e]) => s >= from && e <= to).map(([s, e]) => [s - from + pre.length, e - from + pre.length]) };
}

// The text split into plain and marked pieces, ready to draw.
export function pieces(s: Snip): { t: string; mark: boolean }[] {
  const out: { t: string; mark: boolean }[] = [];
  let at = 0;
  for (const [a, b] of s.marks) { if (a > at) out.push({ t: s.text.slice(at, a), mark: false }); out.push({ t: s.text.slice(a, b), mark: true }); at = b; }
  if (at < s.text.length) out.push({ t: s.text.slice(at), mark: false });
  return out;
}

export const byTerm = (g: Term[]) => [...g].sort((a, b) => a.term.localeCompare(b.term));

// The glossary terms a query names: the term contains it, or they share a search word.
export function glossary(g: Term[], query: string): Term[] {
  const q = query.trim().toLowerCase(), words = new Set(queryTerms(q));
  if (!q) return byTerm(g);
  return byTerm(g.filter(x => x.term.toLowerCase().includes(q) || tokenize(x.term).some(t => words.has(t))));
}
