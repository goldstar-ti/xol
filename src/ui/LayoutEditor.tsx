// file: src/ui/LayoutEditor.tsx
// The layout cards: keyboard preview, key properties and the Select bar. Each reads the shared store, so they sit anywhere on the canvas.
import { useRef } from 'react';
import * as ops from '../lib/ops';
import { cur, useStore } from '../lib/store';
import type { Layer } from '../lib/types';
import { useView } from '../lib/view';
import type { Template } from '../schema/key.fields';
import { Inspector } from './Inspector';
import { Keyboard } from './Keyboard';
import { Palette } from './Palette';
import { Phone } from './Phone';
import { SelectBar } from './SelectBar';

function useLayer() {
  const s = useStore(), { layout, layer, theme, li } = cur(s), editable = !!layout && ops.editable(layout);
  // Run a layout operation on the active layer as one undoable step. `fn` may return the new selection.
  const run = (fn: (l: Layer) => string[] | void) => {
    if (!editable) return;
    let next: string[] | undefined;
    s.edit(d => { next = fn(d.layouts[li].layers[s.layer]) ?? undefined; });
    s.set({ sel: next ?? [] });
  };
  const keep = (fn: (l: Layer) => void) => run(l => { fn(l); return s.sel; });
  return { s, layout, layer, theme, li, editable, run, keep };
}
const Missing = () => <p className="ng-empty">This layout has no keys on the selected layer. Pick another layout in Layouts.</p>;

export function PreviewCard() {
  const { s, layout, layer, theme, editable, run } = useLayer(), drag = useRef<Template | null>(null), { add, range } = useView();
  if (!s.doc || !layout || !layer) return <Missing />;
  const dropNew = (r: number, i: number) => { const t = drag.current; drag.current = null; if (t) run(l => ops.insertKey(l, r, i, t.key)); };
  const addKey = (t: Template) => run(l => {
    const last = s.sel.at(-1), [r, i] = last ? ops.at(last) : [Math.max(0, l.rows.length - 1), l.rows.at(-1)?.length ?? 0];
    return ops.insertKey(l, r, last ? i + 1 : i, t.key);
  });
  return <div className="ng-scroll xo-fill">
    <div className="xo-cluster">
      {Object.keys(layout.layers).map(n => <button key={n} aria-pressed={n === s.layer} className={`ng-btn ng-btn-sm ${n === s.layer ? 'ng-btn-primary' : 'ng-btn-quiet'}`} onClick={() => s.set({ layer: n, sel: [] })}>{n}</button>)}
    </div>
    <fieldset disabled={!editable} className="xo-pane"><Palette onDrag={t => { drag.current = t; }} onAdd={addKey} /></fieldset>
    <Phone key={s.layoutId} layer={layer} theme={theme} settings={s.doc.settings}>{(m, zoom) => <Keyboard layer={layer} theme={theme} m={m} sel={s.sel} zoom={zoom} range={range} add={add}
      onSel={sel => s.set({ sel })} onMove={(r, i) => run(l => ops.move(l, s.sel, r, i))} onRemove={() => run(l => ops.remove(l, s.sel))}
      onSlide={d => run(l => ops.slide(l, s.sel, d))} onDropNew={dropNew} />}</Phone>
    <button className="ng-btn ng-btn-quiet xo-droprow" disabled={!editable} onClick={() => run(l => ops.addRow(l))}
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); dropNew(layer.rows.length, 0); }}>Add a row, or drop a key here to start one</button>
  </div>;
}

export function PanelCard() {
  const { s, layout, layer, li, editable, run, keep } = useLayer();
  if (!layout || !layer) return <Missing />;
  return <div className="ng-scroll xo-fill">
    <Inspector layer={layer} layers={Object.keys(layout.layers)} layerName={s.layer} sel={s.sel} editable={editable} run={run} keep={keep}
      copyTo={to => s.edit(d => ops.copyTo(d.layouts[li].layers[s.layer], s.sel, d.layouts[li].layers[to]))} />
  </div>;
}

export function SelectCard() {
  const { s, layer } = useLayer(), { add, range, set } = useView();
  if (!layer) return <Missing />;
  return <SelectBar layer={layer} sel={s.sel} onSel={sel => s.set({ sel })} add={add} onAdd={add => set({ add })} range={range} onRange={range => set({ range })} />;
}
