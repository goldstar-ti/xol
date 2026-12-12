// file: src/ui/SettingsBrowser.tsx
import { useMemo, useState } from 'react';
import catalog from '../schema/settings.catalog.json';
import { useStore } from '../lib/store';
import type { Field as F } from '../lib/types';
import { useView } from '../lib/view';
import { Field, label } from './Field';

type Row = { k: string; t: string; g: string; p: string };
const ROWS = catalog as Row[], HELP = 'https://wmkeyboard.pages.dev/reference/settings/';
const SECRET = /(_key|token|secret|password|passphrase)$/, HIDDEN = new Set(['custom_layouts', 'custom_themes']);
export const findSettings = (q: string) => ROWS.filter(r => !HIDDEN.has(r.k) && !SECRET.test(r.k) && r.k.includes(q.toLowerCase().replace(/ /g, '_')));
const CONTROL: Record<string, F['t']> = { boolean: 'bool', int: 'int', long: 'int', float: 'float', string: 'text', stringSet: 'json' };

export function SettingsBrowser() {
  const s = useStore(), q = useView(v => v.find), setFind = useView(v => v.set), setQ = (find: string) => setFind({ find }), [by, setBy] = useState<'g' | 'p'>('g'), [open, setOpen] = useState('Look'), [changed, setChanged] = useState(false);
  const set = s.doc?.settings, base = s.base?.settings;    // the objects themselves, so the memo below survives a render
  const rows = useMemo(() => findSettings(q).filter(r => !changed || set?.[r.k] !== base?.[r.k]), [q, changed, set, base]);
  if (s.doc?.kind !== 'config') return <p className="ng-empty">Open a .wmconfig.json backup to browse settings.</p>;
  const groups = [...new Set(rows.map(r => r[by] || 'Other'))].sort(), shown = q || changed ? rows.slice(0, 150) : rows.filter(r => (r[by] || 'Other') === open);

  return <div className="xo-split">
    <nav className="xo-pane">
      <input className="ng-input" type="search" placeholder="Search settings" value={q} onChange={e => setQ(e.target.value)} />
      <label><input type="checkbox" checked={changed} onChange={e => setChanged(e.target.checked)} /> Changed only</label>
      <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => setBy(by === 'g' ? 'p' : 'g')}>{by === 'g' ? 'Show app screens' : 'Show regrouped view'}</button>
      {groups.map(g => <button key={g} className={`ng-btn ng-btn-sm ${g === open && !q ? 'ng-btn-secondary' : 'ng-btn-quiet'}`} onClick={() => { setOpen(g); setQ(''); }}>
        {label(g)} ({rows.filter(r => (r[by] || 'Other') === g).length})</button>)}
    </nav>
    <section className="xo-list">
      {shown.map(r => <div key={r.k} className="xo-row" data-set={(set && r.k in set) || undefined}>
        <Field f={{ k: r.k, t: CONTROL[r.t], g: r.g, nullable: true }} value={set?.[r.k]?.value}
          onChange={v => s.edit(d => { if (v == null) delete d.settings[r.k]; else d.settings[r.k] = { type: r.t as any, value: v }; })} />
        {r.p && <a href={`${HELP}${r.p}/`} target="_blank" rel="noreferrer">Help</a>}
      </div>)}
      {!shown.length && <p className="ng-empty">No settings match. Clear the search or turn off Changed only.</p>}
    </section>
  </div>;
}
