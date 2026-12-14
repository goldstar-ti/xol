// Choose the Android key a Send key action presses: listen for a key, find it by name, or type the numbers.
import { useState } from 'react';
import { EVENT_CODES, findCodes, nameOf } from '../../lib/keycodes';
import { ACTION_EXTRA } from '../../schema/key.fields';
import { Field } from '../Field';
import { Seg } from '../wb';

const TABS = ['Press a key', 'Find by name', 'Type the numbers'];
type Props = { keyCode: number | undefined; meta: number | undefined; onChange(p: { keyCode?: number; meta?: number }): void };

export function HardwareKey({ keyCode, meta, onChange }: Props) {
  const [tab, setTab] = useState(TABS[0]), [q, setQ] = useState(''), [listening, setListening] = useState(false), [note, setNote] = useState('');
  const heard = (e: React.KeyboardEvent) => {
    if (!listening) return;
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'keyup') return;
    const code = EVENT_CODES[e.code];
    if (code === undefined) return setNote(`The key ${e.code} has no recorded Android code. Choose it in Find by name.`);
    onChange({ keyCode: code }); setNote(''); setListening(false);
  };
  const name = nameOf(keyCode);
  return <div className="xo-wiz-fields">
    <Seg label="How to choose the key" options={TABS} value={tab} onChange={setTab} />
    {tab === TABS[0] && <>
      <button className="wb-btn" aria-pressed={listening} onClick={() => { setListening(on => !on); setNote(''); }} onKeyDown={heard} onKeyUp={heard} onBlur={() => setListening(false)}>
        {listening ? 'Press a key now' : 'Listen for a key'}</button>
      <p className="wb-intro">Escape closes the wizard, so it cannot be listened for. Choose Escape in Find by name.</p>
      {note && <p className="wb-alert" role="status">{note}</p>}</>}
    {tab === TABS[1] && <>
      <input className="wb-text" aria-label="Search key names" placeholder="Search by name or number" value={q} onChange={e => setQ(e.target.value)} />
      <div className="xo-wiz-list">{findCodes(q).map(x => <button key={x.code} className="wb-btn" aria-pressed={x.code === keyCode} data-tip={x.source}
        onClick={() => onChange({ keyCode: x.code })}>{x.name} ({x.code})</button>)}</div>
      {!findCodes(q).length && <p className="wb-empty">No key has that name. Clear the search to see the whole list.</p>}</>}
    {tab === TABS[2] && ACTION_EXTRA.send_key.map(f => <Field row key={f.k} f={f} value={f.k === 'keyCode' ? keyCode : meta} onChange={v => v != null && onChange({ [f.k]: v })} />)}
    <p className="wb-intro">{keyCode === undefined ? 'No key is chosen yet.' : name ? `Key code ${keyCode} is ${name}.` : `Key code ${keyCode} has no recorded name here. It is still sent as written.`}</p>
  </div>;
}
