// Every key of the open layer as a row. The selection is the keyboard's selection (s.sel).
import { useRef, useState, type CSSProperties } from 'react';
import { changedKeys, choose, dropIndex, EXTRA, extraText, hintOf, kindOf, MODES, num, visible, type Entry, type Extra, type Mode } from '../lib/keytable';
import * as ops from '../lib/ops';
import { useView } from '../lib/view';
import { Icon } from './Icon';
import { Missing, useLayer } from './LayoutEditor';
import { skin } from './shapes';
import { IconBtn } from './wb';

const HEAD: [string, string][] = [['', ''], ['#', 'r'], ['Row', 'r'], ['Col', 'r'], ['Label', 'l'], ['Action', 'l'], ['Width', 'r'], ['Span', 'r'], ['Hint', 'c'], ['Colour', 'l']];
type Edit = { a: string; f: 'label' | 'width' | 'rowSpan' };

export function KeysTable() {
  const { s, layout, layer, theme, editable, keep, run } = useLayer(), { add } = useView();
  const [q, setQ] = useState(''), [mode, setMode] = useState<Mode>('All'), [extra, setExtra] = useState<Extra[]>([]), [pick, setPick] = useState(false), [edit, setEdit] = useState<Edit | null>(null);
  const anchor = useRef<string | null>(null), from = useRef<Entry | null>(null);
  if (!layout || !layer) return <Missing />;
  const base = s.base?.layouts.find(l => l.id === layout.id)?.layers[s.layer], changed = changedKeys(base, layer);
  const rows = visible(layer, mode, q, s.sel, changed), all = ops.order(layer).length;
  const cols = extra.map(c => EXTRA[c]), style = { '--xo-extra': extra.map(() => 'var(--xo-kcol-x)').join(' ') } as CSSProperties;
  const click = (e: React.MouseEvent, a: string) => {
    s.set({ sel: choose(layer, s.sel, anchor.current, a, e.shiftKey, e.ctrlKey || e.metaKey || add) });
    if (!e.shiftKey) anchor.current = a;
  };
  const commit = (v: string) => {
    if (!edit) return;
    const { a, f } = edit, n = f === 'label' ? v : num(v, f === 'width' ? 0.25 : 1, f === 'rowSpan');
    setEdit(null);
    if (n !== null) keep(l => ops.patch(l, [a], { [f]: f === 'label' ? (n || null) : n }));
  };
  const cell = (e: Entry, f: Edit['f'], text: string, cls: string) => edit?.a === e.a && edit.f === f
    ? <input className="wb-input xo-kedit" aria-label={`Edit ${f === 'rowSpan' ? 'span' : f}`} defaultValue={f === 'label' ? e.key.label ?? '' : text} autoFocus
        onClick={x => x.stopPropagation()} onBlur={x => commit(x.currentTarget.value)}
        onKeyDown={x => { if (x.key === 'Enter') commit(x.currentTarget.value); if (x.key === 'Escape') setEdit(null); }} />
    : <span className={cls} onDoubleClick={() => editable && setEdit({ a: e.a, f })}>{text}</span>;
  const drop = (to: Entry) => {
    const f = from.current; from.current = null;
    if (f && f.row === to.row && f.a !== to.a && editable) run(l => { ops.move(l, [f.a], ops.at(to.a)[0], dropIndex(f.col - 1, to.col - 1)); return s.sel; });
  };
  return <div className="xo-keys" style={style}>
    <div className="xo-ktools">
      <span className="xo-note">{all} in {s.layer} · {s.sel.length} selected</span>
      <span className="xo-grow" />
      <IconBtn icon="reset" label="Choose columns" bare pressed={pick} onClick={() => setPick(!pick)} />
    </div>
    {pick && <div className="xo-ktools" role="group" aria-label="Extra columns">
      {(Object.keys(EXTRA) as Extra[]).map(c => <button key={c} className="wb-btn" aria-pressed={extra.includes(c)} onClick={() => setExtra(extra.includes(c) ? extra.filter(x => x !== c) : [...extra, c])}>{EXTRA[c]}</button>)}
    </div>}
    <div className="xo-ktools">
      <input className="wb-input xo-grow" aria-label="Filter keys" placeholder="Filter by label, action or hint" value={q} onChange={e => setQ(e.target.value)} />
      <div className="wb-seg" role="group" aria-label="Show keys">{MODES.map(m => <button key={m} aria-pressed={m === mode} onClick={() => setMode(m)}>{m}</button>)}</div>
    </div>
    <div className="xo-ktable" role="grid" aria-label="Keys">
      <div className="xo-kgrid xo-khead" role="row">
        {[...HEAD, ...cols.map(c => [c, 'l'])].map(([h, a], i) => <span key={i} className="xo-kcell" data-a={a} role="columnheader">{h}</span>)}
      </div>
      {rows.map(e => {
        const on = s.sel.includes(e.a), dot = skin(e.key, theme, false);
        return <div key={e.a} className="xo-kgrid xo-krow" role="row" aria-selected={on} data-changed={changed.has(e.a) || undefined} onClick={x => click(x, e.a)}
          onDragOver={x => from.current && x.preventDefault()} onDrop={() => drop(e)}>
          <span className="xo-kcell xo-kgrip" draggable={editable} onDragStart={() => { from.current = e; }} aria-label="Drag to reorder"><Icon id="grip-icon" /></span>
          <span className="xo-kcell xo-faint" data-a="r">{e.n}</span>
          <span className="xo-kcell" data-a="r">{e.row}</span>
          <span className="xo-kcell" data-a="r">{e.col}</span>
          {cell(e, 'label', e.key.label ?? '', 'xo-kcell xo-klabel')}
          <span className="xo-kcell">{e.key.action.type}</span>
          {cell(e, 'width', String(e.key.width), 'xo-kcell xo-kn')}
          {cell(e, 'rowSpan', String(e.key.rowSpan || 1), 'xo-kcell xo-kn xo-faint')}
          <span className="xo-kcell" data-a="c">{hintOf(e.key)}</span>
          <span className="xo-kcell xo-kcolour"><i style={{ background: dot.background }} />{kindOf(e.key)}</span>
          {extra.map(c => <span key={c} className="xo-kcell">{extraText(e.key, c)}</span>)}
        </div>;
      })}
      {!rows.length && <p className="ng-empty">{mode === 'All' && !q ? 'This layer has no keys. Add one from the keyboard.' : 'No keys match. Clear the filter or choose All.'}</p>}
    </div>
  </div>;
}
