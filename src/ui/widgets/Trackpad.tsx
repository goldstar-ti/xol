// A pad and a sample screen. Drag on the pad and the pointer follows by the steps and speeds you set with the lime dots.
import { useRef, useState, type PointerEvent } from 'react';
import { toApp } from '../../lib/display';
import { Pin, px, Readout, Spot, useSlide } from './kit';

export const FIELDS = ['trackpad_pointer_speed', 'trackpad_scroll_speed', 'trackpad_step_x_dp', 'trackpad_step_y_dp'];
export const Z = 1.5, PAD = { x: 18, y: 16, w: 250, h: 200 }, SCREEN = { x: 290, y: 16, w: 250, h: 160 }, BAR = { x: 546, y: 26, h: 140, thumb: 40 };
const CELL = { x: 72, y: 100 };

// How far a drag of `d` px travels on screen: whole steps only, scaled by the speed in percent.
export const travel = (d: number, stepDp: number, speed: number) => Math.trunc(d / (stepDp * Z)) * stepDp * Z * speed / 100;
const keep = (v: number, hi: number) => Math.min(hi, Math.max(0, v));

export function Trackpad() {
  const sx = useSlide('trackpad_step_x_dp', 1 / Z), sy = useSlide('trackpad_step_y_dp', 1 / Z, 'y'), ps = useSlide('trackpad_pointer_speed', 1 / 1.2), ss = useSlide('trackpad_scroll_speed', -3, 'y');
  const [at, setAt] = useState({ x: SCREEN.w / 2, y: SCREEN.h / 2, bar: 0 }), grab = useRef<{ x: number; y: number; from: typeof at } | null>(null);
  const down = (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); grab.current = { x: e.clientX, y: e.clientY, from: at }; };
  const move = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const dx = toApp(e.clientX - g.x), dy = toApp(e.clientY - g.y);
    setAt({ x: keep(g.from.x + travel(dx, sx.shown, ps.shown), SCREEN.w), y: keep(g.from.y + travel(dy, sy.shown, ps.shown), SCREEN.h), bar: keep(g.from.bar + travel(dy, sy.shown, ss.shown), BAR.h - BAR.thumb) });
  };
  const stop = () => { grab.current = null; };
  const cw = sx.shown * Z, ch = sy.shown * Z, thumb = BAR.y + at.bar + BAR.thumb / 2;
  return <div className="xo-scene xo-s-pad">
    <div className="xo-pad" data-draw role="img" aria-label="Pad. Drag on it to move the pointer." style={{ left: px(PAD.x), top: px(PAD.y), width: px(PAD.w), height: px(PAD.h), backgroundSize: `${px(cw)} ${px(ch)}` }}
      onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} />
    <div className="xo-stepbox" style={{ left: px(CELL.x), top: px(CELL.y), width: px(cw), height: px(ch) }} />
    <div className="xo-screen" style={{ left: px(SCREEN.x), top: px(SCREEN.y), width: px(SCREEN.w), height: px(SCREEN.h) }}>
      <span className="xo-pointer" style={{ left: px(at.x), top: px(at.y) }} /></div>
    <div className="xo-padbar" style={{ left: px(BAR.x), top: px(BAR.y), height: px(BAR.h) }}><span style={{ top: px(at.bar), height: px(BAR.thumb) }} /></div>
    <Spot label="Trackpad step X" at={[px(CELL.x + cw), px(CELL.y + ch / 2)]} a={sx} />
    <Spot label="Trackpad step Y" at={[px(CELL.x + cw / 2), px(CELL.y + ch)]} a={sy} />
    <Spot label="Trackpad scroll speed" at={[px(BAR.x + 3), px(thumb)]} a={ss} />
    <Spot label="Trackpad pointer speed" at={[px(SCREEN.x + at.x), px(SCREEN.y + at.y)]} a={ps} />
    <Pin at={[px(CELL.x + cw + 12), px(CELL.y)]}><Readout f="trackpad_step_x_dp" pre="step x" /><Readout f="trackpad_step_y_dp" pre="step y" /></Pin>
    <Pin at={[px(SCREEN.x + 12), px(SCREEN.y + SCREEN.h - 40)]}><Readout f="trackpad_pointer_speed" pre="pointer speed" /><Readout f="trackpad_scroll_speed" pre="scroll speed" /></Pin>
    <p className="xo-help">Drag on the pad. The pointer shows how far the same movement travels on the screen.</p>
  </div>;
}
