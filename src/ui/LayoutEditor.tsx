// file: src/ui/LayoutEditor.tsx
// The layer helper the cards share. It reads the shared store, so they sit anywhere on the canvas.
import * as ops from '../lib/ops';
import { cur, useStore } from '../lib/store';
import type { Layer } from '../lib/types';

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
