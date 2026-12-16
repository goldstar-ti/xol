import { Children, isValidElement, useEffect, useState, useRef, type ReactElement } from 'react';
import { toApp } from '../lib/display';
import { clamp, dropped, MARGIN, pack, settle, shift, STEP, useCanvas, type Box, type Mode } from '../lib/canvas';
import { ADVICE_H } from '../lib/advice';
import { useHelp } from '../lib/helpstate';
import { hooks } from '../lib/shortcuts';
import { Card, type Ctl, type WidgetProps } from './Card';
import { measureFit } from './fit';

export const Widget = (_: WidgetProps): null => null;

const DEAD = 4;
type Drag = { id: string; mode: Mode; px: number; py: number; from: Box; on: boolean };
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function Canvas({ id, children }: { id: string; children: ReactElement<WidgetProps>[] }) {
  const ref = useRef<HTMLDivElement>(null), drag = useRef<Drag | null>(null);
  const [width, setWidth] = useState(0), [live, setLive] = useState<Record<string, Box>>({}), [order, setOrder] = useState<string[]>([]);
  const { cid, cards, hidden, hide, pin, put, fit: saveFit, tidy } = useCanvas();
  useEffect(() => {
    const ro = new ResizeObserver(() => setWidth(ref.current!.clientWidth)); ro.observe(ref.current!); return () => ro.disconnect();
  }, []);
  const specs = Children.toArray(children).filter(isValidElement).map(c => (c as ReactElement<WidgetProps>).props);
  const byDefault = specs.filter(p => p.hidden).map(p => p.id).join();
  useEffect(() => { useCanvas.getState().open(id, byDefault ? byDefault.split(',') : []); }, [id, byDefault]);
  const shown = cid === id ? specs.filter(p => !hidden.includes(p.id)) : [];
  const { advice, hiddenAdvice } = useHelp(), line = (p: WidgetProps) => advice && !hiddenAdvice.includes(p.id) ? p.advice : undefined;
  const laid = pack(width, shown.map(p => ({ id: p.id, w: p.w, h: p.h, extra: line(p) ? ADVICE_H : 0, size: cards[p.id]?.size, fixed: cards[p.id]?.box })));
  const box = (p: WidgetProps) => live[p.id] ?? laid[p.id];
  const min = (p: WidgetProps) => ({ w: p.minW, h: p.minH });
  const room = () => ref.current!.clientHeight - 2 * STEP;
  const card = (p: WidgetProps) => ref.current!.querySelector<HTMLElement>(`[data-card="${p.id}"]`)!;
  useEffect(() => {
    hooks.tidy = () => tidy(Object.fromEntries(shown.filter(p => !cards[p.id]?.pinned).map(p => [p.id, measureFit(card(p), p.minW, width - 2 * MARGIN, room(), p.minH)])));
  });

  const drop = (p: WidgetProps, mode: Mode, b: Box) => {
    if (mode !== 'move') return put(dropped(p.id, mode, b, width, min(p)));
    const rest = shown.filter(o => o.id !== p.id);
    put(settle(p.id, b, rest.map(o => laid[o.id]), rest.flatMap(o => cards[o.id]?.box ?? []), width, min(p)));
  };
  const clear = (pid: string) => setLive(l => { const { [pid]: _, ...rest } = l; return rest; });
  const ctl = (p: WidgetProps, b: Box, pinned: boolean): Ctl => ({
    down: mode => e => {
      const hit = (e.target as Element).closest('button, input, select, a');
      if (pinned || (mode === 'move' && hit && !hit.classList.contains('xo-grab'))) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { id: p.id, mode, px: e.clientX, py: e.clientY, from: box(p), on: false };
    },
    move: e => {
      const d = drag.current; if (!d || d.id !== p.id) return;
      const [dx, dy] = [toApp(e.clientX - d.px), toApp(e.clientY - d.py)];
      if (!d.on && Math.hypot(dx, dy) < DEAD) return;
      d.on = true;
      setLive(l => ({ ...l, [p.id]: shift(d.from, d.mode, dx, dy) }));
    },
    up: () => {
      const d = drag.current; if (!d || d.id !== p.id) return;
      drag.current = null;
      const l = live[p.id]; if (!l) return;
      drop(p, d.mode, l); clear(p.id);
    },
    cancel: () => { if (drag.current?.id === p.id) { drag.current = null; clear(p.id); } },
    key: mode => e => {
      const a = ARROWS[e.key];
      if (!a || pinned) return;
      e.preventDefault();
      put(dropped(p.id, mode, shift(box(p), mode, a[0] * STEP, a[1] * STEP), width, min(p)));
    },
    fit: () => saveFit(p.id, measureFit(card(p), p.minW, Math.max(b.w, p.minW, width - MARGIN - b.x), room(), p.minH), b),
    pin: () => pin(p.id, b), hide: () => hide(p.id),
    raise: () => setOrder(o => [...o.filter(x => x !== p.id), p.id]),
  });

  return <div className="xo-stage">
    <div className="xo-canvas" ref={ref}>
    {width > 0 && shown.map(p => {
      const b = clamp(box(p), width, min(p)), pinned = !!cards[p.id]?.pinned;
      return <Card key={p.id} p={p} b={b} pinned={pinned} line={line(p)} z={order.indexOf(p.id) + 2} on={ctl(p, b, pinned)} />;
    })}
    </div>
  </div>;
}
