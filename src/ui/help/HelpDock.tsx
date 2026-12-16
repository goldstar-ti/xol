// Wraps the card canvas in a grid with a slot on each edge; it is the full-bleed stage band of the shell. A docked panel sits in the flow, so the canvas narrows by its size and nothing covers a card.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { STEP } from '../../lib/box';
import { toApp } from '../../lib/display';
import { appView } from '../../lib/helppanels';
import { useHelp } from '../../lib/helpstate';
import { dockSize, EDGES, fitDocks, MIN_DOCK, type Edge } from '../../lib/helpwin';
import { ARROWS } from '../wb';
import { PanelWindow } from './HelpPanels';

function Splitter({ edge }: { edge: Edge }) {
  const { docks, setDock } = useHelp(), from = useRef<{ at: number; size: number } | null>(null);
  const vert = edge === 'left' || edge === 'right', sign = edge === 'right' || edge === 'bottom' ? -1 : 1;
  const set = (v: number) => setDock(edge, dockSize(edge, v, appView()));
  const at = (e: { clientX: number; clientY: number }) => vert ? e.clientX : e.clientY;
  return <div role="separator" tabIndex={0} className="xo-hdock-split" aria-label={`Resize the ${edge} dock. Press an arrow key, or drag.`} aria-orientation={vert ? 'vertical' : 'horizontal'} aria-valuenow={Math.round(docks[edge])} aria-valuemin={MIN_DOCK}
    onKeyDown={e => { const d = (ARROWS[e.key] ?? [0, 0])[vert ? 0 : 1]; if (!d) return; e.preventDefault(); set(docks[edge] + sign * d * STEP); }}>
    <button className="xo-hdock-drag" tabIndex={-1} aria-hidden="true" aria-label={`Drag to resize the ${edge} dock`}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { at: at(e), size: docks[edge] }; }}
      onPointerMove={e => { if (from.current) set(from.current.size + sign * toApp(at(e) - from.current.at)); }}
      onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }} />
  </div>;
}

export function HelpDock({ children }: { children: ReactNode }) {
  const { panels, docks } = useHelp(), [, tick] = useState(0);
  useEffect(() => { const r = () => tick(n => n + 1); addEventListener('resize', r); return () => removeEventListener('resize', r); }, []);
  const fit = fitDocks(docks, EDGES.filter(e => panels.some(p => p.dock === e)), appView()), size = (e: Edge) => `${fit[e]}px`;
  return <div className="xo-stage xo-hdock" style={{ gridTemplateColumns: `${size('left')} minmax(0, 1fr) ${size('right')}`, gridTemplateRows: `${size('top')} minmax(0, 1fr) ${size('bottom')}` }}>
    {children}
    {EDGES.filter(e => panels.some(p => p.dock === e)).map(e => <div key={e} className="xo-hdock-area" data-edge={e} style={{ gridArea: e }}>
      <div className="xo-hdock-stack">{panels.filter(p => p.dock === e).map(p => <PanelWindow key={p.key} p={p} docked />)}</div>
      <Splitter edge={e} />
    </div>)}
  </div>;
}
