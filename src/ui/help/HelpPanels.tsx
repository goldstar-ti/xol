// Pinned help panels. PanelWindow is one panel, floating or docked; HelpPanels draws the floating ones and the strip that shows where a drag will dock.
import { useState, type CSSProperties } from 'react';
import { appView, current, type Panel } from '../../lib/helppanels';
import { useHelp } from '../../lib/helpstate';
import { edgeNear, fitBox, MIN_BOX, REACH, type Edge } from '../../lib/helpwin';
import { IconBtn } from '../wb';
import { HelpWindow, useFound } from './HelpWindow';

export function PanelWindow({ p, docked, z, onRaise, onPointer }: { p: Panel; docked?: boolean; z?: number; onRaise?(): void; onPointer?(pt: { x: number; y: number } | null): void }) {
  const { follow, nav, lock, setFollow, close, move, dock, go } = useHelp(), found = useFound(current(p));
  return <HelpWindow found={found} className={docked ? 'xo-help-panel xo-help-docked' : 'xo-help-panel'} box={docked ? undefined : p.box} z={z} docked={docked}
    onRaise={onRaise} onPointer={onPointer} onOpen={id => go(p.key, id)}
    onDrop={(b, { mode, p: pt, travel }) => {
      const edge = mode === 'move' && pt ? edgeNear(pt, appView(), REACH) : undefined, box = fitBox(b, appView(), MIN_BOX);
      if (edge) dock(p.key, edge);
      else if (!docked) move(p.key, box);
      else if (travel > REACH) dock(p.key, undefined, box);
    }}
    bar={<>
      <IconBtn bare icon="back" label="Go back" disabled={p.hist.at === 0} onClick={() => nav(p.key, 'back')} />
      <IconBtn bare icon="forward" label="Go forward" disabled={p.hist.at === p.hist.ids.length - 1} onClick={() => nav(p.key, 'forward')} />
      {follow && <IconBtn bare icon="lock" label="Lock this panel to its topic" pressed={p.locked} onClick={() => lock(p.key)} />}
      <IconBtn bare icon="follow" label={follow ? 'Switch to Stay mode. Follow mode is on.' : 'Switch to Follow mode. Stay mode is on.'} pressed={follow} onClick={() => setFollow(!follow)} />
      <IconBtn bare icon="close" label="Close help window" onClick={() => close(p.key)} />
    </>} />;
}

export function HelpPanels() {
  const { panels, docks } = useHelp(), [hint, setHint] = useState<Edge>(), [order, setOrder] = useState<string[]>([]);
  return <>
    {panels.filter(p => !p.dock).map(p => <PanelWindow key={p.key} p={p} z={order.indexOf(p.key)}
      onRaise={() => setOrder(o => [...o.filter(k => k !== p.key), p.key])} onPointer={pt => setHint(pt ? edgeNear(pt, appView(), REACH) : undefined)} />)}
    {hint && <div className="xo-dock-hint" data-edge={hint} style={{ '--xo-dock': `${docks[hint]}px` } as CSSProperties} />}
  </>;
}
