// The keyboard at the foot of the screen while a look is being tuned: true to size, redrawn on every step, with the piece that is changing marked.
import { useEffect, useMemo, useRef, useState } from 'react';
import { bridge } from './bridge';
import { Icon } from './bits';
import { ROW } from './core/doc';
import { useStore } from './core/store';
import { fi, go, isMod, looksOf, useFind, valOf } from './find';
import { draw, drawn, zones } from './live';
import { Pic } from './settings';
import type { Target } from './hold';
import { layoutNow, themeNow, toast } from './state';
import { FoldBtn, useTouch } from './touch';

/** The setting the picture is of: the one being changed, or on the looks page the whole keyboard. Null when the map should show instead. */
export function useLive(): string | null {
  const { focus, view, part, q, chg } = useFind();
  if (focus && drawn(focus)) return focus;
  if (q !== null || chg || view !== 'look' || focus) return null;
  // A part that isn't on the keyboard itself, such as the emoji panel, starts on its own picture.
  const own = looksOf(part).find(r => drawn(r.k)); return own && !KEYS.has(part) ? own.k : own ? '' : null;
}
const KEYS = new Set(['bar', 'strip', 'letters', 'size', 'space', 'nums', 'rows', 'looks', 'globe', 'comma', 'chips']);

export function Live({ k, width, touch, folded }: { k: string; width: number; folded?: boolean; touch?: (t: Target, mo: string) => void }) {
  const s = useStore(), d = s.doc!, base = s.base!, [old, setOld] = useState(false), [hot, setHot] = useState(false), r = k ? ROW.get(k) : undefined, v = r ? JSON.stringify(valOf(d, r)) : '', was = useRef(v + k), t = useTouch(true, { tap: touch ?? ((x, mo) => { const why = go(x.part, mo, true, x.spot); if (why) toast(why); }) });
  useEffect(() => { const now = v + k, moved = was.current !== now && was.current.endsWith(k); was.current = now; if (!moved) return; setHot(true); const x = window.setTimeout(() => setHot(false), 900); return () => clearTimeout(x); }, [v, k]);
  const pic = useMemo(() => draw(k, old ? base : d, themeNow(old ? base : d, s.themeId), layoutNow(d, s.layoutId), width), [k, old, base, d, s.themeId, s.layoutId, width]);
  if (!pic) return null;
  const wide = pic.w ?? width, scale = Math.min(1, width / wide, (window.innerHeight * (window.innerHeight < 621 ? 0.86 : 0.46)) / pic.h), mark = hot && !old ? zones(k) : [], all = r ? isMod(d, base, r) : d.settings !== base.settings, hold = (on: boolean) => () => { if (on) bridge.buzz(); setOld(on); };
  return <div className={`live${old ? ' old' : ''}`}>
    {!touch && <div className="live-bar"><button aria-label="Touch a part" onClick={() => fi().set({ focus: '', open: '', ...(fi().view === 'look' ? { view: 'main' as const } : {}) })}><Icon id="keys" s={24} /></button>
      <span><Pic id={pic.sketch ? '_draw' : '_ruler'} s={20} />{pic.sketch ? 'A sketch, not to size' : scale < 0.995 ? `True to size, at ${Math.round(scale * 100)}%` : 'Live, true to size'}</span>
      <button className="cmp" disabled={!all} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hold(true)(); }} onPointerUp={hold(false)} onPointerCancel={hold(false)} onKeyDown={e => (e.key === ' ' || e.key === 'Enter') && setOld(true)} onKeyUp={() => setOld(false)} onContextMenu={e => e.preventDefault()}><Pic id="_eye" s={22} />Before</button><FoldBtn /></div>}
    {mark.length > 0 && <style>{mark.map(m => `.live [data-z="${m}"]`).join()}{'{outline:2px solid #b6f23a!important;outline-offset:-1px;box-shadow:0 0 0 1.5px #0e1a1f!important}.live [data-z="gap"],.live [data-z="foot"]{background:#b6f23a}'}</style>}
    {!folded && <div className="live-box" ref={t.box} {...t.props} style={{ height: pic.h * scale }}><div className="live-in" style={{ width: wide, transform: scale < 0.995 ? `scale(${scale})` : undefined, marginLeft: (width - wide * scale) / 2 }}>{pic.el}</div>{t.over}{old && <b className="was">Before</b>}</div>}
  </div>;
}
