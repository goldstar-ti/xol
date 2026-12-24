// The keyboard at the foot of the screen, drawn at its real size in the place the real one opens.
// Tap a key to pick it, hold and drag to move it, pull the lime handle to change its width. With Several on, taps add keys and a drag paints a selection.
import { useEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import { bridge } from './bridge';
import { Icon, has } from './bits';
import { css } from './core/colour';
import { layoutNow, themeNow, editLayer, put, ui, useUi, editTheme } from './state';
import { num, on, view } from './core/doc';
import { dropAt, metrics, place, type Rect } from './core/geom';
import { move, pick } from './core/ops';
import { boardSkin, skin } from './core/shapes';
import { useStore } from './core/store';
import type { Key, Theme } from './core/types';
import { actOf } from './data/demos';

const LANG: Record<string, string> = { en: 'English', fr: 'French', de: 'German', es: 'Spanish' };
const GLYPHS: Record<string, string> = { '⇧': 'shift', '⌫': 'delete', '⏎': 'enter', '🌐': 'language_switch', ' ': 'space' };
export const iconOf = (k: Key) => (k.label ? GLYPHS[k.label] ?? '' : has(k.action.type) ? k.action.type : '');
export function Face({ k, lang = '', size = 23, hint = true, digits = false }: { k: Key; lang?: string; size?: number; hint?: boolean; digits?: boolean }) {
  const ic = iconOf(k), t = k.label || (k.action.type === 'text' ? '' : actOf(k.action)?.face ?? ''), h = k.hideHint ? '' : k.hint ?? k.longPress[0] ?? '', word = [...t].length > 2;
  return <>{hint && h && !(digits && /^\d$/.test(h)) && <small>{[...h].slice(0, 3).join('')}</small>}
    {k.action.type === 'space' ? <span className="lang">{lang && `‹ ${lang} ›`}</span> : ic ? <Icon id={ic} s={size + 1} /> : <span style={{ fontSize: (word ? size * 0.72 : size) * (k.labelScale ?? 1) }}>{t || (k.action.type === 'none' ? '' : k.action.type.replace(/_/g, ' '))}</span>}</>;
}
export const useMetrics = (w: number, t: Theme) => { const s = useStore(x => x.doc!.settings); return useMemo(() => metrics(s, t, w), [s, t, w]); };
export function barHeight(d: { settings: any }, t: Theme) { return (t.toolbarHeightDp ?? num(d as any, 'toolbar_height')) + 9.6; }

export const dock: { at(x: number, y: number): [number, number] | null } = { at: () => null };

export function Dock({ width }: { width: number }) {
  const s = useStore(), d = s.doc!, u = useUi(), box = useRef<HTMLDivElement>(null);
  const lo = layoutNow(d, s.layoutId), t = themeNow(d, s.themeId), v = useMemo(() => view(d, lo, s.layer), [d, lo, s.layer]);
  const m = useMetrics(width, t), { rects, H } = useMemo(() => place(v.layer, m), [v, m]);
  const bar = barHeight(d, t), foot = num(d, 'bottom_padding'), fs = 23 * num(d, 'font_scale'), hs = 11 * num(d, 'hint_font_scale'), keys = u.tab === 'keys';
  const g = useRef<{ id: number; x: number; y: number; a?: string; mode: '' | 'none' | 'width' | 'lift' | 'paint'; timer: number; w0: number; unit: number; add: boolean } | null>(null);
  const [lift, setLift] = useState<{ x: number; y: number } | null>(null);
  const pt = (e: { clientX: number; clientY: number }) => { const b = box.current!.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const hit = (p: { x: number; y: number }) => rects.find(k => p.x >= k.x - m.gap / 2 && p.x < k.x + k.w + m.gap / 2 && p.y >= k.y - 4 && p.y < k.y + k.h + 4);
  const one = keys && s.sel.length === 1 && !u.multi ? rects.find(k => k.a === s.sel[0]) : undefined;
  useEffect(() => { dock.at = (x, y) => { const p = pt({ clientX: x, clientY: y }); return p.y < -24 ? null : dropAt(rects, H, p.x, p.y); }; });

  const down = (e: PE) => {
    const p = pt(e), k = hit(p); box.current!.setPointerCapture(e.pointerId);
    const handle = one && Math.abs(p.x - (one.x + one.w)) < 17 && p.y > one.y - 6 && p.y < one.y + one.h + 6;
    const total = one ? Math.max(...rects.filter(r => r.r === one.r).map(r => r.x + r.w)) : 0;
    const row = one ? rects.filter(r => r.r === one.r).reduce((n, r) => n + r.key.width, 0) : 1;
    g.current = { id: e.pointerId, ...p, a: k?.a, mode: handle ? 'width' : '', timer: 0, w0: one?.key.width ?? 1, unit: one ? (one.key.action.type === 'space' ? total / Math.max(row, 10) : (one.w + m.gap) / one.key.width) : 40, add: !!k && !s.sel.includes(k.a) };
    if (handle) { bridge.buzz(); s.beginDrag(); return; }
    if (!keys || !k) return;
    g.current.timer = window.setTimeout(() => { if (!g.current || g.current.mode) return; bridge.buzz(); g.current.mode = 'lift'; if (!s.sel.includes(k.a)) s.set({ sel: [k.a] }); setLift(p); ui().set({ drop: dropAt(rects, H, p.x, p.y) }); }, 300);
  };
  const go = (e: PE) => {
    const c = g.current; if (!c || c.id !== e.pointerId) return; const p = pt(e), far = Math.hypot(p.x - c.x, p.y - c.y) > 9;
    if (c.mode === 'width') { const w = Math.min(12, Math.max(0.25, Math.round((c.w0 + (p.x - c.x) / c.unit) * 20) / 20)); if (w !== one?.key.width) editLayer(l => pick(l, s.sel).forEach(k => { k.width = w; })); return; }
    if (c.mode === 'lift') { setLift(p); ui().set({ drop: dropAt(rects, H, p.x, p.y) }); return; }
    if (!c.mode && far) { clearTimeout(c.timer); c.mode = keys && u.multi ? 'paint' : 'none'; }
    if (c.mode === 'paint') { const k = hit(p), sel = useStore.getState().sel, both = [c.a, k?.a].filter(Boolean) as string[]; const next = c.add ? [...new Set([...sel, ...both])] : sel.filter(a => !both.includes(a)); if (next.length !== sel.length) s.set({ sel: next }); }
  };
  const up = () => {
    const c = g.current; g.current = null; if (!c) return; clearTimeout(c.timer);
    if (c.mode === 'width') return s.endDrag();
    if (c.mode === 'lift') { const drop = ui().drop; setLift(null); ui().set({ drop: null }); if (drop) editLayer(l => move(l, useStore.getState().sel, drop[0], drop[1])); return; }
    if (c.mode) return;
    if (u.tab === 'theme') return ui().set({ part: partOf(c.a ? rects.find(k => k.a === c.a)!.key : undefined) });
    if (!keys) return;
    if (!c.a) return s.set({ sel: [] });
    s.set({ sel: u.multi ? (s.sel.includes(c.a) ? s.sel.filter(a => a !== c.a) : [...s.sel, c.a]) : s.sel.length === 1 && s.sel[0] === c.a ? [] : [c.a] });
  };
  const marker = u.drop && (() => {
    const row = rects.filter(k => k.r === u.drop![0]), k = row[u.drop![1]], z = row[row.length - 1];
    return z ? { left: (k ? k.x : z.x + z.w + m.gap) - m.gap / 2 - 3, top: z.y - 2, width: 6, height: z.h + 4 } : { left: 4, top: H - 6, width: m.W - 8, height: 6 };
  })();
  // The grip on the top edge, on the Size tab: pull it to change the height of every row.
  const rows = v.layer.rows.length, grip = useRef<{ y: number; h: number } | null>(null), own = typeof t.keyHeightDp === 'number' && d.themes.some(x => x.id === t.id);
  const setH = (h: number) => own ? editTheme(x => { x.keyHeightDp = h; }) : put('key_height', 'int', h);
  const bold = on(d, 'bold_key_labels', false), radius = t.keyCornerRadiusDp ?? d.settings.key_corner_radius?.value, tt = radius != null && t.keyCornerRadiusDp == null ? { ...t, keyCornerRadiusDp: radius } : t;
  return <div className="dock" style={{ ...boardSkin(t), paddingBottom: foot }} aria-label="Your keyboard">
    {u.tab === 'size' && <div className="grip" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); grip.current = { y: e.clientY, h: m.keyH }; s.beginDrag(); }}
      onPointerMove={e => { const c = grip.current; if (c) { const h = Math.min(100, Math.max(24, Math.round(c.h + (c.y - e.clientY) / rows))); if (h !== m.keyH) setH(h); } }}
      onPointerUp={() => { grip.current = null; s.endDrag(); }} onPointerCancel={() => { grip.current = null; s.endDrag(); }}><Icon id="size" s={26} />Pull to resize</div>}
    <div className="bar" style={{ height: bar, background: css(t.toolbarBackground) }} onClick={() => u.tab === 'theme' && u.set({ part: 'bar' })}>
      {['grid', 'emoji', 'clip', 'gear'].map(i => <i key={i} style={{ background: css(t.toolCircleBackground), color: css(t.toolbarIcon ?? t.keyText) }}><Icon id={i} s={22} /></i>)}</div>
    <div ref={box} className={`board tab-${u.tab}`} style={{ width: m.W, height: H + (u.drop && u.drop[0] >= rows ? 12 : 0), margin: '0 auto' }} onPointerDown={down} onPointerMove={go} onPointerUp={up} onPointerCancel={up}>
      {rects.map((k: Rect) => { const sel = keys && s.sel.includes(k.a), st = skin(k.key, tt, false), lit = u.tab === 'theme' && u.colouring && partOf(k.key) === u.part;
        return <div key={k.a} className={`key${sel ? ' sel' : ''}${lift && sel ? ' gone' : ''}${lit ? ' lit' : ''}`} data-a={k.a} style={{ ...st, left: k.x, top: k.y, width: k.w, height: k.h, fontSize: fs, fontWeight: bold ? 700 : 500, '--h': `${hs}px`, '--hc': css(t.hintText, 'inherit') } as React.CSSProperties}>
          <Face k={k.key} lang={LANG[lo.langId] ?? lo.name} size={fs} digits={!!v.layer.numberRow} /></div>; })}
      {one && !lift && <div className="pull" style={{ left: one.x + one.w - 11, top: one.y + one.h / 2 - 17 }} aria-hidden="true" />}
      {marker && <div className="mark" style={marker} />}
      {lift && <div className="lift" style={{ left: lift.x - 34, top: lift.y - 92 }}>{s.sel.length > 1 ? `${s.sel.length} keys` : (r => r && <Face k={r.key} size={28} hint={false} />)(rects.find(k => k.a === s.sel[0]))}</div>}
    </div>
  </div>;
}
export function partOf(k?: Key) { if (!k) return 'board'; const a = k.action.type; return a === 'text' || a === 'space' ? 'key' : ['enter', 'newline', 'editor_action'].includes(a) ? 'enter' : 'mod'; }
