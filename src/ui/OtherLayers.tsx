// A thumbnail of every layer except the open one. Click a tile to open that layer.
import { DEVICES, metrics } from '../lib/geom';
import { copyLayer, order } from '../lib/ops';
import { Missing, useLayer } from './LayoutEditor';
import { Keyboard } from './Keyboard';

const ZOOM = 0.69, none = () => {};

export function OtherLayers() {
  const { s, layout, theme, li, editable } = useLayer(), doc = s.doc;
  if (!doc || !layout) return <Missing />;
  const others = Object.entries(layout.layers).filter(([n]) => n !== s.layer), m = metrics(doc.settings, theme, DEVICES.portrait.W);
  const add = () => { let n = 1; while (layout.layers[`${s.layer} ${n}`]) n++; s.edit(d => { copyLayer(d.layouts[li], s.layer, `${s.layer} ${n}`); }); };
  return <div className="xo-scroll xo-fill">
    <span className="xo-note">{others.length} · click one to edit it</span>
    <div className="xo-tiles">
      {others.map(([n, l]) => <button key={n} className="xo-tile" aria-label={`Open the ${n} layer`} onClick={() => s.set({ layer: n, sel: [] })}>
        <span className="xo-tile-head"><b>{n}</b><small>{order(l).length} keys</small></span>
        <span className="xo-thumb" inert><Keyboard layer={l} theme={theme} m={m} sel={[]} zoom={ZOOM} onSel={none} /></span>
      </button>)}
      <button className="xo-tile xo-tile-add" disabled={!editable} data-tip={editable ? 'Add a layer as a copy of this one' : 'Duplicate this layout in Layouts to add a layer.'} onClick={add}>Add a layer</button>
    </div>
  </div>;
}
