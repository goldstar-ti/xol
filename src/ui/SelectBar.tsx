// file: src/ui/SelectBar.tsx
import { Icon } from './Icon';
import { order, rowOf, rowPick } from '../lib/ops';
import type { Layer } from '../lib/types';

export type Range = 'reading' | 'rect';
type Props = { layer: Layer; sel: string[]; onSel(sel: string[]): void; add: boolean; onAdd(on: boolean): void; range: Range; onRange(r: Range): void };

export function SelectBar({ layer, sel, onSel, add, onAdd, range, onRange }: Props) {
  const all = order(layer);
  const tool = (label: string, id: string, run: () => void) => <button className="ng-icon-btn" title={label} aria-label={label} onClick={run}><Icon id={id} /></button>;
  const last = sel.at(-1), rowKeys = last ? rowOf(layer, last) : [];
  const rowTool = (label: string, id: string, op: 'all' | 'none' | 'invert') => <button className="ng-icon-btn" title={last ? label : 'Select a key first to act on its row.'} aria-label={label} disabled={!last} onClick={() => onSel(rowPick(rowKeys, sel, op, add))}><Icon id={id} /></button>;
  return <>
    {tool('Select all keys', 'select-all-icon', () => onSel(all))}
    {tool('Select no keys', 'select-none-icon', () => onSel([]))}
    {tool('Invert the selection', 'select-invert-icon', () => onSel(all.filter(a => !sel.includes(a))))}
    {rowTool('Select all keys on this row', 'row-all-icon', 'all')}
    {rowTool('Select no keys on this row', 'row-none-icon', 'none')}
    {rowTool('Invert the selection on this row', 'row-invert-icon', 'invert')}
    <button className="ng-icon-btn" title="Add clicks to the selection" aria-label="Add clicks to the selection" aria-pressed={add} onClick={() => onAdd(!add)}><Icon id={'select-add-icon'} /></button>
    <div className="ng-seg" role="group" aria-label="Shift click range">
      <button className="ng-seg-btn" title="Select a range in reading order" aria-label="Select a range in reading order" aria-pressed={range === 'reading'} onClick={() => onRange('reading')}><Icon id={'select-reading-icon'} /></button>
      <button className="ng-seg-btn" title="Select a rectangle of keys" aria-label="Select a rectangle of keys" aria-pressed={range === 'rect'} onClick={() => onRange('rect')}><Icon id={'select-rect-icon'} /></button>
    </div>
  </>;
}
