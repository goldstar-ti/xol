import { useEffect, useState } from 'react';
import { areaNames, loadArea } from '../../../lib/help';
import type { Entry } from '../../../lib/helptypes';
import { ACTION_EXTRA, ACTION_TYPES } from '../../../schema/key.fields';
import { Field, label } from '../../Field';
import { HelpEntry } from '../../help/HelpEntry';
import { HardwareKey } from '../HardwareKey';
import { NoKey, useTarget } from './useTarget';

function ActionHelp({ type }: { type: string }) {
  const [entry, set] = useState<Entry>();
  useEffect(() => { let on = true; Promise.all(areaNames().map(loadArea)).then(all => { if (on) set(all.flat().find(e => e.id === `action:${type}`)); }); return () => { on = false; }; }, [type]);
  return entry ? <HelpEntry entry={entry} compact /> : null;
}

export function ActionStep() {
  const { key, patch, merge } = useTarget(), [q, setQ] = useState('');
  if (!key) return <NoKey />;
  const type = key.action.type, shown = ACTION_TYPES.filter(t => label(t).toLowerCase().includes(q.trim().toLowerCase()));
  return <>
    <input className="wb-text" aria-label="Search actions" placeholder="Search actions" value={q} onChange={e => setQ(e.target.value)} />
    <div className="xo-wiz-list">{shown.map(t => <button key={t} className="wb-btn" aria-pressed={t === type} onClick={() => t !== type && patch({ action: { type: t } })}>{label(t)}</button>)}</div>
    {!shown.length && <p className="wb-empty">No action has that name. Clear the search to see the whole list.</p>}
    <ActionHelp type={type} />
    {type === 'send_key' ? <HardwareKey keyCode={key.action.keyCode} meta={key.action.meta} onChange={p => merge('action', p)} />
      : <div className="xo-wiz-fields">{(ACTION_EXTRA[type] ?? []).map(f =>
        <Field row key={`${type}|${f.k}`} f={f} value={key.action[f.k]} onChange={v => v == null && !f.nullable ? undefined : merge('action', { [f.k]: v })} />)}</div>}
  </>;
}
