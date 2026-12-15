// The two panels the reading bar opens besides a control's own editor: every other control, and the saved presets.
import { useState } from 'react';
import { greyed, type Reading } from '../../lib/reading';
import { useReading } from '../../lib/readstate';
import { CTLS, label, SIX } from './ReadingControls';
import { Editor, type Set } from './ReadingParts';

export function More({ r, set }: { r: Reading; set: Set }) {
  const grey = greyed(r);
  return <div className="xo-readcol">
    {CTLS.filter(c => !SIX.includes(c.key)).map(c => <div key={c.key} className="xo-readmore">
      <span className="xo-readlabel">{label(c)}</span>
      {c.axis && grey[c.axis] ? <span className="xo-readnote">{grey[c.axis]}</span> : <Editor c={c} r={r} set={set} />}
    </div>)}
  </div>;
}

export function Presets() {
  const { presets, save, apply, remove } = useReading(), [name, setName] = useState('');
  const add = () => { if (name.trim()) { save(name); setName(''); } };
  return <div className="xo-readcol">
    {presets.length === 0 && <p className="xo-readnote">No presets are saved yet. Type a name, then press Save these settings.</p>}
    {presets.map(p => <div key={p.name} className="xo-readrow">
      <button type="button" className="wb-btn" onClick={() => apply(p.name)}>Apply {p.name}</button>
      <button type="button" className="wb-btn wb-btn-danger" onClick={() => remove(p.name)}>Delete {p.name}</button>
    </div>)}
    <div className="xo-readrow">
      <input className="wb-text" aria-label="Preset name" placeholder="Preset name" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
      <button type="button" className="wb-btn wb-btn-primary" disabled={!name.trim()} onClick={add}>Save these settings</button>
    </div>
  </div>;
}
