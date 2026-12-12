// file: src/ui/LayoutEditor.tsx
// The key properties card and the layer helper the keyboard card shares. Each reads the shared store, so they sit anywhere on the canvas.
import * as ops from '../lib/ops';
import { cur, useStore } from '../lib/store';
import type { Layer } from '../lib/types';
import { Inspector } from './Inspector';

export function useLayer() {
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
export const Missing = () => <p className="ng-empty">This layout has no keys on the selected layer. Pick another layout in Layouts.</p>;

export function PanelCard() {
  const { s, layout, layer, li, editable, run, keep } = useLayer();
  if (!layout || !layer) return <Missing />;
  return <div className="ng-scroll xo-fill">
    <Inspector layer={layer} layers={Object.keys(layout.layers)} layerName={s.layer} sel={s.sel} editable={editable} run={run} keep={keep}
      copyTo={to => s.edit(d => ops.copyTo(d.layouts[li].layers[s.layer], s.sel, d.layouts[li].layers[to]))} />
  </div>;
}
