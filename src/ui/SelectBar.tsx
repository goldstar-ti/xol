// file: src/ui/SelectBar.tsx
// The selection bar's tools as text buttons in small groups; the Phone frame appends its fit and zoom group.
import { order, rowOf, rowPick } from '../lib/ops';
import type { Layer } from '../lib/types';

export type Range = 'reading' | 'rect';
type Props = { layer: Layer; sel: string[]; onSel(sel: string[]): void; add: boolean; onAdd(on: boolean): void; range: Range; onRange(r: Range): void };

export function SelectBar({ layer, sel, onSel, add, onAdd, range, onRange }: Props) {
  const all = order(layer);
  const last = sel.at(-1), rowKeys = last ? rowOf(layer, last) : [];
  const rowTool = (text: string, label: string, op: 'all' | 'none' | 'invert') =>
    <button title={last ? label : 'Select a key first to act on its row.'} disabled={!last} onClick={() => onSel(rowPick(rowKeys, sel, op, add))}>{text}</button>;
  const shape = (text: string, label: string, r: Range) => <button title={label} aria-pressed={range === r} onClick={() => onRange(r)}>{text}</button>;
  return <>
    <div className="wb-seg" role="group" aria-label="Select keys">
      <button title="Select all keys" onClick={() => onSel(all)}>All</button>
      <button title="Select no keys" onClick={() => onSel([])}>None</button>
      <button title="Invert the selection" onClick={() => onSel(all.filter(a => !sel.includes(a)))}>Invert</button>
    </div>
    <div className="wb-seg" role="group" aria-label="Select keys on this row">
      {rowTool('Row all', 'Select all keys on this row', 'all')}
      {rowTool('Row none', 'Select no keys on this row', 'none')}
      {rowTool('Row invert', 'Invert the selection on this row', 'invert')}
    </div>
    <div className="wb-seg" role="group" aria-label="Click mode">
      <button title="Add clicks to the selection" aria-pressed={add} onClick={() => onAdd(!add)}>Add clicks</button>
    </div>
    <div className="wb-seg" role="group" aria-label="Shift click range">
      {shape('Reading order', 'Select a range in reading order', 'reading')}
      {shape('Rectangle', 'Select a rectangle of keys', 'rect')}
    </div>
  </>;
}
