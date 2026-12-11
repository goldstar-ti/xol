// file: src/ui/Keyboard.tsx
// The one keyboard renderer: layout canvas, theme preview and phone-size preview all use it.
// Click selects, Shift or Ctrl click adds, dragging empty space draws a marquee, dragging a key moves the selection.
import { useMemo, useRef, useState } from 'react';
import { css } from '../lib/colour';
import { dropAt, place, type Metrics, type Rect } from '../lib/geom';
import type { Key, Layer, Theme } from '../lib/types';

const GLYPH: Record<string, string> = { delete: '⌫', enter: '↵', shift: '⇧', space: '', symbols: '?123', letters: 'ABC', language_switch: 'lang' };
const RADIUS: Record<string, string> = { NONE: '0', SHARP: '0', ROUNDED: '8px', PILL: '999px', SQUIRCLE: '30%', CUT: '8px 0' };

function skin(k: Key, t: Theme | undefined, on: boolean): React.CSSProperties {
  const o = t?.keyOverrides?.[k.label ?? ''] ?? {}, ty = k.action.type, plain = ty === 'text' || ty === 'space';
  return {
    background: css(o.background ?? (ty === 'enter' ? t?.enterKeyBackground : plain ? t?.keyBackground : t?.modifierKeyBackground), 'var(--nb-bg-surface-alt)'),
    color: css(o.text ?? (ty === 'enter' ? t?.enterKeyText : plain ? t?.keyText : t?.modifierKeyText ?? t?.keyText), 'var(--nb-text-primary)'),
    borderRadius: t?.keyCornerRadiusDp ?? RADIUS[t?.keyShape ?? 'ROUNDED'],
    border: `${t?.keyBorderWidthDp ?? 0}px solid ${css(o.border ?? t?.keyBorderColor)}`,
    outline: on ? '2px solid var(--nb-brand)' : undefined, outlineOffset: 1,
  };
}

type Props = { layer: Layer; theme?: Theme; m: Metrics; sel: string[]; zoom?: number; onSel(sel: string[]): void; onMove?(r: number, i: number): void };

export function Keyboard({ layer, theme, m, sel, zoom = 1, onSel, onMove }: Props) {
  const { rects, H } = useMemo(() => place(layer, m), [layer, m]);
  const box = useRef<HTMLDivElement>(null), start = useRef<{ x: number; y: number; key: boolean } | null>(null);
  const [drop, setDrop] = useState<[number, number] | null>(null);
  const [band, setBand] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const pt = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); return { x: (e.clientX - b.left) / zoom, y: (e.clientY - b.top) / zoom }; };

  const down = (e: React.PointerEvent, a?: string) => {
    e.stopPropagation(); box.current!.setPointerCapture(e.pointerId);
    start.current = { ...pt(e), key: !!a };
    const add = e.shiftKey || e.ctrlKey || e.metaKey;
    if (!a) { if (!add) onSel([]); }
    else onSel(add ? (sel.includes(a) ? sel.filter(s => s !== a) : [...sel, a]) : sel.includes(a) ? sel : [a]);
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current, p = pt(e);
    if (!s || Math.hypot(p.x - s.x, p.y - s.y) < 4) return;
    if (s.key) return onMove && setDrop(dropAt(rects, H, p.x, p.y));
    const b = { x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) };
    setBand(b); onSel(rects.filter(k => k.x < b.x + b.w && k.x + k.w > b.x && k.y < b.y + b.h && k.y + k.h > b.y).map(k => k.a));
  };
  const up = () => { if (drop && onMove) onMove(...drop); start.current = null; setDrop(null); setBand(null); };

  const marker = (() => {                                  // insertion bar for the pending drop
    if (!drop) return null;
    const inRow = rects.filter(k => k.r === drop[0]), k = inRow[drop[1]], last = inRow[inRow.length - 1];
    if (!last) return { left: 0, top: H, width: m.W, height: 3 };
    return { left: (k ? k.x : last.x + last.w + m.gap) - m.gap / 2 - 1, top: last.y, width: 3, height: last.h };
  })();

  return <div ref={box} className="xo-board" onPointerDown={e => down(e)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    style={{ width: m.W, height: H + (drop ? 8 : 0), zoom, background: css(theme?.boardBackground, 'var(--nb-bg-surface)') }}>
    {rects.map((k: Rect) => <div key={k.a} className="xo-key" onPointerDown={e => down(e, k.a)}
      style={{ left: k.x, top: k.y, width: k.w, height: k.h, ...skin(k.key, theme, sel.includes(k.a)) }}>
      {k.key.longPress[0] && <small style={{ color: css(theme?.hintText, 'inherit') }}>{k.key.longPress[0]}</small>}
      {k.key.label ?? GLYPH[k.key.action.type] ?? k.key.action.type}
    </div>)}
    {marker && <div className="xo-marker" style={marker} />}
    {band && <div className="xo-band" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}
  </div>;
}
