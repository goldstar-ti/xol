// Pick, create, duplicate, rename and delete layouts and their layers. Built-in and asset_ layouts are read-only until duplicated.
import { useState } from 'react';
import * as ops from '../lib/ops';
import { buildName, loadNameOpts, topRow } from '../lib/names';
import { cur, useStore } from '../lib/store';
import type { Layout } from '../lib/types';
import { NameBuilder } from './NameBuilder';
import { Icon } from './Icon';

export function LayoutList() {
  const s = useStore(), { layout, li } = cur(s), doc = s.doc;
  const [opts, setOpts] = useState(loadNameOpts), [draft, setDraft] = useState<string | null>(null), [from, setFrom] = useState(''), [layerName, setLayerName] = useState('');
  if (!doc) return null;
  const names = doc.layouts.map(l => l.name), fresh = (base: Layout | null) => buildName(base, opts, names);
  const qwerty = doc.layouts.find(l => topRow(l) === 'QWERTY');
  const add = (make: (id: string, name: string) => Layout) => {
    const id = `custom_${Date.now()}`;
    s.edit(d => { d.layouts.push(make(id, fresh(layout ?? null))); });
    s.set({ layoutId: id, layer: 'letters', sel: [] });
  };
  const open = layout && ops.editable(layout), name = draft ?? layout?.name ?? '', source = layout?.layers[from] ? from : Object.keys(layout?.layers ?? {})[0] ?? '';
  const rename = (v: string) => { setDraft(v); if (v.trim()) s.edit(d => { d.layouts[li].name = v; }); };
  const addLayer = () => { s.edit(d => { ops.copyLayer(d.layouts[li], source, layerName.trim()); }); s.set({ layer: layerName.trim(), sel: [] }); setLayerName(''); };
  const dropLayer = (n: string) => { s.edit(d => { ops.removeLayer(d.layouts[li], n); }); s.set({ layer: 'letters', sel: [] }); };

  return <div className="ng-scroll xo-fill">
    <label className="xo-field"><span>Layout</span><select className="ng-select" value={s.layoutId} onChange={e => { setDraft(null); s.set({ layoutId: e.target.value, layer: 'letters', sel: [] }); }}>
      {doc.layouts.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
    <div className="xo-equal">
      <button className="ng-btn ng-btn-quiet ng-btn-sm" disabled={!qwerty} title={qwerty ? undefined : 'No QWERTY layout in this file. Use Create empty layout to start with one empty row instead.'}
        onClick={() => add((id, n) => ops.cloneLayout(qwerty!, id, n))}>Create from QWERTY</button>
      <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => add((id, n) => ops.emptyLayout(layout ?? doc.layouts[0], id, n))}>Create empty layout</button>
    </div>
    <NameBuilder layout={layout ?? null} taken={names} opts={opts} onOpts={setOpts} />
    {layout && <>
      <div className="xo-cluster">
        <button className="ng-icon-btn" title="Duplicate layout" aria-label="Duplicate layout" onClick={() => add((id, n) => ops.cloneLayout(layout, id, n))}><Icon id="duplicate-icon" /></button>
        <button className="ng-btn ng-btn-danger ng-btn-sm" disabled={!open} onClick={() => { s.edit(d => { d.layouts.splice(li, 1); }); s.set({ layoutId: doc.layouts.find(l => l.id !== layout.id)?.id ?? '', layer: 'letters', sel: [] }); }}>Delete layout</button>
      </div>
      {open ? <div className="xo-field"><input className="ng-input" aria-label="Layout name" value={name} aria-invalid={!name.trim()} onBlur={() => setDraft(null)} onChange={e => rename(e.target.value)} />
        <button className="ng-icon-btn" aria-label="Suggest a new name" title="Suggest a new name" onClick={() => rename(fresh(layout))}><Icon id="suggest-icon" /></button></div>
        : <p className="ng-alert">This layout is read-only. Duplicate it to edit a copy.</p>}
      {open && !name.trim() && <p className="ng-alert" role="alert">Enter a name for this layout.</p>}
      <h2>Layers</h2>
      <div className="xo-list">{Object.keys(layout.layers).map(n => <div key={n} className="xo-row"><span>{n}</span>
        <button className="ng-icon-btn" title={`Delete layer ${n}`} aria-label={`Delete layer ${n}`} disabled={!open || n === 'letters'} onClick={() => dropLayer(n)}><Icon id="delete-icon" /></button></div>)}</div>
      <div className="xo-row"><input className="ng-input" aria-label="New layer name" placeholder="New layer name" value={layerName} onChange={e => setLayerName(e.target.value)} />
        <select className="ng-select" aria-label="Copy from layer" value={source} onChange={e => setFrom(e.target.value)}>{Object.keys(layout.layers).map(n => <option key={n}>{n}</option>)}</select>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" disabled={!open || !layerName.trim() || !!layout.layers[layerName.trim()]} onClick={addLayer}>Add layer</button></div>
    </>}
  </div>;
}
