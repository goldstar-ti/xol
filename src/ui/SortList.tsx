// Drag-to-reorder list on pointer events. Drag a handle, or focus it and press Arrow up or Arrow down.
import { Icon } from './Icon';
import { useRef, useState } from 'react';

type Props<T> = { items: T[]; id(t: T): string; label(t: T): string; checked?(t: T): boolean; onToggle?(t: T, on: boolean): void; onMove(from: number, to: number): void };

export function SortList<T>({ items, id, label, checked, onToggle, onMove }: Props<T>) {
  const list = useRef<HTMLUListElement>(null), [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const rowAt = (y: number) => {
    const rows = [...list.current!.children], i = rows.findIndex(r => y < r.getBoundingClientRect().bottom);
    return i < 0 ? rows.length - 1 : i;
  };
  const end = () => { if (drag && drag.from !== drag.to) onMove(drag.from, drag.to); setDrag(null); };
  const key = (e: React.KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : i;
    if (to === i || to < 0 || to >= items.length) return;
    e.preventDefault(); onMove(i, to);
  };

  return <ul ref={list} className="xo-list xo-sortlist">
    {items.map((t, i) => <li key={id(t)} className="xo-row" data-drag={drag?.from === i ? 'from' : drag && drag.to === i ? 'over' : undefined}>
      {checked && onToggle ? <label><input type="checkbox" checked={checked(t)} onChange={e => onToggle(t, e.target.checked)} /> {label(t)}</label> : <span>{label(t)}</span>}
      <button className="wb-icon-bare xo-grab" data-tip="Drag to move" aria-label={`Move ${label(t)}. Drag, or press the up or down arrow key.`}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ from: i, to: i }); }}
        onPointerMove={e => drag && setDrag({ ...drag, to: rowAt(e.clientY) })} onPointerUp={end} onPointerCancel={() => setDrag(null)}
        onKeyDown={e => key(e, i)}><Icon id="grip-icon" /></button>
    </li>)}
  </ul>;
}
