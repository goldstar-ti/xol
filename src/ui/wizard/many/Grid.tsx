// A row per selected key and a column per thing that differs. Tab moves cell by cell, Enter edits, Escape leaves the cell.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { columns, inOrder, nextCell, type Col } from '../../../lib/manygrid';
import { editable } from '../../../lib/ops';
import { fillCell, PATTERNS } from '../../../lib/patterns';
import { keyAt } from '../../../lib/spread';
import { cur, useStore } from '../../../lib/store';
import { skin } from '../../shapes';
import { KeyRow } from './KeyRow';
import { Large } from './Large';
import { useMany } from './useMany';

export function Grid() {
  const s = useStore(), { layout, layer, theme, li } = cur(s), { pattern, open } = useMany(), [pos, setPos] = useState<[number, number]>([0, 0]), [edit, setEdit] = useState<[number, number] | null>(null);
  const root = useRef<HTMLDivElement>(null), back = useRef(false), p = PATTERNS.find(x => x.id === pattern);
  const addrs = useMemo(() => inOrder(s.sel).filter(a => layer && keyAt(layer, a)), [s.sel, layer]);
  const cols = useMemo(() => layer ? columns(addrs.map(a => keyAt(layer, a)!), p) : [], [layer, addrs, p]), ok = !!layout && editable(layout);
  useEffect(() => { if (!edit && back.current) { back.current = false; root.current?.querySelector<HTMLElement>(`[data-cell="${pos.join(',')}"]`)?.focus(); } }, [edit, pos]);
  useEffect(() => () => { const m = useMany.getState(); if (m.open) { useStore.getState().set({ sel: m.saved }); useMany.setState({ open: null }); } }, []);
  if (open) return <Large />;
  if (!layer || addrs.length < 2) return <p className="wb-empty">Fewer than two keys are selected. Select Cancel, pick two or more keys on the keyboard, then start this wizard again.</p>;
  if (!cols.length) return <p className="wb-empty">These keys already agree on every column, so there is nothing to compare. Select Back to set a shared field or choose a pattern.</p>;
  const grid = addrs.map(() => cols.map(() => ok));
  const tab = (e: KeyboardEvent, r: number, c: number) => {
    if (e.key !== 'Tab') return;
    const to = nextCell(grid, r, c, e.shiftKey ? -1 : 1);
    if (to) { e.preventDefault(); root.current?.querySelector<HTMLElement>(`[data-cell="${to.join(',')}"]`)?.focus(); }
  };
  const openLarge = (a: string) => { useMany.setState({ open: a, saved: s.sel }); s.set({ sel: [a] }); };
  return <div ref={root} className="xo-many" style={{ '--xo-cols': cols.length } as React.CSSProperties}>
    <div className="xo-many-grid" role="group" aria-label="Keys and their values">
      <span />{cols.map(c => <strong key={c.id}>{c.title}</strong>)}<span />
      {addrs.map((a, r) => { const k = keyAt(layer, a)!, sk = skin(k, theme, false);
        return <KeyRow key={a} k={k} r={r} cols={cols} pos={pos} ok={ok} fill={p?.id} look={{ '--key-bg': sk.background, '--key-fg': sk.color } as React.CSSProperties}
          editing={edit?.[0] === r ? edit[1] : null} onFocus={c => setPos([r, c])} onTab={(e, c) => tab(e, r, c)}
          onEdit={c => { setEdit(c === null ? null : [r, c]); if (c !== null) setPos([r, c]); else back.current = true; }}
          onSet={(c: Col, text) => s.edit(d => fillCell(d.layouts[li].layers[s.layer], a, c, text))} onOpen={() => openLarge(a)} />; })}
    </div>
    {!ok && <p className="wb-note">This layout is read only. Duplicate it in Layouts to edit these cells.</p>}
  </div>;
}
