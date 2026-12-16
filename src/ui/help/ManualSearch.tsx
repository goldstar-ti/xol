// The reader's search box and its results. The index loads on the first keystroke. Enter opens the first result, the arrow keys move.
import { useEffect, useState, type KeyboardEvent } from 'react';
import { loadSearch } from '../../lib/manualload';
import { glossary, pieces, snippet, type Term } from '../../lib/manualnav';
import { queryTerms, search, type Hit, type Ix } from '../../lib/search';

export type Pick = { path: string; anchor: string };
type Row = { key: string; title: string; heading: string; text: string; pick: Pick };

const LIMIT = 12;

export function useSearch(terms: Term[]) {
  const [q, setQ] = useState(''), [ix, setIx] = useState<Ix>(), [failed, setFailed] = useState(false), [at, setAt] = useState(0);
  useEffect(() => {
    if (!q.trim() || ix) return;
    let live = true;
    void loadSearch().then(v => { if (live) { setIx(v); setFailed(!v); } });
    return () => { live = false; };
  }, [q, ix]);
  const state = !q.trim() || ix ? 'idle' : failed ? 'failed' : 'loading', t = queryTerms(q), hits: Hit[] = ix && q.trim() ? search(ix, q, LIMIT) : [];
  const rows: Row[] = [
    ...(q.trim() ? glossary(terms, q).slice(0, 4).map(g => ({ key: `g:${g.term}`, title: 'Glossary', heading: g.term, text: g.meaning, pick: { path: '@glossary', anchor: g.term } })) : []),
    ...hits.map(h => ({ key: `${h.path}#${h.anchor}`, title: h.title, heading: h.heading, text: h.text, pick: { path: h.path, anchor: h.anchor } })),
  ];
  return { q, setQ: (v: string) => { setQ(v); setAt(0); }, rows, at, setAt, state, terms: t };
}

export type Search = ReturnType<typeof useSearch>;

export function SearchBox({ s, onPick }: { s: Search; onPick(p: Pick): void }) {
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && s.rows.length) { e.preventDefault(); onPick(s.rows[s.at].pick); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); s.setAt(Math.max(0, Math.min(s.rows.length - 1, s.at + (e.key === 'ArrowDown' ? 1 : -1)))); }
    else if (e.key === 'Escape' && s.q) { e.stopPropagation(); s.setQ(''); }
  };
  return <input className="wb-text xo-mr-search" type="search" placeholder="Search the manual" aria-label="Search the manual" value={s.q} onChange={e => s.setQ(e.target.value)} onKeyDown={key} />;
}

export function SearchResults({ s, onPick }: { s: Search; onPick(p: Pick): void }) {
  if (s.state === 'loading') return <p className="wb-intro">Searching the manual.</p>;
  if (s.state === 'failed') return <p className="wb-intro">The manual search could not load. Check your connection, then search again.</p>;
  if (!s.rows.length) return <p className="wb-intro">Nothing in the manual matches. Try fewer or different words.</p>;
  return <ul className="xo-mr-hits" aria-label="Search results">{s.rows.map((r, i) => <li key={r.key}>
    <button className="xo-mr-hit" aria-current={i === s.at ? 'true' : undefined} onClick={() => onPick(r.pick)} onMouseEnter={() => s.setAt(i)}>
      <span className="xo-mr-hit-title">{r.title}{r.heading && <> <span className="xo-mr-hit-sep">/</span> {r.heading}</>}</span>
      <span className="xo-mr-hit-text">{pieces(snippet(r.text, s.terms, 140)).map((p, j) => p.mark ? <mark key={j}>{p.t}</mark> : p.t)}</span>
    </button>
  </li>)}</ul>;
}
