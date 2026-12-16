// What the model offered under an answer: Show me buttons, and proposed changes the person previews, ticks and applies as one undo step.
import { useEffect, useState } from 'react';
import { apply, check, current, useDone, type Change, type Offer } from '../../lib/askchange';
import { helpId } from '../../lib/help';
import { known, range } from '../../lib/preview';
import { loadFields } from '../../lib/redact';
import { holds, showCards, useShow } from '../../lib/showme';
import { useStore } from '../../lib/store';
import { ShowMe } from './ShowMe';

const nice = (f: string, map: Record<string, { title: string }>) => map[f]?.title ?? f.replace(/^theme\./, '').replace(/_/g, ' ');
const say = (f: string, v: unknown) => { const u = (range(f) as { unit?: string } | undefined)?.unit, t = v === undefined ? 'not set' : typeof v === 'string' ? v : JSON.stringify(v); return u && typeof v === 'number' ? `${t} ${u}` : t; };
const useFields = () => { const [m, set] = useState<Record<string, { cls: string; title: string }>>({}); useEffect(() => { void loadFields().then(set); }, []); return m; };

function Show({ field }: { field: string }) {
  const map = useFields(), id = helpId(field), card = showCards.of(field), title = nice(field, map), on = useShow(s => s.shown?.id === id);
  useEffect(() => { holds.add(id); return () => { holds.delete(id); if (useShow.getState().shown?.id === id) useShow.getState().stop(); }; }, [id]);
  const reason = !known(field) ? 'There is no such field.' : !card ? 'No card shows this field. Find it in the Settings card.' : '';
  return <div className="xo-ask-offer">
    {on ? <ShowMe id={id} /> : <button type="button" className="wb-btn" disabled={!!reason} onClick={() => card && useShow.getState().start(id, field, card.id)}>Show me {title}</button>}
    {reason && <p className="wb-note">{reason}</p>}
  </div>;
}

function Proposal({ id, changes }: { id: string; changes: Change[] }) {
  const map = useFields(), doc = useStore(s => s.doc), themeId = useStore(s => s.themeId), done = useDone(s => s.done[id]), sid = `ask:${id}`;
  const creds = new Set(Object.entries(map).filter(([, v]) => v.cls === 'credential').map(([k]) => k));
  const ready = creds.size > 0, rows = changes.map(c => ({ c, bad: check(c, doc, { creds, themeId }) })), [off, setOff] = useState<number[]>([]);
  const ticked = rows.filter((r, i) => !r.bad && !off.includes(i)).map(r => r.c), previewing = useShow(s => s.shown?.id === sid);
  const show = (cs: Change[]) => cs.length ? useShow.getState().preview(sid, Object.fromEntries(cs.map(c => [c.field, c.value]))) : useShow.getState().stop();
  useEffect(() => { if (previewing) show(ticked); }, [off.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (useShow.getState().shown?.id === sid) useShow.getState().stop(); }, [sid]);
  const end = () => { if (previewing) useShow.getState().stop(); };
  if (done) return <p className="wb-note" role="status">{done === 'applied' ? 'Applied. Press Ctrl Z to undo.' : 'Discarded. Nothing was changed.'}</p>;
  return <div className="xo-ask-offer">
    <p className="xo-ask-meta">Proposed changes. Nothing changes until you apply the ticked ones.</p>
    <ul className="xo-ask-changes">{rows.map(({ c, bad }, i) => <li key={i} data-bad={bad ? '' : undefined}>
      <label><input type="checkbox" className="wb-toggle" disabled={!!bad} checked={!bad && !off.includes(i)} onChange={e => setOff(o => e.target.checked ? o.filter(x => x !== i) : [...o, i])} />
        <b>{nice(c.field, map)}</b></label>
      <span>{doc && !bad ? say(c.field, current(doc, c.field, themeId)) : '-'} to {say(c.field, c.value)}</span>
      <span className="xo-ask-meta">{bad ?? c.why}</span>
    </li>)}</ul>
    {!ready && <p className="wb-note">Apply is off until the field list has loaded. Wait a moment, or reload the page.</p>}
    <div className="xo-ask-bar">
      <button type="button" className="wb-btn" aria-pressed={previewing} disabled={!ticked.length} onClick={() => previewing ? end() : show(ticked)}>Preview</button>
      <button type="button" className="wb-btn wb-btn-primary" disabled={!ready || !ticked.length} onClick={() => { end(); useStore.getState().edit(d => { apply(d, ticked, { creds, themeId }); }); useDone.getState().mark(id, 'applied'); }}>Apply the ticked changes</button>
      <button type="button" className="wb-btn" onClick={() => { end(); useDone.getState().mark(id, 'discarded'); }}>Discard</button>
    </div>
  </div>;
}

export const Offers = ({ offers }: { offers: Offer[] }) => <>{offers.map(o => o.kind === 'show' ? <Show key={o.id} field={o.field} /> : <Proposal key={o.id} id={o.id} changes={o.changes} />)}</>;
