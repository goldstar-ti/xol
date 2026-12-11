import { Children, isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { BOARD_INSET, centred, clamp, load, snap, store, type Box } from '../lib/canvas';

type WidgetProps = { id: string; title: string; w: number; h: number; minW: number; minH: number; children: (box: Box) => ReactNode };
export const Widget = (_: WidgetProps): null => null;

type Drag = { id: string; mode: 'move' | 'size'; px: number; py: number; from: Box };

export function Canvas({ id, children }: { id: string; children: ReactElement<WidgetProps>[] }) {
  const ref = useRef<HTMLDivElement>(null), drag = useRef<Drag | null>(null);
  const [width, setWidth] = useState(0), [saved, setSaved] = useState<Record<string, Box> | null>(() => load(id));
  const [live, setLive] = useState<Record<string, Box>>({}), [order, setOrder] = useState<string[]>([]);
  useEffect(() => {
    const ro = new ResizeObserver(() => setWidth(ref.current!.clientWidth)); ro.observe(ref.current!); return () => ro.disconnect();
  }, []);
  const specs = Children.toArray(children).filter(isValidElement).map(c => (c as ReactElement<WidgetProps>).props);
  const home = centred(width, specs, 24);
  const box = (p: WidgetProps, i: number): Box => live[p.id] ?? saved?.[p.id] ?? home[i];
  const min = (p: WidgetProps) => ({ w: p.minW, h: p.minH });

  const start = (p: WidgetProps, i: number, mode: Drag['mode']) => (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: p.id, mode, px: e.clientX, py: e.clientY, from: box(p, i) };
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
    const next = Object.fromEntries(specs.map((q, i) => [q.id, clamp(q.id === p.id ? (d.mode === 'move' ? { ...b, x: snap(b.x), y: snap(b.y) } : { ...b, w: snap(b.w), h: snap(b.h) }) : box(q, i), width, min(q))]));
    store(id, next); setSaved(next); setLive(l => { const { [p.id]: _, ...rest } = l; return rest; });
  };
  const reset = () => { localStorage.removeItem('wmks.canvas.' + id); setSaved(null); setLive({}); };

  return <div className="xo-canvas" ref={ref}>
    <button className="ng-btn ng-btn-quiet ng-btn-sm xo-reset" onClick={reset}>Reset arrangement</button>
    {width > 0 && specs.map((p, i) => {
      const b = clamp(box(p, i), width, min(p));
      return <section key={p.id} className="xo-widget" style={{ left: b.x, top: b.y, width: b.w, height: b.h, zIndex: order.indexOf(p.id) + 2 }}
        onPointerDown={() => setOrder(o => [...o.filter(x => x !== p.id), p.id])}>
        <header className="xo-widget-bar" onPointerDown={start(p, i, 'move')} onPointerMove={move(p)} onPointerUp={end(p)}>{p.title}</header>
        <div className="xo-widget-body">{p.children(b)}</div>
        <span className="xo-grip" onPointerDown={start(p, i, 'size')} onPointerMove={move(p)} onPointerUp={end(p)} />
      </section>;
    })}
  </div>;
}

export const BoardFrame = ({ box, W, children }: { box: Box; W: number; children: (zoom: number) => ReactNode }) => {
  const zoom = Math.max(0.2, (box.w - BOARD_INSET) / W);
  return <div className="xo-frame" style={{ width: W * zoom }}>{children(zoom)}</div>;
};
