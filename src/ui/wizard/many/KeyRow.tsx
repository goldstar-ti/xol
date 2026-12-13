// One key's row in the grid: the key drawn, a cell per column, and the button that opens it large.
import { useRef, type KeyboardEvent } from 'react';
import type { Col } from '../../../lib/manygrid';
import type { Key } from '../../../lib/types';

type Props = {
  k: Key; look: React.CSSProperties; cols: Col[]; r: number; pos: [number, number]; editing: number | null; ok: boolean; fill?: string;
  onFocus(c: number): void; onTab(e: KeyboardEvent, c: number): void; onEdit(c: number | null): void; onSet(c: Col, text: string): void; onOpen(): void;
};

function Edit({ col, k, onSet, onDone }: { col: Col; k: Key; onSet(text: string): void; onDone(): void }) {
  const done = useRef(false), end = (text: string | null) => { if (done.current) return; done.current = true; if (text !== null) onSet(text); onDone(); };
  return <input className="wb-input" autoFocus aria-label={col.title} defaultValue={col.get(k)} onBlur={e => end(e.target.value)}
    onKeyDown={e => { if (e.key !== 'Enter' && e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); end(e.key === 'Enter' ? e.currentTarget.value : null); }} />;
}

export function KeyRow({ k, look, cols, r, pos, editing, ok, fill, onFocus, onTab, onEdit, onSet, onOpen }: Props) {
  return <>
    <span className="xo-many-key"><span className="wb-key" style={look}>{k.label}</span></span>
    {cols.map((c, i) => editing === i ? <Edit key={c.id} col={c} k={k} onSet={t => onSet(c, t)} onDone={() => onEdit(null)} />
      : <button key={c.id} className="wb-btn xo-many-cell" data-cell={`${r},${i}`} aria-label={`${c.title}, ${k.label ?? 'key'}`} disabled={!ok} tabIndex={pos[0] === r && pos[1] === i ? 0 : -1}
        onFocus={() => onFocus(i)} onKeyDown={e => onTab(e, i)} onClick={() => onEdit(i)}>
        {c.get(k) || (c.id === fill ? <span className="xo-many-fill">to fill</span> : '')}</button>)}
    <button className="wb-btn" onClick={onOpen}>Open large</button>
  </>;
}
