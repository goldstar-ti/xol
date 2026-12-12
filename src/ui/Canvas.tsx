import { Children, isValidElement, useEffect, useState, useRef, type ReactElement, type ReactNode } from 'react';
import { clamp, pack, snap, useCanvas, type Box } from '../lib/canvas';
import { Icon } from './Icon';
import { IconBtn } from './wb';

type WidgetProps = {
  id: string; title: string; caption?: string; actions?: ReactNode; hidden?: boolean;
  w: number; h: number; minW: number; minH: number; children: (box: Box) => ReactNode;
};
export const Widget = (_: WidgetProps): null => null;

type Drag = { id: string; mode: 'move' | 'size'; px: number; py: number; from: Box };

export function Canvas({ id, children }: { id: string; children: ReactElement<WidgetProps>[] }) {
  const ref = useRef<HTMLDivElement>(null), drag = useRef<Drag | null>(null);
  const [width, setWidth] = useState(0), [live, setLive] = useState<Record<string, Box>>({}), [order, setOrder] = useState<string[]>([]);
  const { cid, cards, hidden, hide, pin, put, reset } = useCanvas();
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

  const start = (p: WidgetProps, mode: Drag['mode']) => (e: React.PointerEvent) => {
    if (cards[p.id]?.pinned) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: p.id, mode, px: e.clientX, py: e.clientY, from: box(p) };
  };
  const move = (p: WidgetProps) => (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== p.id) return;
    const dx = e.clientX - d.px, dy = e.clientY - d.py, f = d.from;
    setLive(l => ({ ...l, [p.id]: d.mode === 'move' ? { ...f, x: f.x + dx, y: f.y + dy } : { ...f, w: f.w + dx, h: f.h + dy } }));
  };
  const end = (p: WidgetProps) => () => {
    const d = drag.current; if (!d || d.id !== p.id) return;
    drag.current = null;
    const b = live[p.id]; if (!b) return;
    const done = d.mode === 'move' ? { ...b, x: snap(b.x), y: snap(b.y) } : { ...b, w: snap(b.w), h: snap(b.h) };
    put(Object.fromEntries(shown.map(q => [q.id, clamp(q.id === p.id ? done : box(q), width, min(q))])));
    setLive(l => { const { [p.id]: _, ...rest } = l; return rest; });
  };

  return <div className="xo-stage">
    <div className="xo-cluster xo-stagebar"><button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => { reset(); setLive({}); }}>Reset arrangement</button></div>
    <div className="xo-canvas" ref={ref}>
    {width > 0 && shown.map(p => {
      const b = clamp(box(p), width, min(p)), pinned = !!cards[p.id]?.pinned;
      return <section key={p.id} className="wb-card xo-widget" style={{ left: b.x, top: b.y, width: b.w, height: b.h, zIndex: order.indexOf(p.id) + 2 }}
        onPointerDown={() => setOrder(o => [...o.filter(x => x !== p.id), p.id])}>
        <header className="wb-card-bar">
          <span className="xo-grab" title="Move card" onPointerDown={start(p, 'move')} onPointerMove={move(p)} onPointerUp={end(p)}><Icon id="grip-icon" /></span>
          <h2>{p.title}</h2>{p.caption && <span>{p.caption}</span>}{p.actions}
          <IconBtn bare icon="pin" label={pinned ? `Unpin ${p.title}` : `Pin ${p.title}`} pressed={pinned} onClick={() => pin(p.id, b)} />
          <IconBtn bare icon="eye" label={`Hide ${p.title}`} onClick={() => hide(p.id)} />
        </header>
        <div className="xo-widget-body">{p.children(b)}</div>
        <span className="xo-grip" onPointerDown={start(p, 'size')} onPointerMove={move(p)} onPointerUp={end(p)} />
      </section>;
    })}
    </div>
  </div>;
}
