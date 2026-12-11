// file: src/ui/LayoutEditor.tsx
import { useRef, useState } from 'react';
import * as ops from '../lib/ops';
import { cur, useStore } from '../lib/store';
import type { Layer } from '../lib/types';
import type { Template } from '../schema/key.fields';
import { Canvas, Widget } from './Canvas';
import { Inspector } from './Inspector';
import { Keyboard } from './Keyboard';
import { LayoutList } from './LayoutList';
import { Palette } from './Palette';
import { Phone } from './Phone';
import { RowsEditor } from './RowsEditor';
import { SelectBar, type Range } from './SelectBar';

export function LayoutEditor() {
  const s = useStore(), { layout, layer, theme, li } = cur(s), drag = useRef<Template | null>(null);
  const [add, setAdd] = useState(false), [range, setRange] = useState<Range>('reading');
  const doc = s.doc;
  if (!doc) return <p className="ng-empty">Open a file that contains layouts, then pick one here.</p>;
  // Layouts and the settings rows do not need a current layout, so they stay reachable in a
  // config that holds none: without this, its toolbar and number row could not be edited.
  const rest = [
    <Widget key="layouts" id="layouts" title="Layouts" w={340} h={420} minW={260} minH={200}>{() => <LayoutList />}</Widget>,
    ...doc.kind === 'config' ? [<Widget key="rows" id="rows" title="Rows and toolbar" w={340} h={520} minW={260} minH={200}>{() => <div className="ng-scroll xo-fill"><RowsEditor /></div>}</Widget>] : [],
  ];
  if (!layout || !layer) return <div className="ng-scroll xo-fill"><Canvas id="layouts">{rest}</Canvas></div>;
  const editable = ops.editable(layout);
  // Run a layout operation on the active layer as one undoable step. `fn` may return the new selection.
  const run = (fn: (l: Layer) => string[] | void) => {
    if (!editable) return;
    let next: string[] | undefined;
    s.edit(d => { next = fn(d.layouts[li].layers[s.layer]) ?? undefined; });
    s.set({ sel: next ?? [] });
  };
  const keep = (fn: (l: Layer) => void) => run(l => { fn(l); return s.sel; });
  const dropNew = (r: number, i: number) => { const t = drag.current; drag.current = null; if (t) run(l => ops.insertKey(l, r, i, t.key)); };
  const addKey = (t: Template) => run(l => {
    const last = s.sel.at(-1), [r, i] = last ? ops.at(last) : [Math.max(0, l.rows.length - 1), l.rows.at(-1)?.length ?? 0];
    return ops.insertKey(l, r, last ? i + 1 : i, t.key);
  });

  return <div className="ng-scroll xo-fill"><Canvas id="layouts">{[
    <Widget key="preview" id="preview" title={layout.name} w={820} h={620} minW={360} minH={260}>{() => <div className="ng-scroll xo-fill">
      <div className="xo-cluster">
        {Object.keys(layout.layers).map(n => <button key={n} aria-pressed={n === s.layer} className={`ng-btn ng-btn-sm ${n === s.layer ? 'ng-btn-primary' : 'ng-btn-quiet'}`} onClick={() => s.set({ layer: n, sel: [] })}>{n}</button>)}
      </div>
      <fieldset disabled={!editable} className="xo-pane"><Palette onDrag={t => { drag.current = t; }} onAdd={addKey} /></fieldset>
      <Phone key={s.layoutId} layer={layer} theme={theme} settings={doc.settings}>{(m, zoom) => <Keyboard layer={layer} theme={theme} m={m} sel={s.sel} zoom={zoom} range={range} add={add}
        onSel={sel => s.set({ sel })} onMove={(r, i) => run(l => ops.move(l, s.sel, r, i))} onRemove={() => run(l => ops.remove(l, s.sel))}
        onSlide={d => run(l => ops.slide(l, s.sel, d))} onDropNew={dropNew} />}</Phone>
      <button className="ng-btn ng-btn-quiet xo-droprow" disabled={!editable} onClick={() => run(l => ops.addRow(l))}
        onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); dropNew(layer.rows.length, 0); }}>Add a row, or drop a key here to start one</button>
    </div>}</Widget>,
    <Widget key="panel" id="panel" title="Properties" w={340} h={620} minW={260} minH={200}>{() => <div className="ng-scroll xo-fill">
      <Inspector layer={layer} layers={Object.keys(layout.layers)} layerName={s.layer} sel={s.sel} editable={editable} run={run} keep={keep}
        copyTo={to => s.edit(d => ops.copyTo(d.layouts[li].layers[s.layer], s.sel, d.layouts[li].layers[to]))} />
    </div>}</Widget>,
    <Widget key="select" id="select" title="Select" w={136} h={300} minW={128} minH={160}>{() => <SelectBar layer={layer} sel={s.sel} onSel={sel => s.set({ sel })} add={add} onAdd={setAdd} range={range} onRange={setRange} />}</Widget>,
    ...rest,
  ]}</Canvas></div>;
}
