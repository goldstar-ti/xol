// The one frame for the transient popover and every pinned panel: a title bar that drags, the entry, and a grip that resizes.
// Positions are app px (toApp), as on the card canvas. A drag ends in onDrop; the caller decides what the new box means.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { shift, STEP, type Box, type Mode } from '../../lib/box';
import { toApp } from '../../lib/display';
import { findEntry, type Found } from '../../lib/helpfallback';
import type { Rect } from '../../lib/helpplace';
import { MIN_BOX, type Pt } from '../../lib/helpwin';
import { useReading } from '../../lib/readstate';
import { Icon } from '../Icon';
import { ARROWS } from '../wb';
import { HelpEntry } from './HelpEntry';
import { ReadingBar, ReadingToggle } from './ReadingBar';
import { ReadWrap } from './ReadingWrap';
import { ShowMe } from './ShowMe';
import { useValue } from './useValue';

const DEAD = 4;
export type Drop = { mode: Mode; p?: Pt; travel: number };
type Drag = { mode: Mode; x: number; y: number; from: Box; on: boolean; last?: Box; travel: number };
type Props = {
  found?: Found | 'failed'; bar: ReactNode; className?: string; box?: Box; z?: number; docked?: boolean;
  onDrop(b: Box, how: Drop): void; onPointer?(p: Pt | null): void; onRaise?(): void; onOpen?(id: string): void;
  onPin?(b: Box): void; onClear?(r: Rect): void; tabs?: ReactNode; manual?: ReactNode; title?: string;
};

export function useFound(id: string) {
  const [got, set] = useState<{ id: string; found: Found | 'failed' }>();
  useEffect(() => { let live = true; findEntry(id).then(found => live && set({ id, found }), () => live && set({ id, found: 'failed' })); return () => { live = false; }; }, [id]);
  return got?.id === id ? got.found : undefined;
}

const styled = (b?: Box, z?: number): CSSProperties | undefined => b || z !== undefined ? { ...(b && { left: b.x, top: b.y, width: b.w, height: b.h }), '--xo-z': z } as CSSProperties : undefined;
export const boxOf = (el: Element): Box => { const r = el.getBoundingClientRect(); return { x: toApp(r.x), y: toApp(r.y), w: toApp(r.width), h: toApp(r.height) }; };
const pt = (e: PointerEvent): Pt => ({ x: toApp(e.clientX), y: toApp(e.clientY) });

export function HelpWindow({ found, bar, className = '', box, z, docked, onDrop, onPointer, onRaise, onOpen, onPin, onClear, tabs, manual, title: named }: Props) {
  const reading = useReading(s => s.open), value = useValue(typeof found === 'object' ? found.entry.id : ''), ref = useRef<HTMLElement>(null), drag = useRef<Drag | null>(null), [live, setLive] = useState<Box>();
  const down = (mode: Mode) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, x: e.clientX, y: e.clientY, from: boxOf(ref.current!), on: false, travel: 0 };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = toApp(e.clientX - d.x), dy = toApp(e.clientY - d.y);
    if (!d.on && Math.hypot(dx, dy) < DEAD) return;
    const b = shift(d.from, d.mode, dx, dy);
    d.on = true; d.travel = Math.hypot(dx, dy); d.last = { ...b, w: Math.max(MIN_BOX.w, b.w), h: Math.max(MIN_BOX.h, b.h) };
    setLive(d.last);
    if (d.mode === 'move') onPointer?.(pt(e));
  };
  const up = (e: PointerEvent) => {
    const d = drag.current; drag.current = null; setLive(undefined); onPointer?.(null);
    if (d?.on && d.last) onDrop(d.last, { mode: d.mode, p: pt(e), travel: d.travel });
  };
  const cancel = () => { drag.current = null; setLive(undefined); onPointer?.(null); };
  const key = (mode: Mode) => (e: KeyboardEvent) => {
    const a = ARROWS[e.key];
    if (!a || docked) return;
    e.preventDefault();
    const m = mode === 'size' || e.shiftKey ? 'size' : 'move', b = shift(boxOf(ref.current!), m, a[0] * STEP, a[1] * STEP);
    onDrop({ ...b, w: Math.max(MIN_BOX.w, b.w), h: Math.max(MIN_BOX.h, b.h) }, { mode: m, travel: 0 });
  };
  const handlers = { onPointerMove: move, onPointerUp: up, onPointerCancel: cancel };
  const title = named ?? (typeof found === 'object' ? found.entry.title : 'Help');

  return <section ref={ref} role="region" tabIndex={-1} aria-label={`Help: ${title}`} className={`xo-help-win ${className}`} data-live={live ? '' : undefined} style={styled(live ?? box, z)} onFocus={onRaise} onClick={onRaise}>
    <header className="xo-help-bar">
      <button className="xo-help-grab" aria-label={`Move ${title}. Drag, or press an arrow key. Hold Shift to resize.`} onPointerDown={down('move')} {...handlers} onKeyDown={key('move')}>
        <Icon id="grip-icon" /><span className="xo-help-title">{title}</span>
      </button>
      {!manual && <ReadingToggle />}
      {bar}
    </header>
    <div className="xo-help-body" data-manual={manual ? '' : undefined}>
      {tabs}
      {manual ?? <>
        {reading && <ReadingBar />}
        {typeof found === 'object' && <ShowMe id={found.entry.id} onPin={onPin && (() => onPin(boxOf(ref.current!)))} onClear={onClear} />}
        {!found && <p>Loading help.</p>}
        {found === 'failed' && <p>Help could not load. Check your connection, then hover the control again.</p>}
        {typeof found === 'object' && <>
          {found.fallback && <p className="xo-help-note">No help has been written for this yet, so this is built from the app's own text.</p>}
          <ReadWrap><HelpEntry entry={found.entry} value={value} area={found.area} onOpen={onOpen} /></ReadWrap>
        </>}
      </>}
    </div>
    {!docked && <button className="xo-grip" aria-label="Resize help window. Drag, or press an arrow key." onPointerDown={down('size')} {...handlers} onKeyDown={key('size')} />}
  </section>;
}
