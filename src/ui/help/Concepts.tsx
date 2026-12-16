// The concept guide and the glossary, from src/schema/help/concepts.json when the survey run has written it.
import { useState } from 'react';
import { glossary, type Term } from '../../lib/manualnav';

export type ConceptData = { guide: string[]; glossary: Term[]; dependencies: { from: string; to: string; note: string }[] };
const files = import.meta.glob('../../schema/help/concepts.json', { import: 'default' }) as Record<string, () => Promise<ConceptData>>;
export const loadConcepts = (): Promise<ConceptData | undefined> => Object.values(files)[0]?.().catch(() => undefined) ?? Promise.resolve(undefined);

const MISSING = 'The concept guide and glossary have not been written yet. They come from the survey run (npm run helpgen -- survey).';

export function Concepts({ data }: { data?: ConceptData }) {
  if (!data) return <p className="wb-intro">{MISSING}</p>;
  return <div className="xo-mt-text"><h3 className="xo-mt-h">Concepts</h3>{data.guide.map((g, i) => <p key={i}>{g}</p>)}</div>;
}

export function Glossary({ data, start = '' }: { data?: ConceptData; start?: string }) {
  const [q, setQ] = useState(start);
  if (!data) return <p className="wb-intro">{MISSING}</p>;
  const shown = glossary(data.glossary, q);
  return <div className="xo-mt-text">
    <h3 className="xo-mt-h">Glossary</h3>
    <input className="wb-text" type="search" placeholder="Filter terms" aria-label="Filter glossary terms" value={q} onChange={e => setQ(e.target.value)} />
    {shown.length ? <dl className="xo-mr-gloss">{shown.map(t => <div key={t.term}><dt data-anchor={t.term}>{t.term}</dt><dd>{t.meaning}</dd></div>)}</dl> : <p className="wb-intro">No glossary term matches. Clear the filter to see them all.</p>}
  </div>;
}
