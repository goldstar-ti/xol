// Pinned help panels. PanelWindow is one panel, floating or docked; HelpPanels draws the floating ones and the strip that shows where a drag will dock.
import { useEffect, useState, type CSSProperties } from 'react';
import { toApp } from '../../lib/display';
import { place, type Rect } from '../../lib/helpplace';
import type { Box } from '../../lib/box';
import { appView, current, type Panel, type Tab } from '../../lib/helppanels';
import { loadPage } from '../../lib/help';
import { ref, unref } from '../../lib/manualnav';
import { useHelp } from '../../lib/helpstate';
import { edgeNear, fitBox, MIN_BOX, REACH, type Edge } from '../../lib/helpwin';
import { IconBtn, Seg } from '../wb';
import { HelpWindow, useFound } from './HelpWindow';
import { Ask } from './Ask';
import type { Target } from './AskText';
import { ManualReader } from './ManualReader';

const GAP = 8;
// The title of the manual page a panel shows; the plain word until it loads.
function usePageTitle(path: string | undefined) {
  const [got, set] = useState<{ path: string; title: string }>(), real = path && !path.startsWith('@') ? unref(path)[0] : '';
  useEffect(() => { let live = true; if (real) void loadPage(real).then(pg => live && pg && set({ path: real, title: pg.title })); return () => { live = false; }; }, [real]);
  return got?.path === real ? got.title : 'Manual';
}

// Moves a panel beside `a` (app px) when it covers it, keeping its size.
function clearOf(b: Box, a: Rect, to: (b: Box) => void) {
  if (b.x >= a.x + a.w || a.x >= b.x + b.w || b.y >= a.y + a.h || a.y >= b.y + b.h) return;
  const q = place(a, b, appView(), GAP);
  to({ x: q.x, y: q.y, w: q.w, h: q.h });
}

export function PanelWindow({ p, docked, z, onRaise, onPointer }: { p: Panel; docked?: boolean; z?: number; onRaise?(): void; onPointer?(pt: { x: number; y: number } | null): void }) {
  const { follow, nav, lock, setFollow, close, move, dock, go, setTab, setPage } = useHelp(), found = useFound(current(p)), view = p.tab ?? 'help', manual = view !== 'help', first = typeof found === 'object' ? found.entry.manual[0] : undefined;
  const page = p.page ?? (first && ref(first.page, first.anchor)), pageTitle = usePageTitle(page), title = view === 'ask' ? 'Ask' : manual ? pageTitle : undefined;
  const link = (t: Target) => 'help' in t ? (go(p.key, t.help), setTab(p.key, 'help')) : (setPage(p.key, t.page), setTab(p.key, 'manual'));
  return <HelpWindow found={found} title={title} className={docked ? 'xo-help-panel xo-help-docked' : 'xo-help-panel'} box={docked ? undefined : p.box} z={z} docked={docked}
    onRaise={onRaise} onPointer={onPointer}
    tabs={<Seg label="Panel view" options={['Help', 'Manual', 'Ask']} value={{ help: 'Help', manual: 'Manual', ask: 'Ask' }[view]} onChange={v => setTab(p.key, v.toLowerCase() as Tab)} />}
    manual={view === 'ask' ? <Ask go={link} /> : view === 'manual' && found ? <ManualReader key={current(p)} start={page} onNav={page => setPage(p.key, page)} /> : undefined} onClear={docked ? undefined : r => clearOf(p.box, { x: toApp(r.x), y: toApp(r.y), w: toApp(r.w), h: toApp(r.h) }, b => move(p.key, b))} onOpen={id => go(p.key, id)}
    onDrop={(b, { mode, p: pt, travel }) => {
      const edge = mode === 'move' && pt ? edgeNear(pt, appView(), REACH) : undefined, box = fitBox(b, appView(), MIN_BOX);
      if (edge) dock(p.key, edge);
      else if (!docked) move(p.key, box);
      else if (travel > REACH) dock(p.key, undefined, box);
    }}
    bar={<>
      {!manual && <IconBtn bare icon="back" label="Go back" disabled={p.hist.at === 0} onClick={() => nav(p.key, 'back')} />}
      {!manual && <IconBtn bare icon="forward" label="Go forward" disabled={p.hist.at === p.hist.ids.length - 1} onClick={() => nav(p.key, 'forward')} />}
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
