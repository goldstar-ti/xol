// file: src/ui/Phone.tsx
// A phone-sized frame with the keyboard docked at the bottom, an orientation toggle and zoom.
// Fit measures the pane and the layout, so a tall layout opens whole instead of cut off.
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEVICES, metrics, place, type Metrics } from '../lib/geom';
import { Icon } from './Icon';
import type { Layer, Pref, Theme } from '../lib/types';

type Mode = 'fit' | 'phone' | 'width' | number;
const CHOICES: [Mode, string][] = [['fit', 'Fit keyboard'], ['phone', 'Fit phone'], [1, 'Zoom 1x'], [1.5, 'Zoom 1.5x'], [2, 'Zoom 2x'], ['width', 'Fit width']];
type Props = { layer: Layer; theme?: Theme; settings: Record<string, Pref>; children: (m: Metrics, zoom: number) => ReactNode };

export function Phone({ layer, theme, settings, children }: Props) {
  const [side, setSide] = useState<'portrait' | 'landscape'>('portrait'), [mode, setMode] = useState<Mode>('fit'), [room, setRoom] = useState({ w: 0, h: 0 });
  const view = useRef<HTMLDivElement>(null), dev = DEVICES[side], other = side === 'portrait' ? 'landscape' : 'portrait';
  const m = useMemo(() => metrics(settings, theme, dev.W), [settings, theme, dev.W]), H = useMemo(() => place(layer, m).H, [layer, m]);

  useLayoutEffect(() => {                                   // the room left in the pane after its real padding and the frame's border
    const el = view.current!, read = () => {
      const c = getComputedStyle(el), b = getComputedStyle(el.firstElementChild!), p = (s: CSSStyleDeclaration, x: string, y: string) => parseFloat(s.getPropertyValue(x)) + parseFloat(s.getPropertyValue(y));
      setRoom({ w: el.clientWidth - p(c, 'padding-left', 'padding-right') - p(b, 'border-left-width', 'border-right-width'), h: el.clientHeight - p(c, 'padding-top', 'padding-bottom') - p(b, 'border-top-width', 'border-bottom-width') });
    };
    read();
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = room.w > 0 && room.h > 0 ? { width: room.w / dev.W, fit: Math.min(room.w / dev.W, room.h / H), phone: Math.min(room.w / dev.W, room.h / dev.H) } : { width: 1, fit: 1, phone: 1 };
  const zoom = Math.min(4, Math.max(0.2, typeof mode === 'number' ? mode : fit[mode]));
  useLayoutEffect(() => { view.current!.scrollTop = view.current!.scrollHeight; }, [zoom, side, H]);   // keep the docked keyboard in view

  return <>
    <div className="xo-cluster">
      <button className="ng-icon-btn" title={`Show ${other}`} aria-label={`Show ${other}`} onClick={() => setSide(other)}><Icon id="rotate-icon" /></button>
      {CHOICES.map(([v, label]) => <button key={label} aria-pressed={v === mode} className={`ng-btn ng-btn-sm ${v === mode ? 'ng-btn-primary' : 'ng-btn-quiet'}`} onClick={() => setMode(v)}>{label}</button>)}
    </div>
    <div ref={view} className="xo-phone-view">
      <div className="xo-phone" style={{ width: dev.W * zoom, height: dev.H * zoom }}>
        <div className="xo-dock" style={{ left: ((dev.W - m.W) / 2) * zoom }}>{children(m, zoom)}</div>
      </div>
    </div>
  </>;
}
