// file: src/ui/LayoutEditor.tsx
import { useState } from 'react';
import { DEVICES, metrics } from '../lib/geom';
import * as ops from '../lib/ops';
import { cur, useStore } from '../lib/store';
import type { Layer } from '../lib/types';
import { BoardFrame, Canvas, Widget } from './Canvas';
import { Keyboard } from './Keyboard';

export function LayoutEditor() {
  const s = useStore(), { layout, layer, theme, li } = cur(s);
  const [side, setSide] = useState<'portrait' | 'landscape'>('portrait'), [typed, setTyped] = useState({ at: '', text: '' }), [draft, setDraft] = useState<string | null>(null);
  const doc = s.doc;
  if (!doc || !layout || !layer) return <p className="ng-empty">Open a file that contains layouts, then pick one here.</p>;
  // Run a layout operation on the active layer as one undoable step. `fn` may return the new selection.
  const run = (fn: (l: Layer) => string[] | void) => { let next: string[] | undefined; s.edit(d => { next = fn(d.layouts[li].layers[s.layer]) ?? undefined; }); s.set({ sel: next ?? [] }); };
  const keep = (fn: (l: Layer) => void) => run(l => { fn(l); return s.sel; });
  const keys = ops.pick(layer, s.sel), one = keys.length === 1 ? keys[0] : null, at = [li, s.layer, ...s.sel].join(), chars = typed.at === at ? typed.text : '', list = chars.split(/\s+/).filter(Boolean);
  const same = keys.every(k => k.longPress.join(' ') === keys[0]?.longPress.join(' ')), current = same ? keys[0]?.longPress.join(' ') : 'Mixed';
  const act = (mode: 'set' | 'add' | 'clear') => { keep(l => ops.longPress(l, s.sel, mode === 'clear' ? [] : list, mode)); setTyped({ at, text: '' }); };

  const m = metrics(doc.settings, theme, DEVICES[side].W), name = draft ?? layout.name;

  return <div className="ng-scroll xo-fill"><Canvas id="layouts">
    <Widget id="preview" title={layout.name} w={820} h={560} minW={360} minH={260}>{box => <div className="ng-scroll xo-fill">
      <div className="ng-toolbar">
        <select className="ng-select" value={s.layoutId} onChange={e => s.set({ layoutId: e.target.value, layer: 'letters', sel: [] })}>
          {doc.layouts.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        {Object.keys(layout.layers).map(n => <button key={n} aria-pressed={n === s.layer} className={`ng-btn ng-btn-sm ${n === s.layer ? 'ng-btn-primary' : 'ng-btn-quiet'}`} onClick={() => s.set({ layer: n, sel: [] })}>{n}</button>)}
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => setSide(side === 'portrait' ? 'landscape' : 'portrait')}>{side}</button>
      </div>
      <BoardFrame box={box} W={m.W}>{zoom => <Keyboard layer={layer} theme={theme} m={m} sel={s.sel} zoom={zoom}
        onSel={sel => s.set({ sel })} onMove={(r, i) => run(l => ops.move(l, s.sel, r, i))} />}</BoardFrame>
    </div>}</Widget>
    <Widget id="panel" title="Properties" w={340} h={560} minW={260} minH={200}>{() => <div className="ng-scroll xo-fill">
      {!keys.length && <>
        <h2>Layout</h2>
        <label className="xo-field"><span>Name</span><input className="ng-input" value={name} aria-invalid={!name.trim()} onBlur={() => setDraft(null)}
          onChange={e => { const v = e.target.value; setDraft(v); if (v.trim()) s.edit(d => { d.layouts.find(l => l.id === s.layoutId)!.name = v; }); }} /></label>
        {!name.trim() && <p className="ng-alert" role="alert">Enter a name for this layout.</p>}
      </>}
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
        <label className="xo-field"><span>Long-press characters</span><input className="ng-input" value={chars} placeholder={current || 'Separate with spaces'} onChange={e => setTyped({ at, text: e.target.value })} /></label>
        <div className="ng-toolbar">
          <button className="ng-btn ng-btn-sm" onClick={() => act('set')}>Replace</button>
          <button className="ng-btn ng-btn-sm" onClick={() => act('add')}>Add</button>
          <button className="ng-btn ng-btn-sm" onClick={() => act('clear')}>Clear</button>
        </div>
        <div className="ng-toolbar">
          <button className="ng-btn ng-btn-sm" onClick={() => run(l => ops.duplicate(l, s.sel))}>Duplicate</button>
          <select className="ng-select" value="" onChange={e => e.target.value && s.edit(d => ops.copyTo(d.layouts[li].layers[s.layer], s.sel, d.layouts[li].layers[e.target.value]))}>
            <option value="">Copy to layer...</option>{Object.keys(layout.layers).filter(n => n !== s.layer).map(n => <option key={n}>{n}</option>)}</select>
          <button className="ng-btn ng-btn-danger ng-btn-sm" onClick={() => run(l => ops.remove(l, s.sel))}>Delete keys</button>
        </div>
      </>}
    </div>}</Widget>
  </Canvas></div>;
}
