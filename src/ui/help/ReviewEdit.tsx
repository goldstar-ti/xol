// The two small forms on the review card: edit an entry's text by hand, and note why it did not help.
import { useState } from 'react';
import { rows, type Edit } from '../../lib/helpreview';
import type { Entry } from '../../lib/helptypes';

const Area = ({ label, value, set }: { label: string; value: string; set(v: string): void }) =>
  <label className="xo-help-field"><span>{label}</span><textarea className="wb-text" rows={3} value={value} onChange={e => set(e.target.value)} /></label>;

export function ReviewEdit({ entry, start, onSave, onCancel }: { entry: Entry; start: Entry; onSave(e: Edit): void; onCancel(): void }) {
  const [summary, setSummary] = useState(start.summary), [tryIt, setTryIt] = useState(start.tryIt), was = rows(entry), [vals, setVals] = useState(rows(start).map(r => r.meaning));
  const save = () => onSave({
    ...(summary !== entry.summary && { summary }), ...(tryIt !== entry.tryIt && { tryIt }),
    ...(vals.some((v, i) => v !== was[i].meaning) && { values: was.map((r, i) => ({ value: r.value, meaning: vals[i] })) }),
  });
  return <form className="xo-help-form" onSubmit={e => { e.preventDefault(); save(); }}>
    <Area label="Summary" value={summary} set={setSummary} />
    <Area label="Try it" value={tryIt} set={setTryIt} />
    {was.map((r, i) => <Area key={r.value} label={`What ${r.value} does`} value={vals[i]} set={v => setVals(vals.map((x, j) => j === i ? v : x))} />)}
    <div className="wb-dialog-actions">
      <button type="button" className="wb-btn" onClick={onCancel}>Cancel</button>
      <button type="submit" className="wb-btn wb-btn-primary">Save edit</button>
    </div>
  </form>;
}

export function NoteEdit({ start, onSave, onCancel }: { start: string; onSave(t: string): void; onCancel(): void }) {
  const [text, setText] = useState(start);
  return <form className="xo-help-form" onSubmit={e => { e.preventDefault(); onSave(text.trim()); }}>
    <Area label="What did not help" value={text} set={setText} />
    <div className="wb-dialog-actions">
      <button type="button" className="wb-btn" onClick={onCancel}>Cancel</button>
      <button type="submit" className="wb-btn wb-btn-primary">Save note</button>
    </div>
  </form>;
}
