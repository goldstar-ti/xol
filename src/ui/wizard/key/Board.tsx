// The current layer drawn from the real keyboard renderer, for choosing keys.
import { useMemo } from 'react';
import { DEVICES, metrics } from '../../../lib/geom';
import { cur, useStore } from '../../../lib/store';
import { Keyboard } from '../../Keyboard';

export function Board({ sel, onSel, add, zoom }: { sel: string[]; onSel(sel: string[]): void; add?: boolean; zoom: number }) {
  const s = useStore(), { layer, theme } = cur(s), m = useMemo(() => s.doc && metrics(s.doc.settings, theme, DEVICES.portrait.W), [s.doc, theme]);
  if (!layer || !m) return <p className="wb-empty">This layout has no keys on the selected layer. Pick another layout in Layouts.</p>;
  return <div className="xo-wiz-board"><Keyboard layer={layer} theme={theme} m={m} sel={sel} zoom={zoom} add={add} onSel={onSel} /></div>;
}
