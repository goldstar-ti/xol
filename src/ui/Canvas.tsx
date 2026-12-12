import { Children, isValidElement, useEffect, useState, useRef, type ReactElement, type ReactNode } from 'react';
import { toApp } from '../lib/display';
import { clamp, dropped, fitHeight, pack, shift, STEP, useCanvas, type Box, type Mode } from '../lib/canvas';
import { Icon } from './Icon';
import { IconBtn } from './wb';

type WidgetProps = {
  id: string; title: string; caption?: string; actions?: ReactNode; hidden?: boolean;
  w: number; h: number; minW: number; minH: number; children: (box: Box) => ReactNode;
};
export const Widget = (_: WidgetProps): null => null;

type Drag = { id: string; mode: Mode; px: number; py: number; from: Box };
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function Canvas({ id, children }: { id: string; children: ReactElement<WidgetProps>[] }) {
  const ref = useRef<HTMLDivElement>(null), drag = useRef<Drag | null>(null);
  const [width, setWidth] = useState(0), [live, setLive] = useState<Record<string, Box>>({}), [order, setOrder] = useState<string[]>([]);
  const { cid, cards, hidden, hide, pin, put } = useCanvas();
  useEffect(() => {
    const ro = new ResizeObserver(() => setWidth(ref.current!.clientWidth)); ro.observe(ref.current!); return () => ro.disconnect();
  }, []);
  const specs = Children.toArray(children).filter(isValidElement).map(c => (c as ReactElement<WidgetProps>).props);
  const byDefault = specs.filter(p => p.hidden).map(p => p.id).join();
  useEffect(() => { useCanvas.getState().open(id, byDefault ? byDefault.split(',') : []); }, [id, byDefault]);
  const shown = cid === id ? specs.filter(p => !hidden.includes(p.id)) : [];
  const laid = pack(width, shown.map(p => ({ id: p.id, w: p.w, h: p.h, fixed: cards[p.id]?.box })));
  const box = (p: WidgetProps) => live[p.id] ?? laid[p.id];
  const min = (p: WidgetProps) => ({ w: p.minW, h: p.minH });

  const settle = (p: WidgetProps, mode: Mode, b: Box) => put(dropped(p.id, mode, b, width, min(p)));
  const start = (p: WidgetProps, mode: Mode) => (e: React.PointerEvent) => {
    if (cards[p.id]?.pinned) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: p.id, mode, px: e.clientX, py: e.clientY, from: box(p) };
  };
  const move = (p: WidgetProps) => (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== p.id) return;
    setLive(l => ({ ...l, [p.id]: shift(d.from, d.mode, toApp(e.clientX - d.px), toApp(e.clientY - d.py)) }));
  };
  const end = (p: WidgetProps) => () => {
    const d = drag.current; if (!d || d.id !== p.id) return;
    drag.current = null;
    const b = live[p.id]; if (!b) return;
    settle(p, d.mode, b);
    setLive(l => { const { [p.id]: _, ...rest } = l; return rest; });
  };
  const fit = (p: WidgetProps, b: Box) => (e: React.MouseEvent) => {   // lay the card out at its content's own height for one measure, then put it back
    const card = e.currentTarget.closest<HTMLElement>('.xo-widget')!, body = card.querySelector<HTMLElement>(':scope > .xo-widget-body')!, h = card.style.height;
    card.style.height = 'auto'; body.style.flex = 'none';
    const natural = card.offsetHeight;
    card.style.height = h; body.style.flex = '';
    settle(p, 'size', { ...b, h: fitHeight(natural, ref.current!.clientHeight - 2 * STEP, p.minH) });
  };
  const key = (p: WidgetProps, mode: Mode) => (e: React.KeyboardEvent) => {
    const a = ARROWS[e.key];
    if (!a || cards[p.id]?.pinned) return;
    e.preventDefault();
    settle(p, mode, shift(box(p), mode, a[0] * STEP, a[1] * STEP));
  };

  return <div className="xo-stage">
    <div className="xo-canvas" ref={ref}>
    {width > 0 && shown.map(p => {
      const b = clamp(box(p), width, min(p)), pinned = !!cards[p.id]?.pinned;
      return <section key={p.id} className="wb-card xo-widget" style={{ left: b.x, top: b.y, width: b.w, height: b.h, zIndex: order.indexOf(p.id) + 2 }}
        onPointerDown={() => setOrder(o => [...o.filter(x => x !== p.id), p.id])}>
        <header className="wb-card-bar">
          <button className="wb-icon-bare xo-grab" title="Move card" aria-label={`Move ${p.title}. Drag, or press an arrow key.`} disabled={pinned}
            onPointerDown={start(p, 'move')} onPointerMove={move(p)} onPointerUp={end(p)} onKeyDown={key(p, 'move')}><Icon id="grip-icon" /></button>
          <h2>{p.title}</h2>{p.caption && <span>{p.caption}</span>}{p.actions}
          <IconBtn bare icon="fit-height" label={`Fit ${p.title} to its content`} hint="Fit to height" disabled={pinned} onClick={fit(p, b)} />
          <IconBtn bare icon="pin" label={pinned ? `Unpin ${p.title}` : `Pin ${p.title}`} pressed={pinned} onClick={() => pin(p.id, b)} />
          <IconBtn bare icon="eye" label={`Hide ${p.title}`} onClick={() => hide(p.id)} />
        </header>
        <div className="xo-widget-body">{p.children(b)}</div>
        <button className="xo-grip" title="Resize card" aria-label={`Resize ${p.title}. Drag, or press an arrow key.`} disabled={pinned}
          onPointerDown={start(p, 'size')} onPointerMove={move(p)} onPointerUp={end(p)} onKeyDown={key(p, 'size')} />
      </section>;
    })}
    </div>
  </div>;
}
