// The Help review card: read the generated entries by status, see their evidence, edit, approve and export notes for `npm run helpgen -- apply`.
import { useEffect, useMemo, useState } from 'react';
import { areaNames, loadArea, loadReleases, useReview } from '../../lib/help';
import { approve, exportNotes, group, readiness, reviewSample, saveEdit, saveNote, view, type State } from '../../lib/helpreview';
import type { Entry } from '../../lib/helptypes';
import { fileName, saveFile, stamp } from '../../lib/io';
import { Head, Seg } from '../wb';
import { HelpEntry } from './HelpEntry';
import { NoteEdit, ReviewEdit } from './ReviewEdit';

const SITE = 'https://wmkeyboard.pages.dev/', cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function HelpReview() {
  const names = useMemo(() => areaNames(), []), [area, setArea] = useState(names[0] ?? ''), [all, setAll] = useState<Entry[]>([]), [q, setQ] = useState(''), [pick, setPick] = useState(''), [mode, setMode] = useState<'edit' | 'note'>(), [only, setOnly] = useState(false), [released, setReleased] = useState<Record<string, string>>({});
  const { s, set } = useReview();
  useEffect(() => { if (area) void loadArea(area).then(setAll); }, [area]);
  useEffect(() => { void loadReleases().then(setReleased); }, []);
  if (!names.length) return <p className="wb-empty">No help entries have been generated yet. Run npm run helpgen -- estimate --area keys in the project folder to see the cost, then send and collect, and reopen this card.</p>;
  const groups = group(only ? reviewSample(all, area) : all, s, q), first = groups.flatMap(g => g.entries)[0], gen = all.find(e => e.id === pick) ?? all.find(e => e.id === first?.id), cur = gen && view(gen, s), rec = gen && s[gen.id];
  const choose = (id: string) => { setPick(id); setMode(undefined); };
  const keep = (f: (x: State) => State) => { set(f); setMode(undefined); };
  const out = () => saveFile(fileName(`help-notes-${stamp()}`, 'json'), JSON.stringify(exportNotes(s), null, 1));
  return <div className="xo-bleed xo-help-review">
    <div className="xo-help-list">
      <div className="xo-block xo-inset">
        {names.length > 1 && <Seg label="Area" options={names} value={area} onChange={a => { setArea(a); setMode(undefined); }} />}
        <Seg label="Show" options={['All', 'Sample']} value={only ? 'Sample' : 'All'} onChange={v => setOnly(v === 'Sample')} />
        <input className="wb-text" type="search" placeholder="Filter entries by text" aria-label="Filter entries" value={q} onChange={e => setQ(e.target.value)} />
        <p className="wb-intro" data-testid="readiness">{readiness(area, all, s, released[area])}</p>
        <p className="wb-intro">{groups.map(g => `${cap(g.status)} ${g.entries.length}`).join(', ')}.</p>
      </div>
      <div className="xo-scroll xo-help-groups">
        {groups.filter(g => g.entries.length).map(g => <section key={g.status}>
          <Head title={cap(g.status)} note={String(g.entries.length)} />
          <div className="xo-list">{g.entries.map(e => <button key={e.id} className="xo-item" aria-current={e.id === cur?.id || undefined} onClick={() => choose(e.id)}><span>{e.title}</span><small>{e.id}</small></button>)}</div>
        </section>)}
        {!groups.some(g => g.entries.length) && <p className="wb-empty">{all.length ? 'No entry matches the filter. Clear it to see every entry.' : 'This area has no entries yet. Run npm run helpgen -- send for it, then collect.'}</p>}
      </div>
    </div>
    <div className="xo-scroll xo-help-detail">
      {cur && gen && <>
        <HelpEntry entry={cur} go={(p, a) => window.open(`${SITE}${p}/#${a}`, '_blank', 'noreferrer')} onOpen={choose} />
        <section className="xo-help-sec"><h4>Evidence</h4>
          <dl className="xo-help-values">
            <div><dt>Basis</dt><dd>{gen.basis}</dd></div>
            {gen.reasons?.length ? <div><dt>Checker reasons</dt><dd>{gen.reasons.join(' ')}</dd></div> : null}
            <div><dt>Source hash</dt><dd><code>{gen.sourceHash}</code></dd></div>
            <div><dt>Manual sections</dt><dd>{gen.manual.length ? gen.manual.map(m => `${m.page}#${m.anchor}`).join(', ') : 'None cited.'}</dd></div>
            {rec?.note && <div><dt>Your note</dt><dd>{rec.note}</dd></div>}
          </dl>
        </section>
        {mode === 'edit' && <ReviewEdit entry={gen} start={cur} onCancel={() => setMode(undefined)} onSave={ed => keep(x => saveEdit(x, gen, area, ed))} />}
        {mode === 'note' && <NoteEdit start={rec?.note ?? ''} onCancel={() => setMode(undefined)} onSave={t => keep(x => saveNote(x, gen, area, t))} />}
        <div className="xo-cluster">
          <button className="wb-btn wb-btn-primary" disabled={cur.status === 'approved'} onClick={() => set(x => approve(x, gen, area))}>Approve</button>
          <button className="wb-btn" onClick={() => setMode('edit')}>Edit text</button>
          <button className="wb-btn" onClick={() => setMode('note')}>Note that it did not help</button>
          <button className="wb-btn" disabled={!Object.keys(s).length} data-tip={Object.keys(s).length ? undefined : 'Approve, edit or add a note first'} onClick={() => void out()}>Export notes</button>
        </div>
      </>}
    </div>
  </div>;
}
