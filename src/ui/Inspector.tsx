// What the selected-keys card shows around the fields: the row list when no key is selected, and the actions on the selection.
import * as ops from '../lib/ops';
import type { Layer } from '../lib/types';
import { SortList } from './SortList';
import { IconBtn, Row } from './wb';

type Run = (fn: (l: Layer) => string[] | void) => void;

export const NoKeys = ({ layer, run, keep }: { layer: Layer; run: Run; keep(fn: (l: Layer) => void): void }) => <>
  <h2>Select keys to edit them</h2>
  <button className="wb-btn" onClick={() => run(l => ops.addRow(l))}>Add row</button>
  <Row label="Number row" set={!!layer.numberRow?.length}><input type="checkbox" className="wb-toggle" aria-label="Number row" checked={!!layer.numberRow?.length} onChange={e => keep(l => ops.setNumberRow(l, e.target.checked))} /></Row>
  <SortList items={layer.rows.map((_, n) => n)} id={String} label={n => `Row ${n + 1} (${layer.rows[n].length} keys)`} onMove={(a, b) => keep(l => ops.moveRow(l, a, b))} />
</>;

type Props = { layers: string[]; layerName: string; run: Run; sel: string[]; copyTo(to: string): void };
export const KeyActions = ({ layers, layerName, run, sel, copyTo }: Props) => <div className="xo-cluster">
  <IconBtn icon="duplicate" label="Duplicate keys" onClick={() => run(l => ops.duplicate(l, sel))} />
  <select className="wb-input" aria-label="Copy to layer" value="" onChange={e => e.target.value && copyTo(e.target.value)}>
    <option value="">Copy to layer...</option>{layers.filter(n => n !== layerName).map(n => <option key={n}>{n}</option>)}</select>
  <button className="wb-btn" onClick={() => run(l => ops.remove(l, sel))}>Delete keys</button>
</div>;
