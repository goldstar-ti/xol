// The keyboard at the foot of the screen, drawn at its real size in the place the real one opens.
// Tap a key to pick it, hold and drag to move it, pull the lime handle to change its width. With Several on, taps add keys and a drag paints a selection.
import { useEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import { bridge } from './bridge';
import { Icon, has } from './bits';
import { css } from './core/colour';
import { layoutNow, themeNow, editLayer, put, show, ui, useSide, useUi, editTheme } from './state';
import { num, on, view } from './core/doc';
import { dropAt, metrics, place, type Rect } from './core/geom';
import { move, pick } from './core/ops';
import { boardSkin, skin } from './core/shapes';
import { useStore } from './core/store';
import type { Key, Theme } from './core/types';
import { actOf } from './data/demos';
import { go as open, P, partOfKey, type Spot, useFind } from './find';
import { nameOf, onAim, Quick, type Target, useHold } from './hold';
import { useMake } from './make';
import { Pic } from './settings';
import { Live, useLive } from './stage';
import { Above, Extra, Scenes, Tiles, Tools, useFirst, useMarks, useTouch } from './touch';
import { EditOn, startEditing, type } from './type';

const LANG: Record<string, string> = { en: 'English', fr: 'French', de: 'German', es: 'Spanish' };
const GLYPHS: Record<string, string> = { '⇧': 'shift', '⌫': 'delete', '⏎': 'enter', '🌐': 'language_switch', ' ': 'space' };
export const iconOf = (k: Key) => (k.label ? GLYPHS[k.label] ?? '' : has(k.action.type) ? k.action.type : '');
export function Face({ k, lang = '', size = 23, hint = true, digits = false }: { k: Key; lang?: string; size?: number; hint?: boolean; digits?: boolean }) {
  const ic = iconOf(k), t = k.label || (k.action.type === 'text' ? '' : actOf(k.action)?.face ?? ''), h = k.hideHint ? '' : k.hint ?? k.longPress[0] ?? '', word = [...t].length > 2;
  return <>{hint && h && !(digits && /^\d$/.test(h)) && <small>{[...h].slice(0, 3).join('')}</small>}
    {k.action.type === 'space' ? <span className="lang">{lang && `‹ ${lang} ›`}</span> : ic ? <Icon id={ic} s={size + 1} /> : <span style={{ fontSize: (word ? size * 0.72 : size) * (k.labelScale ?? 1) }}>{t || (k.action.type === 'none' ? '' : k.action.type.replace(/_/g, ' '))}</span>}</>;
}
export const useMetrics = (w: number, t: Theme) => { const s = useStore(x => x.doc!.settings); return useMemo(() => {
  const n = (k: string, d: number) => (typeof s[k]?.value === 'number' ? s[k].value as number : d), m = metrics(s, t, (w * n('keyboard_width_percent', 100)) / 100);
  return { ...m, gap: m.gap * n('key_gap_column_scale', 1), gv: m.gap * 1.6 * n('key_gap_row_scale', 1) };
}, [s, t, w]); };
export function barHeight(d: { settings: any }, t: Theme) { return (t.toolbarHeightDp ?? num(d as any, 'toolbar_height')) + 9.6; }

export const dock: { at(x: number, y: number): [number, number] | null } = { at: () => null };

export function Dock({ width }: { width: number }) {
  const s = useStore(), d = s.doc!, u = useUi(), box = useRef<HTMLDivElement>(null);
  const lo = layoutNow(d, s.layoutId), t = themeNow(d, s.themeId), menu = u.tab === 'settings', layer = menu ? 'letters' : s.layer, v = useMemo(() => view(d, lo, layer), [d, lo, layer]);
  // On the Settings tab the keyboard is a menu: a little shorter, with the rest of its parts drawn round it.
  const scene = useFind(f => f.scene), live = useLive(), marks = useMarks(), [mapH, setMapH] = useState(330);
  const side = useSide(), tall = side ? Math.max(24, Math.min(42, Math.floor((window.innerHeight - u.top - u.bottom - 250 - (u.editing ? 50 : 0)) / 5) - 2)) : Math.max(26, Math.round(window.innerHeight * 0.042 - 2)), real = useMetrics(width, t), m = useMemo(() => (menu ? { ...real, keyH: Math.min(real.keyH, 42, tall), numH: Math.min(real.numH, 36, tall) } : real), [real, menu, tall]), { rects, H } = useMemo(() => place(v.layer, m), [v, m]);
  const bar = barHeight(d, t), foot = Math.max(num(d, 'bottom_padding'), 10 - u.bottom), fs = 23 * num(d, 'font_scale'), hs = 11 * num(d, 'hint_font_scale'), keys = u.tab === 'keys', first = useFirst(rects);
  const g = useRef<{ id: number; x: number; y: number; a?: string; mode: '' | 'none' | 'width' | 'lift' | 'paint'; timer: number; w0: number; unit: number; add: boolean } | null>(null);
  const [lift, setLift] = useState<{ x: number; y: number } | null>(null);
  const spot = useFind(f => f.spot), part = useFind(f => f.part);
  const pt = (e: { clientX: number; clientY: number }) => { const b = box.current!.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const hit = (p: { x: number; y: number }) => rects.find(k => p.x >= k.x - m.gap / 2 && p.x < k.x + k.w + m.gap / 2 && p.y >= k.y - 4 && p.y < k.y + k.h + 4);
  const one = keys && s.sel.length === 1 && !u.multi ? rects.find(k => k.a === s.sel[0]) : undefined;
  useEffect(() => { dock.at = (x, y) => { const p = pt({ clientX: x, clientY: y }); return p.y < -24 ? null : dropAt(rects, H, p.x, p.y); }; });

  // The empty places: beside a row, under the keys, and the gaps, each with the keys next to it and where a new one would go.
  const where = (cx: number, cy: number): Target | null => {
    const b = box.current?.getBoundingClientRect(); if (!b || cy < b.top) return b && cy > b.top - 5 ? { part: 'room', spot: {} } : null;
    const x = cx - b.left, y = cy - b.top; if (y > H + 14) return null;
    const last = Math.max(...rects.map(k => k.y + k.h)); if (y > last + 1) return { part: 'under', spot: {} };
    const r = rects.reduce((n, k) => (Math.abs(k.y + k.h / 2 - y) < Math.abs(n.y + n.h / 2 - y) ? k : n)).r, row = rects.filter(k => k.r === r), a = row[0], z = row[row.length - 1];
    if (x < a.x || x > z.x + z.w) return { part: 'ends', spot: { row: r, end: x < a.x ? 'left' : 'right' } };
    const next = row.findIndex(k => k.x + k.w / 2 > x), i = next < 0 ? row.length - 1 : Math.max(1, next);
    return row.length < 2 ? { part: 'ends', spot: { row: r } } : { part: 'gap', spot: { by: [row[i - 1].a, row[i].a], to: [r, i] } };
  };
  const { held, start } = useHold({ rects, H, W: m.W, at: (x, y) => pt({ clientX: x, clientY: y }) }), [low, setLow] = useState(false);
  const touch = useTouch(menu && scene === 'keys', { where, hold: (t, x, y) => { const b = touch.box.current!.getBoundingClientRect(); setLow(y - b.top > b.height * 0.5); return start(t, x, y); } });
  onAim(sp => useFind.setState({ spot: sp }));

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
    if (u.tab === 'live') return c.a ? type(rects.find(k => k.a === c.a)!.key) : undefined;
    if (u.tab === 'make') { const p = partOf(c.a ? rects.find(k => k.a === c.a)!.key : undefined); useMake.getState().set({ view: 'colour', role: p === 'enter' ? 'accent' : p === 'key' ? 'keys' : 'back' }); return; }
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
  useEffect(() => { if (menu && scene === 'keys' && touch.box.current) setMapH(touch.box.current.offsetHeight); }, [menu, scene, H]);
  if ((u.tab === 'packs' || u.tab === 'all') && !side) return null;
  if (u.tab === 'home' || u.tab === 'packs' || u.tab === 'look' || u.tab === 'all' || u.tab === 'boards') return <div className="dock"><Live k="" width={width} touch={(x, mo) => { show('settings'); useFind.setState({ scene: 'keys' }); open(x.part, mo, false, x.spot); }} /></div>;
  const top = <>{u.editing && <EditOn />}<Scenes /></>;
  if (menu && live !== null) return <div className="dock menu">{u.editing && <EditOn />}<Live k={live} width={width} folded={u.folded} /></div>;
  if (menu && u.folded) return <div className="dock menu">{top}</div>;
  if (menu && scene !== 'keys') return <div className="dock menu" style={{ paddingBottom: Math.min(foot, 8) }}>{top}<Tiles marks={marks} height={mapH} /></div>;
  return <div className={`dock${menu ? ' menu' : ''}`} style={{ ...(!side && ['make', 'theme', 'keys', 'size'].includes(u.tab) ? {} : boardSkin(t)), paddingBottom: menu ? 0 : foot }} aria-label="Your keyboard">
    {u.tab === 'size' && <div className="grip" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); grip.current = { y: e.clientY, h: m.keyH }; s.beginDrag(); }}
      onPointerMove={e => { const c = grip.current; if (c) { const h = Math.min(100, Math.max(24, Math.round(c.h + (c.y - e.clientY) / rows))); if (h !== m.keyH) setH(h); } }}
      onPointerUp={() => { grip.current = null; s.endDrag(); }} onPointerCancel={() => { grip.current = null; s.endDrag(); }}><Icon id="size" s={26} />Pull to resize</div>}
    {menu && top}
    <div ref={touch.box} className={menu ? 'map' : undefined} {...touch.props}>
    {menu ? <><Above marks={marks} rects={rects} /><Extra marks={marks} at="above" /><Tools marks={marks} ink={css(t.toolbarIcon ?? t.keyText)} back={css(t.toolCircleBackground)} height={Math.min(60, Math.max(24, Math.round((bar - 9.6) * 0.82)))} /><Extra marks={marks} at="top" /></> : <div className="bar" style={{ height: bar, background: css(t.toolbarBackground) }} onClick={() => u.tab === 'theme' && u.set({ part: 'bar' })}>
      {u.tab === 'live' && <button className="edit" onClick={e => { e.stopPropagation(); startEditing(); }}><Pic id="_draw" s={18} />Edit</button>}
      {['grid', 'emoji', 'clip', 'gear'].map(i => <i key={i} style={{ background: css(t.toolCircleBackground), color: css(t.toolbarIcon ?? t.keyText) }}><Icon id={i} s={22} /></i>)}</div>}
    <div ref={box} className={`board tab-${u.tab}`} style={{ width: m.W, height: H + (u.drop && u.drop[0] >= rows ? 12 : 0), margin: '0 auto' }} {...(menu ? {} : { onPointerDown: down, onPointerMove: go, onPointerUp: up, onPointerCancel: up })}>
      {rects.map((k: Rect) => { const sel = keys && s.sel.includes(k.a), st = skin(k.key, tt, false), lit = u.tab === 'theme' && u.colouring && partOf(k.key) === u.part, id = menu ? partOfKey(k.key, k.r) : '', mk = menu ? marks(id, first.has(k.a), k.a) : undefined;
        return <div key={k.a} className={`key${sel ? ' sel' : ''}${lift && sel || held?.lift && s.sel[0] === k.a ? ' gone' : ''}${lit ? ' lit' : ''}${mk?.cls ?? ''}`} data-a={k.a} {...(menu ? { 'data-part': id, role: 'button', tabIndex: first.has(k.a) ? 0 : -1, 'aria-label': ['letters', 'nums', 'comma'].includes(id) ? `${nameOf(k.key)} key` : P[id].n } : {})} style={{ ...st, left: k.x, top: k.y, width: k.w, height: k.h, fontSize: fs, fontWeight: bold ? 700 : 500, '--h': `${hs}px`, '--hc': css(t.hintText, 'inherit') } as React.CSSProperties}>
          <Face k={k.key} lang={LANG[lo.langId] ?? lo.name} size={fs} digits={!!v.layer.numberRow} />{mk?.mark}</div>; })}
      {one && !lift && <div className="pull" style={{ left: one.x + one.w - 11, top: one.y + one.h / 2 - 17 }} aria-hidden="true" />}
      {marker && <div className="mark" style={marker} />}
      {menu && place2(rects, m, part, spot, H).map((r, i) => <i key={i} className="spot" style={{ left: r[0], top: r[1], width: r[2], height: r[3] }} />)}
      {held?.row !== undefined && (z => z && <div className="mark" style={{ left: 2, width: m.W - 4, height: 6, top: held.row! > (spot.row ?? 0) ? z.y + z.h - 1 : z.y - 6 }} />)(rects.find(k => k.r === held.row))}
      {held?.lift && (r => r && <div className="lift" style={{ left: held.lift!.x - 34, top: held.lift!.y - 92 }}><Face k={r.key} size={28} hint={false} /></div>)(rects.find(k => k.a === s.sel[0]))}
      {lift && <div className="lift" style={{ left: lift.x - 34, top: lift.y - 92 }}>{s.sel.length > 1 ? `${s.sel.length} keys` : (r => r && <Face k={r.key} size={28} hint={false} />)(rects.find(k => k.a === s.sel[0]))}</div>}
    </div>
    {menu && <><Extra marks={marks} at="below" /><div data-part="under" role="button" tabIndex={0} aria-label={P.under.n} className={`under${part === 'under' ? ' hit' : ''}`} style={{ height: foot, '--low': `${-u.bottom}px` } as React.CSSProperties} /></>}{touch.over}
      {held?.note && <div className="held" role="status">{held.note}</div>}{menu && u.quick && <Quick part={part} spot={spot} low={low} />}</div>
  </div>;
}
export function partOf(k?: Key) { if (!k) return 'board'; const a = k.action.type; return a === 'text' || a === 'space' ? 'key' : ['enter', 'newline', 'editor_action'].includes(a) ? 'enter' : 'mod'; }
/** Where the empty place you chose is, so it can be lit. */
function place2(rects: Rect[], m: { gap: number; W: number }, part: string, spot: Spot, H: number): [number, number, number, number][] {
  if (part === 'gap' && spot.to) { const row = rects.filter(k => k.r === spot.to![0]), b = row[spot.to[1]], a = row[spot.to[1] - 1]; return a && b ? [[a.x + a.w - 1, a.y, Math.max(4, b.x - a.x - a.w) + 2, a.h]] : []; }
  if (part === 'ends' && spot.row !== undefined) { const row = rects.filter(k => k.r === spot.row), a = row[0], z = row[row.length - 1]; if (!a) return []; const w = Math.max(5, a.x), v = Math.max(5, m.W - z.x - z.w); return [[Math.min(0, a.x - w), a.y, w, a.h], [z.x + z.w, z.y, v, z.h]]; }
  void H; return [];
}
