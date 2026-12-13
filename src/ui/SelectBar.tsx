// file: src/ui/SelectBar.tsx
// The selection bar's tools as icon buttons; the Phone frame appends its fit and zoom group.
import { Icon } from './Icon';
import { order, rowOf, rowPick } from '../lib/ops';
import type { Layer } from '../lib/types';
import { IconBtn } from './wb';

export type Range = 'reading' | 'rect';
type Props = { layer: Layer; sel: string[]; onSel(sel: string[]): void; add: boolean; onAdd(on: boolean): void; range: Range; onRange(r: Range): void };

export function SelectBar({ layer, sel, onSel, add, onAdd, range, onRange }: Props) {
  const all = order(layer);
  const last = sel.at(-1), rowKeys = last ? rowOf(layer, last) : [];
  const rowTool = (label: string, icon: string, op: 'all' | 'none' | 'invert') =>
    <IconBtn bare icon={icon} label={label} hint={last ? undefined : 'Select a key first to act on its row.'} disabled={!last} onClick={() => onSel(rowPick(rowKeys, sel, op, add))} />;
  const shape = (label: string, icon: string, r: Range) => <button title={label} aria-label={label} aria-pressed={range === r} onClick={() => onRange(r)}><Icon id={`${icon}-icon`} /></button>;
  return <>
    <IconBtn bare icon="select-all" label="Select all keys" onClick={() => onSel(all)} />
    <IconBtn bare icon="select-none" label="Select no keys" onClick={() => onSel([])} />
    <IconBtn bare icon="select-invert" label="Invert the selection" onClick={() => onSel(all.filter(a => !sel.includes(a)))} />
    {rowTool('Select all keys on this row', 'row-all', 'all')}
    {rowTool('Select no keys on this row', 'row-none', 'none')}
    {rowTool('Invert the selection on this row', 'row-invert', 'invert')}
    <IconBtn bare icon="select-add" label="Add clicks to the selection" pressed={add} onClick={() => onAdd(!add)} />
    <div className="wb-seg" role="group" aria-label="Shift click range">
      {shape('Select a range in reading order', 'select-reading', 'reading')}
      {shape('Select a rectangle of keys', 'select-rect', 'rect')}
    </div>
  </>;
}
