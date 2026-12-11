// file: src/ui/LayoutEditor.tsx
import { useState } from 'react';
import { DEVICES, metrics } from '../lib/geom';
import * as ops from '../lib/ops';
import { cur, useStore } from '../lib/store';
import type { Layer } from '../lib/types';
import { Keyboard } from './Keyboard';

export function LayoutEditor() {
  const s = useStore(), { layout, layer, theme, li } = cur(s);
  const [side, setSide] = useState<'portrait' | 'landscape'>('portrait'), [chars, setChars] = useState('');
  if (!s.doc || !layout || !layer) return <p className="ng-empty">Open a file that contains layouts, then pick one here.</p>;
  // Run a layout operation on the active layer as one undoable step. `fn` may return the new selection.
  const run = (fn: (l: Layer) => string[] | void) => { let next: string[] | undefined; s.edit(d => { next = fn(d.layouts[li].layers[s.layer]) ?? undefined; }); s.set({ sel: next ?? [] }); };
  const keep = (fn: (l: Layer) => void) => run(l => { fn(l); return s.sel; });
  const keys = ops.pick(layer, s.sel), one = keys.length === 1 ? keys[0] : null, list = chars.split(/\s+/).filter(Boolean);

  return <div className="xo-split">
    <section>
      <div className="ng-toolbar">
        <select className="ng-select" value={s.layoutId} onChange={e => s.set({ layoutId: e.target.value, layer: 'letters', sel: [] })}>
          {s.doc.layouts.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        {Object.keys(layout.layers).map(n => <button key={n} className={`ng-btn ng-btn-sm ${n === s.layer ? 'ng-btn-secondary' : 'ng-btn-quiet'}`} onClick={() => s.set({ layer: n, sel: [] })}>{n}</button>)}
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => setSide(side === 'portrait' ? 'landscape' : 'portrait')}>{side}</button>
      </div>
      <Keyboard layer={layer} theme={theme} m={metrics(s.doc.settings, theme, DEVICES[side].W)} sel={s.sel} zoom={side === 'portrait' ? 1.6 : 1}
        onSel={sel => s.set({ sel })} onMove={(r, i) => run(l => ops.move(l, s.sel, r, i))} />
    </section>
    <aside className="xo-pane">
      <h2>{keys.length ? `${keys.length} key${keys.length > 1 ? 's' : ''} selected` : 'Select keys to edit them'}</h2>
      {!!keys.length && <>
        <label className="xo-field"><span>Width</span><input className="ng-input" type="number" step={0.05} min={0.25} value={keys.every(k => k.width === keys[0].width) ? keys[0].width : ''}
          placeholder="Mixed" onChange={e => +e.target.value > 0 && keep(l => ops.patch(l, s.sel, { width: +e.target.value }))} /></label>
        <label className="xo-field"><span>Row span</span><input className="ng-input" type="number" min={1} max={4} value={keys[0].rowSpan} onChange={e => keep(l => ops.patch(l, s.sel, { rowSpan: Math.max(1, Math.round(+e.target.value)) }))} /></label>
        {one && <label className="xo-field"><span>Label</span><input className="ng-input" value={one.label ?? ''} onChange={e => keep(l => ops.patch(l, s.sel, { label: e.target.value || null }))} /></label>}
        <div className="ng-toolbar">
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.nudge(l, s.sel, -0.05))}>Narrower</button>
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.nudge(l, s.sel, 0.05))}>Wider</button>
          <button className="ng-btn ng-btn-sm" disabled={keys.length < 2} onClick={() => keep(l => ops.even(l, s.sel))}>Make equal</button>
        </div>
        <label className="xo-field"><span>Long-press characters</span><input className="ng-input" value={chars} placeholder={one ? one.longPress.join(' ') : 'Separate with spaces'} onChange={e => setChars(e.target.value)} /></label>
        <div className="ng-toolbar">
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.longPress(l, s.sel, list, 'set'))}>Replace</button>
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.longPress(l, s.sel, list, 'add'))}>Add</button>
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.longPress(l, s.sel, [], 'clear'))}>Clear</button>
        </div>
        <div className="ng-toolbar">
          <button className="ng-btn ng-btn-sm" onClick={() => run(l => ops.duplicate(l, s.sel))}>Duplicate</button>
          <select className="ng-select" value="" onChange={e => e.target.value && s.edit(d => ops.copyTo(d.layouts[li].layers[s.layer], s.sel, d.layouts[li].layers[e.target.value]))}>
            <option value="">Copy to layer...</option>{Object.keys(layout.layers).filter(n => n !== s.layer).map(n => <option key={n}>{n}</option>)}</select>
          <button className="ng-btn ng-btn-danger ng-btn-sm" onClick={() => run(l => ops.remove(l, s.sel))}>Delete keys</button>
        </div>
      </>}
    </aside>
  </div>;
}
