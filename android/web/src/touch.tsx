// The keyboard as a menu. On the Settings tab, what you do to a part of the drawn keyboard opens the settings for doing that to the real one.
import { useEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import { bridge } from './bridge';
import { Icon } from './bits';
import { ROW } from './core/doc';
import type { Rect } from './core/geom';
import { useStore } from './core/store';
import { changed, go, hits, ofPart, P, PARTS, partOfKey, useFind, type Scene } from './find';
import { Pic } from './settings';
import { toast, ui, useUi } from './state';

const HOLD: Record<string, string> = { letters: 'popup' };
const SCENES: [Scene, string, string][] = [['keys', 'Keyboard', ''], ['panels', 'Panels', 'panel'], ['tools', 'Tools', '_tool'], ['back', 'Behind', '_flip']];
export function Scenes() {
  const { scene, q, jump, set } = useFind(), fitting = useUi(u => u.fitting), n = useMemo(() => { const c: Record<string, number> = {}; for (const r of hits(q)) c[P[r.h].s] = (c[P[r.h].s] ?? 0) + 1; return c; }, [q]);
  return <div className="scenes"><div role="group" aria-label="Where to look">{SCENES.map(([id, t, i]) => <button key={id} aria-pressed={scene === id} onClick={() => { ui().set({ folded: false }); set({ scene: id, jump: jump + 1 }); }}>{i ? <Pic id={i} /> : <Icon id="keys" s={22} />}{t}{n[id] > 0 && <small>{n[id]}</small>}</button>)}</div>
    <button aria-label="Find by word" aria-pressed={q !== null} onClick={() => set({ q: q === null ? '' : null, chg: false })}><Icon id="search" /></button>
    <button aria-label="Size of this app" aria-pressed={fitting} onClick={() => ui().set({ fitting: !fitting })}><Pic id="_size" /></button><FoldBtn /></div>;
}
/** Puts the drawn keyboard away so the settings get its room, and brings it back. In the same corner of both bars. */
export const FoldBtn = () => { const f = useUi(u => u.folded); return <button className="fold-kb" aria-label={f ? 'Show the keyboard' : 'Hide the keyboard'} aria-expanded={!f} onClick={() => { bridge.buzz(); ui().set({ folded: !f }); }}><Icon id="down" s={22} />{f ? 'Show' : 'Hide'}</button>; };

// What the list says back to the keyboard: the part it is showing, the parts an open setting touches, how many answers a search has here, and where something has changed.
export function useMarks() {
  const { part, open, q, chg, scene } = useFind(), d = useStore(s => s.doc!), b = useStore(s => s.base!);
  const moved = useMemo(() => new Set(changed(d, b).map(r => r.h)), [d, b]);
  const found = useMemo(() => { const c: Record<string, number> = {}; for (const r of hits(q)) for (const p of new Set([r.h, ...(r.a ?? [])])) c[p] = (c[p] ?? 0) + 1; return c; }, [q]);
  const row = open ? ROW.get(open) : undefined, plain = q === null && !chg;
  // `first` is false on the second and later keys of a part, which carry its colour but not its number or dot.
  return (p: string, first = true) => ({
    cls: `${plain && p === part ? ' hit' : found[p] || row && (row.h === p || row.a?.includes(p)) ? ' lit' : ''}`,
    mark: first ? <>{moved.has(p) && <i className="dot" />}{found[p] > 0 && <em>{found[p]}</em>}</> : null, scene,
  });
}
const firstOf = (rects: Rect[]) => { const m = new Map<string, string>(); for (const k of rects) { const p = partOfKey(k.key, k.r); if (!m.has(p)) m.set(p, k.a); } return new Set(m.values()); };
export const useFirst = (rects: Rect[]) => useMemo(() => firstOf(rects), [rects]);

const part = (id: string) => ({ 'data-part': id, role: 'button', tabIndex: 0, 'aria-label': P[id].n });
type Marks = ReturnType<typeof useMarks>;
export const Above = ({ marks }: { marks: Marks }) => { const t = marks('text'), s = marks('strip'), c = marks('chips');
  return <><div {...part('text')} className={`said${t.cls}`}>See you at <u />{t.mark}</div>
    <div className="sugg"><div {...part('strip')} className={`w${s.cls}`}><span>the</span><b>home</b><span>work</span>{s.mark}</div><div {...part('chips')} className={`c${c.cls}`}><Pic id="chips" s={18} />2+4 = 6{c.mark}</div></div></>; };
export const Tools = ({ marks, ink, back, height }: { marks: Marks; ink: string; back: string; height: number }) => <div className="tbar" style={{ height, color: ink }}>{(['toolbox', 'bar', 'clips', 'voice'] as const).map(id => { const m = marks(id); return <div key={id} {...part(id)} className={id + m.cls} style={{ background: back }}>{id === 'bar' ? ['notes', 'cal', 'gifs', 'trans'].map(x => <Pic key={x} id={x} />) : <Pic id={id} />}{m.mark}</div>; })}</div>;
// Size, colours, sound and rows have no key of their own. Any part your layout has no key for joins them.
export const Shelf = ({ marks, rects }: { marks: Marks; rects: Rect[] }) => {
  const here = new Set(rects.map(k => partOfKey(k.key, k.r))), gone = ['nums', 'shift', 'del', 'sym', 'comma', 'emojikey', 'globe', 'enter', 'space'].filter(p => !here.has(p));
  return <div className="shelf">{([['size', 'Size'], ['looks', 'Colours'], ['feel', 'Sound'], ['rows', 'Rows'], ...gone.map(p => [p, ''])]).map(([id, n]) => { const m = marks(id); return <div key={id} {...part(id)} className={`${m.cls}${n ? '' : ' bare'}`}><Pic id={id} s={20} />{n}{m.mark}</div>; })}</div>;
};
export function Tiles({ marks, height }: { marks: Marks; height: number }) {
  const { scene, jump } = useFind(), box = useRef<HTMLDivElement>(null), ps = useMemo(() => { const l = PARTS.filter(p => p.s === scene); return scene === 'tools' ? l.sort((a, b) => a.n.localeCompare(b.n)) : l; }, [scene]);
  useEffect(() => { const b = box.current!, h = b.querySelector<HTMLElement>('.hit'); if (h) b.scrollTop = h.offsetTop - b.clientHeight / 2 + 20; }, [scene, jump]);
  return <div ref={box} className={`ptiles ${scene}`} style={{ height }}>{ps.map(p => { const m = marks(p.id); return <button key={p.id} data-part={p.id} className={m.cls} onClick={() => { const t = go(p.id, '', true); if (t) toast(t); }}><Pic id={p.id} />{p.n}<small>{ofPart(p.id).length}</small>{m.mark}</button>; })}</div>;
}

// Tap, hold (a ring fills) or swipe. A short swipe on the letters is a flick, a long or winding one is a glide.
export function useTouch(on: boolean, tap?: (part: string, mo: string) => void) {
  const box = useRef<HTMLDivElement>(null), g = useRef<{ id: number; part: string; x: number; y: number; pts: [number, number][]; moved: boolean; timer: number } | null>(null), [ring, setRing] = useState<{ x: number; y: number } | null>(null), [trail, setTrail] = useState('');
  useEffect(() => () => clearTimeout(g.current?.timer), []);
  const at = (e: PE): [number, number] => { const b = box.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  // The part under the finger, or the nearest one when it lands in a gap between keys.
  const find = (e: PE) => { const t = (e.target as Element).closest<HTMLElement>('[data-part]'); if (t) return t.dataset.part!; let best = '', far = 12;
    box.current!.querySelectorAll<HTMLElement>('[data-part]').forEach(k => { const r = k.getBoundingClientRect(), n = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (n < far) { far = n; best = k.dataset.part!; } }); return best; };
  const done = () => { clearTimeout(g.current?.timer); g.current = null; setRing(null); window.setTimeout(() => { if (!g.current) setTrail(''); }, 260); };
  const show = (p: string, m = '') => { if (tap) return tap(p, m); const t = go(p, m, true); if (t) toast(t); };
  const props = !on ? {} : {
    onPointerDown: (e: PE) => { if (g.current) return; const p = find(e); if (!p) return; const [x, y] = at(e); e.currentTarget.setPointerCapture(e.pointerId); setTrail(''); setRing({ x, y });
      g.current = { id: e.pointerId, part: p, x, y, pts: [[x, y]], moved: false, timer: window.setTimeout(() => { done(); show(HOLD[p] ?? p, 'h'); }, 500) }; },
    onPointerMove: (e: PE) => { const c = g.current; if (!c || c.id !== e.pointerId) return; const [x, y] = at(e); if (!c.moved && Math.hypot(x - c.x, y - c.y) > 13) { c.moved = true; clearTimeout(c.timer); setRing(null); } if (c.moved) { c.pts.push([x, y]); setTrail(c.pts.map(q => q.map(n => n.toFixed(1)).join()).join(' ')); } },
    onPointerUp: (e: PE) => { const c = g.current; if (!c || c.id !== e.pointerId) return; const [x, y] = at(e); done(); if (!c.moved) return show(c.part); show(c.part !== 'letters' ? c.part : Math.hypot(x - c.x, y - c.y) > 58 || c.pts.length > 30 ? 'glide' : 'flick', 'w'); },
    onPointerCancel: done,
    onClick: (e: React.MouseEvent) => { const p = (e.target as Element).closest<HTMLElement>('[data-part]')?.dataset.part; if (e.detail === 0 && p) show(p); },   // a screen reader's press has no pointer
    onKeyDown: (e: React.KeyboardEvent) => { const p = (e.target as HTMLElement).dataset.part; if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(p); } },
  };
  const over = on && <>{ring && <div className="ring" style={{ left: ring.x, top: ring.y }} />}{trail && <svg className="trail" aria-hidden="true"><polyline points={trail} /></svg>}</>;
  return { box, props, over };
}
