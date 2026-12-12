// file: src/ui/Keyboard.tsx
// The one keyboard renderer: layout canvas, theme preview and phone-size preview all use it.
// Click selects, Ctrl or Cmd click toggles one key, Shift click selects a range from the last clicked key, dragging empty space draws a marquee, dragging a key moves the selection.
// With the board focused: arrows move, Shift extends the range, Space toggles, Ctrl+A selects all, Escape clears, Delete removes, Alt+Left or Right slides.
import { useMemo, useRef, useState } from 'react';
import { css } from '../lib/colour';
import { toApp } from '../lib/display';
import { dropAt, place, vstep, type Metrics, type Rect } from '../lib/geom';
import { between, order } from '../lib/ops';
import type { Range } from './SelectBar';
import type { Layer, Theme } from '../lib/types';
import { boardSkin, GLYPH, hints, ICON, skin } from './shapes';

type Props = { layer: Layer; theme?: Theme; m: Metrics; sel: string[]; zoom?: number; range?: Range; add?: boolean; onSel(sel: string[]): void; onMove?(r: number, i: number): void; onRemove?(): void; onSlide?(d: -1 | 1): void; onDropNew?(r: number, i: number): void };

export function Keyboard({ layer, theme, m, sel, zoom = 1, range = 'reading', add = false, onSel, onMove, onRemove, onSlide, onDropNew }: Props) {
  const { rects, H } = useMemo(() => place(layer, m), [layer, m]);
  const box = useRef<HTMLDivElement>(null), start = useRef<{ x: number; y: number; key: boolean } | null>(null);
  const [drop, setDrop] = useState<[number, number] | null>(null);
  const [nav, setNav] = useState<{ a: string; f: string } | null>(null);     // anchor and focus of keyboard selection
  const [band, setBand] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const pt = (e: { clientX: number; clientY: number }) => { const b = box.current!.getBoundingClientRect(); return { x: toApp(e.clientX - b.left) / zoom, y: toApp(e.clientY - b.top) / zoom }; };

  const over = (e: React.DragEvent) => { if (!onDropNew) return; e.preventDefault(); const p = pt(e); setDrop(dropAt(rects, H, p.x, p.y)); };
  const dropNew = (e: React.DragEvent) => { if (!onDropNew || !drop) return; e.preventDefault(); onDropNew(...drop); setDrop(null); };

  const down = (e: React.PointerEvent, a?: string) => {
    e.stopPropagation(); box.current!.setPointerCapture(e.pointerId);
    start.current = { ...pt(e), key: !!a };
    const all = order(layer), anchor = nav && all.includes(nav.a) ? nav.a : null, toggle = e.ctrlKey || e.metaKey || (add && !e.shiftKey);
    if (!a) { setNav(null); if (!toggle && !e.shiftKey) onSel([]); return; }
    if (e.shiftKey && anchor) { const r = between(layer, anchor, a, range, rects); setNav({ a: anchor, f: a }); return onSel(add ? [...new Set([...sel, ...r])] : r); }
    setNav({ a, f: a });
    onSel(toggle ? (sel.includes(a) ? sel.filter(s => s !== a) : [...sel, a]) : sel.includes(a) ? sel : [a]);
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current, p = pt(e);
    if (!s || Math.hypot(p.x - s.x, p.y - s.y) < 4) return;
    if (s.key) return onMove && setDrop(dropAt(rects, H, p.x, p.y));
    const b = { x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) };
    setBand(b); onSel(rects.filter(k => k.x < b.x + b.w && k.x + k.w > b.x && k.y < b.y + b.h && k.y + k.h > b.y).map(k => k.a));
  };
  const up = () => { if (drop && onMove) onMove(...drop); start.current = null; setDrop(null); setBand(null); };

  const keydown = (e: React.KeyboardEvent) => {
    const all = order(layer), k = e.key.toLowerCase(), arrow = /^arrow(left|right|up|down)$/.test(k);
    if (!all.length || !(arrow || k === ' ' || k === 'escape' || k === 'delete' || ((e.ctrlKey || e.metaKey) && k === 'a'))) return;
    e.preventDefault();
    const f = nav && all.includes(nav.f) ? nav.f : sel[sel.length - 1] ?? all[0], a = nav && all.includes(nav.a) ? nav.a : sel[0] ?? f;
    if (k === 'escape') { setNav(null); return onSel([]); }
    if (k === 'delete') { setNav(null); return onRemove?.(); }
    if (k === 'a') { setNav({ a: all[0], f }); return onSel(all); }
    if (k === ' ') { setNav({ a: f, f }); return onSel(sel.includes(f) ? sel.filter(s => s !== f) : [...sel, f]); }
    if (e.altKey) return k === 'arrowleft' ? onSlide?.(-1) : k === 'arrowright' ? onSlide?.(1) : undefined;
    const d = k === 'arrowleft' || k === 'arrowup' ? -1 : 1, i = all.indexOf(f);
    const to = !sel.length && !nav ? f : k === 'arrowup' || k === 'arrowdown' ? vstep(rects, f, d) : all[Math.min(all.length - 1, Math.max(0, i + d))];
    setNav({ a: e.shiftKey ? a : to, f: to });
    onSel(e.shiftKey ? between(layer, a, to, range, rects) : [to]);
  };

  const marker = (() => {                                  // insertion bar for the pending drop
    if (!drop) return null;
    const inRow = rects.filter(k => k.r === drop[0]), k = inRow[drop[1]], last = inRow[inRow.length - 1];
    if (!last) return { left: 0, top: H, width: m.W, height: 3 };
    return { left: (k ? k.x : last.x + last.w + m.gap) - m.gap / 2 - 1, top: last.y, width: 3, height: last.h };
  })();

  return <div ref={box} className="xo-board" onPointerDown={e => down(e)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    onDragOver={over} onDrop={dropNew} onDragLeave={() => setDrop(null)}
    onKeyDown={keydown} tabIndex={0} role="group" aria-label="Keyboard layout. Use the arrow keys to move between keys."
    style={{ width: m.W, height: H + (drop ? 8 : 0), zoom, ...boardSkin(theme) }}>
    {rects.map((k: Rect) => { const h = hints(k.key, theme), ty = k.key.action.type;
      return <div key={k.a} className="xo-key" data-focus={nav?.f === k.a || undefined} onPointerDown={e => down(e, k.a)}
        style={{ left: k.x, top: k.y, width: k.w, height: k.h, ...skin(k.key, theme, sel.includes(k.a)), '--xo-hint': h.scale } as React.CSSProperties}>
        {h.tl && <small className="xo-hint-l" style={{ color: css(theme?.hintText, 'inherit') }}>{h.tl}</small>}
        {h.tr && <small style={{ color: css(theme?.hintText, 'inherit') }}>{h.tr}</small>}
        {k.key.label ?? (ICON[ty] ? <span className="xo-ico" data-icon={ICON[ty]} aria-hidden="true">{GLYPH[ty]}</span> : GLYPH[ty] ?? ty)}
      </div>; })}
    {marker && <div className="xo-marker" style={marker} />}
    {band && <div className="xo-band" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}
  </div>;
}
