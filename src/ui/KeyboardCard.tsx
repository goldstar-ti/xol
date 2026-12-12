// The keyboard drawn to scale: layer tabs, selection bar, keyboard with a handle on every row height, key palette, then the heights and their total.
import { useRef } from 'react';
import { DEVICES, SCALE, metrics, place, share } from '../lib/geom';
import * as ops from '../lib/ops';
import { bands, outside, setHeight, type Band } from '../lib/prefs';
import type { Layer } from '../lib/types';
import { useView } from '../lib/view';
import type { Template } from '../schema/key.fields';
import { Keyboard } from './Keyboard';
import { Missing, useLayer } from './LayoutEditor';
import { Palette } from './Palette';
import { Phone } from './Phone';
import { RowHandles } from './RowHandles';
import { SelectBar } from './SelectBar';
import { Seg, Tag } from './wb';

const count = (l: Layer) => l.rows.reduce((n, r) => n + r.length, 0) + (l.numberRow?.length ?? 0);

export function KeyboardCard() {
  const { s, layout, layer, theme, li, editable, run } = useLayer(), drag = useRef<Template | null>(null), { add, range, side, set } = useView(), doc = s.doc;
  if (!doc || !layout || !layer) return <Missing />;
  const dropNew = (r: number, i: number) => { const t = drag.current; drag.current = null; if (t) run(l => ops.insertKey(l, r, i, t.key)); };
  const addKey = (t: Template) => run(l => {
    const last = s.sel.at(-1), [r, i] = last ? ops.at(last) : [Math.max(0, l.rows.length - 1), l.rows.at(-1)?.length ?? 0];
    return ops.insertKey(l, r, last ? i + 1 : i, t.key);
  });
  const addLayer = () => { let n = 1; while (layout.layers[`${s.layer} ${n}`]) n++; s.edit(d => { ops.copyLayer(d.layouts[li], s.layer, `${s.layer} ${n}`); }); };
  const bs = bands(doc.settings, theme), writable = doc.kind === 'config';
  return <div className="ng-scroll xo-fill">
    <div className="xo-cluster">
      <Seg label="Orientation" options={['Portrait', 'Landscape']} value={side === 'portrait' ? 'Portrait' : 'Landscape'} onChange={v => set({ side: v === 'Portrait' ? 'portrait' : 'landscape' })} />
    </div>
    <div className="xo-tabs" role="group" aria-label="Layers">
      {Object.entries(layout.layers).map(([n, l]) => <button key={n} className="xo-tab" aria-pressed={n === s.layer} onClick={() => s.set({ layer: n, sel: [] })}>
        {n} <small>{count(l)}</small></button>)}
      <button className="xo-tab xo-tab-add" aria-label="Add a layer" title={editable ? 'Add a layer as a copy of this one' : 'Duplicate this layout in Layouts to add a layer.'} disabled={!editable} onClick={addLayer}>+</button>
    </div>
    <div className="xo-selbar">
      <b>{s.sel.length === 1 ? '1 key selected' : `${s.sel.length} keys selected`}</b>
      <SelectBar layer={layer} sel={s.sel} onSel={sel => s.set({ sel })} add={add} onAdd={add => set({ add })} range={range} onRange={range => set({ range })} />
    </div>
    <Phone key={s.layoutId} layer={layer} theme={theme} settings={doc.settings} start={SCALE}>{(mt, zoom) =>
      <RowHandles layer={layer} m={mt} bands={bs} zoom={zoom} writable={writable} onSet={(k, dp) => s.edit(d => setHeight(d, k, dp))}>
        <Keyboard layer={layer} theme={theme} m={mt} sel={s.sel} zoom={zoom} range={range} add={add}
          onSel={sel => s.set({ sel })} onMove={(r, i) => run(l => ops.move(l, s.sel, r, i))} onRemove={() => run(l => ops.remove(l, s.sel))}
          onSlide={d => run(l => ops.slide(l, s.sel, d))} onDropNew={dropNew} />
      </RowHandles>}</Phone>
    <fieldset disabled={!editable} className="xo-pane"><Palette onDrag={t => { drag.current = t; }} onAdd={addKey} /></fieldset>
    <button className="ng-btn ng-btn-quiet xo-droprow" disabled={!editable} onClick={() => run(l => ops.addRow(l))}
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); dropNew(layer.rows.length, 0); }}>Add a row, or drop a key here to start one</button>
    <Heights layer={layer} bs={bs} side={side} m={metrics(doc.settings, theme, DEVICES[side].W)} />
  </div>;
}

function Heights({ layer, bs, side, m }: { layer: Layer; bs: Band[]; side: string; m: ReturnType<typeof metrics> }) {
  const total = Math.round(place(layer, m).H + outside(bs)), pct = Math.min(100, Math.round(share(total, side) * 100));
  return <div className="xo-block">
    <ul className="xo-legend" aria-label="Row heights">
      {bs.map(b => <li key={b.key}><b>{b.off ? 'off' : `${Math.round(b.dp)} dp`}</b><span>{b.name}</span><code>{b.key}</code><Tag>{b.from === 'theme' ? "the theme's" : b.from}</Tag></li>)}
    </ul>
    <div className="xo-total">
      <span className="xo-note">All rows: {total} dp, {pct}% of the {DEVICES[side].H} dp screen</span>
      <div className="xo-device" data-side={side} role="img" aria-label={`The keyboard covers ${pct}% of the screen height`}><i style={{ height: `${pct}%` }} /></div>
    </div>
  </div>;
}
