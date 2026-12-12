// Toolbar order, number row and row heights. Settings are written as whole Pref values through `store.edit`.
import * as ops from '../lib/ops';
import { cur, useStore } from '../lib/store';
import type { Field as F, Pref } from '../lib/types';
import { Field } from './Field';
import { SortList } from './SortList';

const NUMBER_ROW: F[] = ['number_row', 'number_row_in_symbols', 'number_row_on_keypad', 'number_row_hints', 'number_row_shift_symbols'].map(k => ({ k, t: 'bool', g: 'Layout' }));
const HEIGHTS: F[] = ['number_row_height', 'toolbar_height'].map(k => ({ k, t: 'int', g: 'Layout', nullable: true }));
const TYPE: Record<F['t'], Pref['type']> = { bool: 'boolean', int: 'int', float: 'float', text: 'string', colour: 'int', enum: 'string', json: 'string' };
const split = (v?: string) => (v ? v.split(',') : []);

export function RowsEditor() {
  const s = useStore(), { layout, layer, li } = cur(s), set = s.doc?.settings;
  if (!set) return <p className="wb-empty">Open a .wmconfig.json backup to edit its toolbar and rows.</p>;
  const put = (k: string, type: Pref['type'], v: unknown) => s.edit(d => { if (v == null) delete d.settings[k]; else d.settings[k] = { type, value: v }; });
  const order = split(set.toolbox_order?.value), off = split(set.disabled_tools?.value);
  const move = (from: number, to: number) => { const o = [...order]; o.splice(to, 0, ...o.splice(from, 1)); put('toolbox_order', 'string', o.join(',')); };
  const toggle = (t: string, on: boolean) => put('disabled_tools', 'string', (on ? off.filter(o => o !== t) : [...off, t]).join(','));
  const field = (f: F) => <Field key={f.k} f={f} value={set[f.k]?.value} onChange={v => put(f.k, TYPE[f.t], v)} />;
  const heights: unknown = layer?.rowHeights, perRow = Array.isArray(heights) && heights.every(h => typeof h === 'number') ? heights as number[] : null;

  return <div className="xo-pane">
    <section className="xo-block"><h2>Toolbar</h2>
    {order.length ? <SortList items={order} id={t => t} label={t => t.trim()} checked={t => !off.includes(t)} onToggle={toggle} onMove={move} />
      : <p className="wb-empty">This backup has no toolbar order. Reorder the tools once in the app, back up again, then open the new file.</p>}</section>
    <section className="xo-block"><h2>Number row</h2>
    {NUMBER_ROW.map(field)}</section>
    <section className="xo-block"><h2>Row heights</h2>
    {HEIGHTS.map(field)}
    {perRow && layout && <fieldset disabled={!ops.editable(layout)} className="xo-block">
      {perRow.map((h, i) => <Field key={i} f={{ k: `row_${i + 1}_height`, t: 'float', g: 'Layout' }} value={h}
        onChange={v => v != null && s.edit(d => ops.setRowHeight(d.layouts[li].layers[s.layer], i, v))} />)}
    </fieldset>}</section>
  </div>;
}
