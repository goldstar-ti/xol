// Properties of the selected keys. A value shows only when every selected key agrees; otherwise the field says Mixed.
import { useState } from 'react';
import * as ops from '../lib/ops';
import type { Key, Layer, Obj } from '../lib/types';
import { ACTION_EXTRA, ACTION_TYPES, BLANK_KEY, DIRECTIONS, GROUPS, KEY_FIELDS } from '../schema/key.fields';
import { Field, label } from './Field';

type Props = { layer: Layer; layers: string[]; layerName: string; sel: string[]; editable: boolean; run(fn: (l: Layer) => string[] | void): void; keep(fn: (l: Layer) => void): void; copyTo(to: string): void };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function Inspector({ layer, layers, layerName, sel, editable, run, keep, copyTo }: Props) {
  const [typed, setTyped] = useState({ at: '', text: '' });
  const keys = ops.pick(layer, sel), at = sel.join(), chars = typed.at === at ? typed.text : '', list = chars.split(/\s+/).filter(Boolean);
  if (!keys.length) return <fieldset disabled={!editable} className="xo-pane">
    <h2>Select keys to edit them</h2>
    <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => run(l => ops.addRow(l))}>Add row</button>
    <div className="xo-list">
      <label className="xo-row"><span>Number row</span><input type="checkbox" checked={!!layer.numberRow?.length} onChange={e => keep(l => ops.setNumberRow(l, e.target.checked))} /></label>
      {layer.rows.map((r, n) => <div key={n} className="xo-row"><span>Row {n + 1} ({r.length} keys)</span><div className="xo-equal">
        <button className="ng-btn ng-btn-quiet ng-btn-sm" disabled={!n} aria-label={`Move row ${n + 1} up`} onClick={() => keep(l => ops.swapRows(l, n, n - 1))}>Up</button>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" disabled={n === layer.rows.length - 1} aria-label={`Move row ${n + 1} down`} onClick={() => keep(l => ops.swapRows(l, n, n + 1))}>Down</button></div></div>)}</div>
  </fieldset>;

  const agree = (get: (k: Key) => unknown) => keys.every(k => same(get(k), get(keys[0])));
  const type = agree(k => k.action.type) ? keys[0].action.type : '';
  const patch = (p: Obj) => keep(l => ops.patch(l, sel, p)), merge = (field: string, p: Obj) => keep(l => ops.merge(l, sel, field, p));
  const act = (mode: 'set' | 'add' | 'clear') => { setTyped({ at, text: '' }); keep(l => ops.longPress(l, sel, mode === 'clear' ? [] : list, mode)); };
  const current = agree(k => k.longPress) ? keys[0].longPress.join(' ') : 'Mixed';
  const field = (f: (typeof KEY_FIELDS)[number]) => {
    const ok = agree(k => k[f.k]);
    return <Field key={`${at}|${f.k}`} f={f} value={ok ? keys[0][f.k] : undefined} mixed={!ok}
      onChange={v => { if (v == null && !f.nullable) { if (f.t === 'json') patch({ [f.k]: BLANK_KEY[f.k] }); return; } patch({ [f.k]: f.k === 'rowSpan' ? Math.max(1, v) : v }); }} />;
  };

  return <fieldset disabled={!editable} className="xo-pane">
    <h2>{keys.length} key{keys.length > 1 ? 's' : ''} selected</h2>
    <section className="xo-block"><h3>Action</h3>
    <label className="xo-field"><span>Type</span><select className="ng-select" value={type} onChange={e => patch({ action: { type: e.target.value } })}>
      {!type && <option value="" disabled>Mixed</option>}{ACTION_TYPES.map(t => <option key={t} value={t}>{label(t)}</option>)}</select></label>
    {type && (ACTION_EXTRA[type] ?? []).map(f => { const ok = agree(k => k.action[f.k]);
      return <Field key={`${at}|${type}|${f.k}`} f={f} value={ok ? keys[0].action[f.k] : undefined} mixed={!ok} onChange={v => v == null && !f.nullable ? undefined : merge('action', { [f.k]: v })} />; })}</section>
    {GROUPS.map(g => <section key={g} className="xo-block"><h3>{g}</h3>
      {KEY_FIELDS.filter(f => f.g === g).map(field)}
      {g === 'Basics' && <div className="xo-equal">
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => keep(l => ops.nudge(l, sel, -0.05))}>Narrower</button>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => keep(l => ops.nudge(l, sel, 0.05))}>Wider</button>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" disabled={keys.length < 2} onClick={() => keep(l => ops.even(l, sel))}>Make equal</button></div>}
      {g === 'Long press' && <>
        <label className="xo-field"><span>Characters</span><input className="ng-input" value={chars} placeholder={current || 'Separate with spaces'} onChange={e => setTyped({ at, text: e.target.value })} /></label>
        <div className="xo-equal">
          <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => act('set')}>Replace</button>
          <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => act('add')}>Add</button>
          <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => act('clear')}>Clear</button></div>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" disabled={keys.length < 2} onClick={() => keep(l => ops.copyLongPress(l, sel))}>Copy from key</button></>}
      {g === 'Flick' && DIRECTIONS.map(d => { const ok = agree(k => k.flick[d]);
        return <label key={d} className="xo-field"><span>{label(d)}</span><input className="ng-input" value={ok ? keys[0].flick[d] ?? '' : ''} placeholder={ok ? 'None' : 'Mixed'}
          onChange={e => merge('flick', { [d]: e.target.value || null })} /></label>; })}
    </section>)}
    <div className="xo-cluster">
      <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => run(l => ops.duplicate(l, sel))}>Duplicate</button>
      <select className="ng-select" aria-label="Copy to layer" value="" onChange={e => e.target.value && copyTo(e.target.value)}>
        <option value="">Copy to layer...</option>{layers.filter(n => n !== layerName).map(n => <option key={n}>{n}</option>)}</select>
      <button className="ng-btn ng-btn-danger ng-btn-sm" onClick={() => run(l => ops.remove(l, sel))}>Delete keys</button>
    </div>
  </fieldset>;
}
