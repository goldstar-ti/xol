// The key, an arrow and the popup strip. Drag a character to reorder, drag it out to remove, and use the dashed cell to add.
import { useRef, useState } from 'react';
import { addChars, agree, dropCell, outside, slot } from '../../lib/keyedit';
import type { Key } from '../../lib/types';
import { useConfirm } from '../Confirm';
import { Seg } from '../wb';

const TABS = { 'Long press': 'longPress', Multitap: 'multitap' } as const;
type Props = { keys: Key[]; look: React.CSSProperties; set(field: string, list: string[]): void };

export function LongPress({ keys, look, set }: Props) {
  const [tab, setTab] = useState<keyof typeof TABS>('Long press'), [text, setText] = useState<string | null>(null), [confirm, ask] = useConfirm();
  const strip = useRef<HTMLDivElement>(null), from = useRef(-1), field = TABS[tab];
  const mixed = !agree(keys, k => k[field]), list: string[] = mixed ? [] : keys[0][field] ?? [];
  const write = async (next: string[]) => {
    if (mixed && await ask({ title: 'Change every selected key?', message: `The ${keys.length} selected keys have different lists. This replaces the list on all of them.`, save: 'Replace all', skip: 'Keep each list' }) !== 'save') return;
    set(field, next);
  };
  const end = (e: React.PointerEvent, i: number) => {
    const box = strip.current!.getBoundingClientRect(), cells = [...strip.current!.querySelectorAll('[data-cell]')].map(c => c.getBoundingClientRect().right);
    const next = from.current === i ? dropCell(list, i, outside(box, e.clientX, e.clientY, 12) ? null : slot(cells, e.clientX)) : null;
    from.current = -1;
    if (next) write(next);
  };
  const add = () => { if (text?.trim()) write(addChars(list, text)); setText(null); };
  return <div className="xo-lp">
    {confirm}
    <Seg label="List to edit" options={Object.keys(TABS)} value={tab} onChange={v => { setTab(v as keyof typeof TABS); setText(null); }} />
    <div className="xo-lp-row">
      <span className="wb-key" style={look}>{keys[0].label}</span><span aria-hidden="true">→</span>
      <div ref={strip} className="xo-strip">
        {mixed && <span className="wb-note">Mixed</span>}
        {list.map((c, i) => <button key={`${i}${c}`} data-cell className="xo-cell" aria-label={`${tab} character ${c}`}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); from.current = i; }} onPointerUp={e => end(e, i)}
          onKeyDown={e => { const to = e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowRight' ? i + 1 : e.key === 'Delete' ? null : i; if (to !== i) { e.preventDefault(); const next = dropCell(list, i, to); if (next) write(next); } }}>{c}</button>)}
        {text === null ? <button className="xo-cell xo-cell-add" aria-label="Add a character" title="Add a character" onClick={() => setText('')}>+</button>
          : <input className="wb-input xo-cell-input" autoFocus aria-label="Characters to add" placeholder="Type, then press Enter" value={text}
              onChange={e => setText(e.target.value)} onBlur={add} onKeyDown={e => { if (e.key === 'Enter') add(); if (e.key === 'Escape') setText(null); }} />}
      </div>
    </div>
  </div>;
}
