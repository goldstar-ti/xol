// file: src/ui/JsonTree.tsx
// A JSON value as a tree. A node draws its children only when expanded, PAGE at a time, so the 5.6 MB vocab section never renders whole.
import { useMemo, useState } from 'react';
import { coerce, SECRET, type Path } from '../lib/personal';
import { IconBtn } from './wb';

const PAGE = 200;
const text = (v: unknown) => typeof v === 'string' ? v : JSON.stringify(v);

export function Secret({ name, value, can = true }: { name: string; value: unknown; can?: boolean }) {
  const [on, setOn] = useState(false);
  return <span className="xo-secret">
    {on && can ? <span className="xo-tree-val">{text(value)}</span> : <span className="xo-tree-val" aria-label="Hidden value">Hidden</span>}
    {can && <button className="wb-btn" aria-label={`${on ? 'Hide' : 'Reveal'} ${name}`} onClick={() => setOn(!on)}>{on ? 'Hide' : 'Reveal'}</button>}
  </span>;
}

type Edit = { editable: boolean; open: number; onSet(path: Path, v: unknown): void; onDelete(path: Path): void };

function Leaf({ v, path, e }: { v: unknown; path: Path; e: Edit }) {
  if (!e.editable || v === null) return <span className="xo-tree-val">{text(v)}</span>;
  const name = String(path.at(-1));
  if (typeof v === 'boolean') return <input className="wb-toggle" type="checkbox" aria-label={name} checked={v} onChange={x => e.onSet(path, x.target.checked)} />;
  return <input className="wb-input" aria-label={name} defaultValue={String(v)} key={String(v)} inputMode={typeof v === 'number' ? 'decimal' : 'text'}
    onBlur={x => { const n = coerce(v, x.target.value); if (n === undefined) x.target.value = String(v); else if (n !== v) e.onSet(path, n); }} />;
}

function Node({ name, value, path, e }: { name: string | number; value: unknown; path: Path; e: Edit }) {
  const depth = path.length - 1, [open, setOpen] = useState(depth < e.open), [shown, setShown] = useState(PAGE);
  const container = !!value && typeof value === 'object', arr = Array.isArray(value);
  const keys = useMemo(() => container && !arr ? Object.keys(value) : [], [value, container, arr]);
  const total = container ? (arr ? value.length : keys.length) : 0;
  const del = e.editable && depth > 0 && <IconBtn bare icon="delete" label={`Delete ${name}`} onClick={() => e.onDelete(path)} />;
  if (typeof name === 'string' && SECRET.test(name)) return <li className="xo-node"><span className="xo-tree-name">{name}</span><Secret name={name} value={value} />{del}</li>;
  if (!container) return <li className="xo-node"><span className="xo-tree-name">{name}</span><Leaf v={value} path={path} e={e} />{del}</li>;
  const names = arr ? Array.from({ length: Math.min(total, shown) }, (_, i) => i) : keys.slice(0, shown);
  return <li>
    <div className="xo-node">
      <button className="xo-item" aria-expanded={open} onClick={() => setOpen(!open)}><span>{name}</span><small>{arr ? 'list' : 'object'} · {total.toLocaleString()}</small></button>{del}
    </div>
    {open && <ul>
      {names.map(k => <Node key={k} name={k} value={(value as any)[k]} path={[...path, k]} e={e} />)}
      {total > shown && <li><button className="wb-btn" onClick={() => setShown(shown + PAGE)}>Show more ({(total - shown).toLocaleString()} left)</button></li>}
      {!total && <li><p className="wb-empty">Nothing in here.</p></li>}
    </ul>}
  </li>;
}

type Props = Partial<Pick<Edit, 'editable' | 'open' | 'onSet' | 'onDelete'>> & { name: string; value: unknown };
export const JsonTree = ({ name, value, editable = false, open = 1, onSet = () => {}, onDelete = () => {} }: Props) =>
  <ul className="xo-tree"><Node name={name} value={value} path={[name]} e={{ editable, open, onSet, onDelete }} /></ul>;
