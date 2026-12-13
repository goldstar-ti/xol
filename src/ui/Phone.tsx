// file: src/ui/Phone.tsx
// A phone-sized frame with the keyboard docked at the bottom and zoom. The top bar owns the orientation.
// The fit and zoom group ends the dark tool bar above the frame; a caller's own tools (the selection bar) come first.
// Fit measures the pane and the layout, so a tall layout opens whole instead of cut off.
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEVICES, metrics, place, type Metrics } from '../lib/geom';
import { useView } from '../lib/view';
import type { Layer, Pref, Theme } from '../lib/types';
import { Icon } from './Icon';

type Mode = 'fit' | 'phone' | 'width' | number;
const CHOICES: { v: Mode; label: string; icon?: string }[] = [
  { v: 'fit', label: 'Fit keyboard', icon: 'keyboard' }, { v: 'phone', label: 'Fit phone', icon: 'phone' },
  { v: 1, label: '1x' }, { v: 1.5, label: '1.5x' }, { v: 1.6, label: '1.6x' }, { v: 2, label: '2x' },
  { v: 'width', label: 'Width' },
];
type Props = { layer: Layer; theme?: Theme; settings: Record<string, Pref>; start?: Mode; bar?: ReactNode; children: (m: Metrics, zoom: number) => ReactNode };

export function Phone({ layer, theme, settings, start = 'fit', bar, children }: Props) {
  const side = useView(v => v.side), [mode, setMode] = useState<Mode>(start), [room, setRoom] = useState({ w: 0, h: 0 });
  const view = useRef<HTMLDivElement>(null), dev = DEVICES[side];
  const m = useMemo(() => metrics(settings, theme, dev.W), [settings, theme, dev.W]), H = useMemo(() => place(layer, m).H, [layer, m]);

  useLayoutEffect(() => {                                   // the room left in the pane after its real padding and the frame's border
    const el = view.current!, read = () => {
      const c = getComputedStyle(el), b = getComputedStyle(el.firstElementChild!), p = (s: CSSStyleDeclaration, x: string, y: string) => parseFloat(s.getPropertyValue(x)) + parseFloat(s.getPropertyValue(y));
      setRoom({ w: el.clientWidth - p(c, 'padding-left', 'padding-right') - p(b, 'border-left-width', 'border-right-width'), h: el.clientHeight - p(c, 'padding-top', 'padding-bottom') - p(b, 'border-top-width', 'border-bottom-width') });
    };
    read();
    const pin = () => { el.scrollTop = el.scrollHeight; };   // a resized card keeps the docked keyboard in view; only scrollTop is set, so no resize loop
    const ro = new ResizeObserver(() => { read(); pin(); }); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = room.w > 0 && room.h > 0 ? { width: room.w / dev.W, fit: Math.min(room.w / dev.W, room.h / H), phone: Math.min(room.w / dev.W, room.h / dev.H) } : { width: 1, fit: 1, phone: 1 };
  const zoom = Math.min(4, Math.max(0.2, typeof mode === 'number' ? mode : fit[mode]));
  useLayoutEffect(() => { view.current!.scrollTop = view.current!.scrollHeight; }, [zoom, side, H]);   // keep the docked keyboard in view

  return <>
    <div className="xo-selbar">
      {bar}
      <div className="wb-seg" role="group" aria-label="Fit and zoom">
        {CHOICES.map(({ v, label, icon }) => { const name = typeof v === 'number' ? `Zoom ${label}` : label; return <button key={label} title={name} aria-label={name} aria-pressed={v === mode} onClick={() => setMode(v)}>{icon ? <Icon id={`${icon}-icon`} /> : label}</button>; })}
      </div>
    </div>
    <div ref={view} className="xo-phone-view">
      <div className="xo-phone" style={{ width: dev.W * zoom, height: dev.H * zoom }}>
        <div className="xo-dock" style={{ left: ((dev.W - m.W) / 2) * zoom }}>{children(m, zoom)}</div>
      </div>
    </div>
  </>;
}
