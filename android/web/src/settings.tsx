// The Settings tab: the list for the part of the keyboard you touched, or for the word you typed. The keyboard itself is in dock.tsx and touch.tsx.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react';
import { bridge } from './bridge';
import { Words } from './words';
import guide from './data/help.json';
import { Btn, Icon } from './bits';
import { ROW, ROWS, type Row } from './core/doc';
import { useStore } from './core/store';
import type { Doc, Key } from './core/types';
import { addr, at, nudge, pick } from './core/ops';
import { skin } from './core/shapes';
import { actOf } from './data/demos';
import { Face, partOf } from './dock';
import { ALLOF, changed, EMPTIES, fi, GLYPH, go, groupFor, grouped, hits, isMod, languages, looksOf, NEAR, ofPart, otherLang, P, partOfKey, resetRow, setRow, type Spot, themed, togglePin, unmet, useFind, valOf, type View } from './find';
import { Acts, acts, BARS, keyOf, layerNow, nameOf, rowName, titleOf } from './hold';
import { Holds } from './keys';
import { drawn } from './live';
import { editLayer, rowScale, show, themeNow, toast, ui, useUi } from './state';

export const Pic = ({ id, s = 23 }: { id: string; s?: number }) => <svg className="pic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GLYPH[id] ?? '' }} />;
const open = (r: Row) => { const why = bridge.link(r.z ?? 'home'); if (why) toast(why === 'web' ? `In the app this opens ${r.w ?? r.n} in WM Keyboard.` : why); };
const to = (part: string) => { const t = go(part); if (t) toast(t); };
const clock = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`;
export const say = (r: Row, v: unknown) => (r.u === 'b' ? (v ? 'On' : 'Off') : r.u === 'c' ? r.o!.find(o => o[0] === v)?.[1] ?? 'Set in WM Keyboard' : typeof v !== 'number' || v < r.r![0] ? 'Auto' : r.r![3] === 'time' ? clock(v) : `${+v.toFixed(2)}${r.r![3] === 'x' ? '×' : r.r![3] && ` ${r.r![3]}`}`);

// A slider thin enough for one line. It moves only once the finger has gone sideways, so scrolling past it changes nothing.
export function Slide({ name, value, range, onChange }: { name: string; value: number | undefined; range: Row['r']; onChange(v: number): void }) {
  const [a, z, step] = range!, s = useStore(), g = useRef<{ x: number; on: boolean; last: number } | null>(null), box = useRef<HTMLDivElement>(null);
  const x = value === undefined ? a : Math.min(z, Math.max(a, value)), pct = `${((x - a) / (z - a)) * 100}%`;
  const fix = (v: number) => +Math.min(z, Math.max(a, a + Math.round((v - a) / step) * step)).toFixed(3);
  const at = (e: PE) => { const b = box.current!.getBoundingClientRect(), v = fix(a + ((e.clientX - b.left) / b.width) * (z - a)); if (v !== g.current!.last) { g.current!.last = v; onChange(v); } };
  const end = (e: PE) => { const c = g.current; if (!c) return; if (e.type === 'pointerup' && !c.on) { s.beginDrag(); at(e); s.endDrag(); } else if (c.on) s.endDrag(); g.current = null; };
  return <div ref={box} className="thin" role="slider" tabIndex={0} aria-label={name} aria-valuemin={a} aria-valuemax={z} aria-valuenow={x}
    onPointerDown={e => { g.current = { x: e.clientX, on: false, last: NaN }; }}
    onPointerMove={e => { const c = g.current; if (!c) return; if (!c.on && Math.abs(e.clientX - c.x) > 5) { c.on = true; e.currentTarget.setPointerCapture(e.pointerId); s.beginDrag(); } if (c.on) at(e); }}
    onPointerUp={end} onPointerCancel={end} onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); onChange(fix(x + d * step)); } }}><i style={{ width: pct }} /><u style={{ left: pct }} /></div>;
}

// WM Keyboard's own guide: the passage about a setting, and its picture when that passage has one.
type Section = { t: string; page: string; b: string; s: string | null; same?: 1 };
const GUIDE = guide as unknown as { sections: Section[]; map: Record<string, number>; shot: Record<string, string> };
const SHOTS = import.meta.glob('./data/shots/**/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
export const passage = (k: string) => { const sec = GUIDE.sections[GUIDE.map[k]] as Section | undefined, id = GUIDE.shot[k] ?? sec?.s, img = id ? SHOTS[`./data/shots/${id}.webp`] : undefined; return { sec, img }; };
const Rich = ({ text }: { text: string }) => <>{text.split(/\n+/).map((l, i) => { const li = l.startsWith('- '), bits = (li ? l.slice(2) : l).split('**').map((t, j) => (j % 2 ? <b key={j}>{t}</b> : t)); return li ? <p key={i} className="li">{bits}</p> : <p key={i}>{bits}</p>; })}</>;
function Guide({ r }: { r: Row }) {
  const { sec, img } = passage(r.k), own = !sec || sec.same;
  return <>{img && <button className="shot" aria-label={`Enlarge the picture: ${r.n}`} onClick={() => ui().set({ zoom: { src: img, alt: r.n } })}><img src={img} alt="" /><Icon id="search" s={20} /></button>}
    {own ? r.i && <Rich text={r.i} /> : <Rich text={sec.b} />}</>;
}
/** One setting: its name, a line of help that is always there, and its control. The rest opens on a tap of the name. */
export function Item({ r, part = '', tone = '' }: { r: Row; part?: string; tone?: string }) {
  const s = useStore(), d = s.doc!, isOpen = useFind(f => f.open === r.k), lit = useFind(f => f.focus === r.k), pinned = useFind(f => f.pins.includes(r.k)), v = valOf(d, r), mod = isMod(d, s.base!, r), away = r.h !== part, step = r.r?.[2] ?? 1, live = drawn(r.k);
  const nudge = (n: number) => { bridge.buzz(); setRow(r, +Math.min(r.r![1], Math.max(r.r![0], (typeof v === 'number' ? v : r.r![0]) + n * step)).toFixed(3)); };
  const over = themed(d, r);
  return <li className={`s ${tone}${lit ? ' now' : ''}`} data-k={r.k}>
    <div className="top">
      <button className="nm" aria-expanded={isOpen} onClick={() => fi().set(isOpen ? { open: '' } : { open: r.k, focus: r.k })}>{mod && <i className="dot" />}<span>{r.n}{away && <small className="from"><Pic id={r.h} s={16} />{P[r.h].n}</small>}</span></button>
      {(mod || r.u === 'n') && <button className="sq put" style={mod ? undefined : { visibility: 'hidden' }} aria-label={`Put back: ${r.n}`} onClick={() => { bridge.buzz(); resetRow(r); }}><Pic id="_reset" /></button>}
      {r.u === 'b' && <div className="onoff" role="group" aria-label={r.n}><button aria-pressed={v === true} onClick={() => { bridge.buzz(); setRow(r, true); }}>On</button><button aria-pressed={v === false} onClick={() => { bridge.buzz(); setRow(r, false); }}>Off</button></div>}
      {r.u === 'n' && <div className="slim"><Slide name={r.n} value={typeof v === 'number' ? v : undefined} range={r.r} onChange={x => setRow(r, x)} /><output>{say(r, v)}</output></div>}
      {r.u === 'o' && <button className="op" onClick={() => open(r)}><Pic id="_open" s={18} />Open</button>}
    </div>
    {r.u === 'c' && <div className="opts" role="group" aria-label={r.n}>{r.o!.map(([id, n]) => <button key={id} aria-pressed={v === id} onClick={() => { bridge.buzz(); setRow(r, id); }}>{n}</button>)}</div>}
    <p className={`help${over ? ' must' : ''}`}>{over ? <b>Your theme sets this itself, so it won’t show until the theme lets go.</b> : r.d}</p>
    {isOpen && <div className="more">
      {r.u === 'n' && <div className="row"><button className="sq" aria-label={`Less: ${r.n}`} onClick={() => nudge(-1)}><Icon id="minus" /></button><button className="sq" aria-label={`More: ${r.n}`} onClick={() => nudge(1)}><Icon id="plus" /></button><span>One step at a time</span></div>}
      {r.x && <p><b>WM Keyboard asks you something before it changes this, so change it there.</b></p>}
      {r.c === 'k' && !live && <p className="nolive"><Pic id="_x" s={18} />{r.u === 'o' ? 'No live preview: this one is set in WM Keyboard.' : 'No live preview: this one only shows on the phone.'}</p>}
      {r.c !== 'k' && !live && r.u !== 'o' && <p className="nolive"><Pic id="_does" s={18} />No live preview: it changes what the keyboard does, not how it looks.</p>}
      <Guide r={r} />
      <p className="w">{r.v !== undefined && r.u !== 'o' && `WM Keyboard’s own choice is ${say(r, r.v)}. `}{r.w && `WM Keyboard calls this “${r.w}”. `}{r.p && `It’s there under ${r.p}.`}</p>
      <div className="row"><Btn small icon="open" onClick={() => open(r)}>In WM Keyboard</Btn><button className="tag" aria-pressed={pinned} onClick={() => togglePin(r.k)}><Pic id="_pin" s={18} />{pinned ? 'Pinned to Home' : 'Pin to Home'}</button>{[r.h, ...(r.a ?? [])].filter(p => p !== part).map(p => <button key={p} className="tag" onClick={() => to(p)}><Pic id={p} s={18} />{P[p].n}</button>)}</div>
    </div>}
  </li>;
}

function Fold({ id, icon, children, items, part, tone }: { id: string; icon: string; children: ReactNode; items: Row[]; part: string; tone: string }) {
  const on = useFind(f => !!f.peek[id] || items.some(r => r.k === f.reveal));
  return <><li><button className="fold" aria-expanded={on} onClick={() => fi().set({ peek: { ...fi().peek, [id]: !on } })}><Pic id={icon} s={20} /><span>{children}</span><Icon id="down" s={20} /></button></li>{on && items.map(r => <Item key={r.k} r={r} part={part} tone={tone} />)}</>;
}
// One group of a part. What can't act yet and what is for other languages folds away, with how many.
function Group({ rows, part, id, d, base, langs }: { rows: Row[]; part: string; id: string; d: Doc; base: Doc; langs: string[] }) {
  const lang = rows.filter(r => otherLang(langs, r) && !isMod(d, base, r)), main = rows.filter(r => !lang.includes(r)), live = main.filter(r => !unmet(d, r)), wait: Record<string, Row[]> = {}, key = part + id;
  for (const r of main) { const u = unmet(d, r); if (u) (wait[u.join()] ??= []).push(r); }
  return <ul>{live.map(r => <Item key={r.k} r={r} part={part} />)}
    {Object.entries(wait).map(([w, g]) => { const [k, v, yes] = unmet(d, g[0])!, p = ROW.get(k)!, want = v === 1 ? (yes ? 'on' : 'off') : `${yes ? '' : 'not '}${p.o?.find(o => o[0] === v)?.[1] ?? v}`;
      return <Fold key={w} id={key + w} icon="_wait" items={live.includes(p) ? g : [p, ...g]} part={part} tone="in">{g.length} more need{g.length === 1 ? 's' : ''} <b>{p.n}</b> {v === 1 ? want : `set to ${want}`}</Fold>; })}
    {lang.length > 0 && <Fold id={`${key}lang`} icon="lang" items={lang} part={part} tone="in">{lang.length} only for {[...new Set(lang.map(r => r.g))].slice(0, 2).join(' or ')}{new Set(lang.map(r => r.g)).size > 2 ? ' and others' : ''}</Fold>}
  </ul>;
}

function Found({ langs }: { langs: string[] }) {
  const { q, peek } = useFind(), h = hits(q), w = (q ?? '').toLowerCase().trim();
  if (!w) return <><p className="empty">Type a word, or start from one of these. The keys that have an answer light up below, with how many.</p><div className="start">{ALLOF.map(([t, icon, f]) => <button key={t} className="tag" onClick={() => fi().set({ q: t, peek: {} })}><Pic id={icon} s={19} />{t[0].toUpperCase() + t.slice(1)} <small>{ROWS.filter(f).length}</small></button>)}</div></>;
  if (!h.length) return <p className="empty">Nothing matches. Try another word.</p>;
  const by: Record<string, Row[]> = {}; for (const r of h) (by[r.h] ??= []).push(r);
  return <>{Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([p, rs]) => {
    const all = !!peek[`f${p}`], other = rs.every(r => otherLang(langs, r)), top = [...rs].sort((a, b) => +b.n.toLowerCase().includes(w) - +a.n.toLowerCase().includes(w)), show = all ? top : other ? [] : top.slice(0, 3);
    return <section key={p}><button className="gh" onClick={() => to(p)}><Pic id={p} s={21} />{P[p].n}<span>{rs.length}</span></button>
      <ul>{show.map(r => <Item key={r.k} r={r} part={p} />)}{show.length < top.length && <li><button className="fold" onClick={() => fi().set({ peek: { ...peek, [`f${p}`]: true } })}><span>{other ? `${top.length} only for ${[...new Set(rs.map(r => r.g))].slice(0, 2).join(' or ')}` : `${top.length - show.length} more`}</span><Icon id="down" s={20} /></button></li>}</ul></section>; })}</>;
}

// The looks page opens on as many as fit, and never fewer than six.
function useRoom(box: React.RefObject<HTMLUListElement | null>, at: string, least: number): number {
  const fit = useUi(u => u.fit), tight = rowScale(fit) < 0.85, [n, setN] = useState(least), [high, setHigh] = useState(0);
  useEffect(() => { const list = box.current!.closest('.list')!, o = new ResizeObserver(() => setHigh(list.clientHeight)); o.observe(list); return () => o.disconnect(); }, []);
  useLayoutEffect(() => setN(least), [fit, at, tight, high]);
  // One more at a time while there is still room for one.
  useLayoutEffect(() => { const ul = box.current!, list = ul.closest('.list')!, all = ul.children.length; if (!tight || all < n || n > 40) return; const used = [...list.children].reduce((h, e) => h + e.getBoundingClientRect().height, 0); if (used + ul.offsetHeight / all < list.clientHeight) setN(n + 1); }, [n, fit, at, tight, high]);
  return n;
}
const THEME_PART = (part: string, k?: Key) => (k ? partOf(k) : BARS.includes(part) || part === 'room' ? 'bar' : 'board');
/** The places round the one you touched, so a tap that landed a little off is one tap from right, and its colours. */
function Around({ part }: { part: string }) {
  const { spot } = useFind(), sel = useStore(s => s.sel[0]), l = layerNow(), k = spot.a ? keyOf(l, sel) : undefined, r = k ? at(sel)[0] : spot.row ?? spot.to?.[0], keys = spot.by ?? [], n = r === undefined ? 0 : ((r < 0 ? l.numberRow : l.rows[r]) ?? []).length;
  const near = [...new Set(NEAR.filter(x => x.includes(part)).flat())].filter(p => p !== part && !(r !== undefined && (p === 'ends' || p === 'gap'))), tap = (p: string, spot = {}) => () => { const t = go(p, '', true, spot); if (t) toast(t); };
  return <div className="near" aria-label="Close by">
    {keys.map(a => { const x = keyOf(l, a); return x && <button key={a} className="tag" onClick={tap(partOfKey(x, at(a)[0]), { a })}><Icon id="keys" s={16} />{nameOf(x)}</button>; })}
    {k && r !== undefined && <button className="tag" onClick={tap('gap', n > 1 ? { by: at(sel)[1] ? [addr(r, at(sel)[1] - 1), sel] : [sel, addr(r, 1)], to: [r, at(sel)[1] || 1] } : { to: [r, 1] })}><Pic id="gap" s={16} />Space beside it</button>}
    {r !== undefined && part !== 'ends' && <button className="tag" onClick={tap('ends', { row: r })}><Pic id="ends" s={16} />{rowName(r)}</button>}
    {near.map(p => <button key={p} className="tag" onClick={() => to(p)}><Pic id={p} s={16} />{p === 'size' ? 'Whole keyboard' : p === 'ends' ? 'Rows' : P[p].n}</button>)}
    {P[part].s === 'keys' && <button className="tag" onClick={() => { ui().set({ part: THEME_PART(part, k) }); show('theme'); }}><Icon id="theme" s={16} />Colours</button>}
  </div>;
}
/** What belongs to the one key you touched: what it shows, types, holds and swipes. */
function OneKey({ k }: { k: Key }) {
  const s = useStore(), sel = s.sel, [more, setMore] = useState(false), t = themeNow(s.doc!, s.themeId), set = (p: Partial<Key>) => editLayer(l => pick(l, sel).forEach(x => Object.assign(x, p))), text = ['text', 'none'].includes(k.action.type), act = actOf(k.action), swipes = ['up', 'left', 'right', 'down'] as const, box = { autoCapitalize: 'off', autoComplete: 'off', autoCorrect: 'off', spellCheck: false } as const;
  return <section className="onekey" id="g-key"><h2 className="mo"><Icon id="keys" s={17} />This key<span>Only this one changes</span></h2>
    <div className="k-top"><div className="k-face" style={{ ...skin(k, t, false), position: 'relative' }}><Face k={k} size={24} /></div>
      <label>Shows<input id="key-label" value={k.label ?? ''} onChange={e => set({ label: e.target.value })} {...box} /></label>
      {text ? <label>Types<input id="key-output" value={k.output ?? ''} placeholder={k.label ?? ''} onChange={e => set({ output: e.target.value || null })} {...box} /></label> : <span />}
      <div className="k-w"><button className="sq" aria-label="Narrower" onClick={() => { bridge.buzz(); editLayer(l => nudge(l, sel, -0.25)); }}><Icon id="minus" /></button><label>Width<output>{k.width}</output></label><button className="sq" aria-label="Wider" onClick={() => { bridge.buzz(); editLayer(l => nudge(l, sel, 0.25)); }}><Icon id="plus" /></button></div></div>
    <div className="k-two"><button className="k-row" aria-expanded={more} onClick={() => setMore(!more)}><span>Hold</span><b>{k.longPress.length ? k.longPress.join('  ') : 'None'}</b><Icon id="down" s={18} /></button>
      <button className="k-row" onClick={() => ui().set({ sheet: 'actions' })}><span>Does</span><b>{k.action.type === 'text' ? 'Types' : act?.name ?? k.action.type.replace(/_/g, ' ')}</b><Icon id="right" s={18} /></button></div>
    {more && <div className="k-more"><Holds key={sel[0]} k={k} /></div>}
    <div className="k-row k-swipe"><span>Swipe</span>{swipes.map(d => <label key={d} aria-label={`Swipe ${d}`}><Icon id={d === 'down' ? 'dn' : d} s={15} /><input id={`flick-${d}`} value={typeof k.flick?.[d] === 'string' ? k.flick[d] : ''} onChange={e => { const f = { ...k.flick }; if (e.target.value) f[d] = e.target.value; else delete f[d]; set({ flick: f }); }} {...box} /></label>)}</div>
  </section>;
}
/** Every option for the place you touched, in groups, with the group names along the top. */
function Every({ part, d, base, langs }: { part: string; d: Doc; base: Doc; langs: string[] }) {
  const { spot } = useFind(), sel = useStore(s => s.sel[0]), k = spot.a ? keyOf(layerNow(), sel) : undefined, gs = useMemo(() => grouped(part), [part]), hand = !k && acts(part, spot).length > 0 && (EMPTIES.includes(part) || part === 'rows');
  return <><Around part={part} />
    {k && <OneKey key={sel} k={k} />}
    {hand && <section id="g-here"><h2 className="mo"><Icon id="plus" s={17} />Do it here<span>{part === 'gap' || part === 'ends' ? 'Hold the same place to drag it instead' : 'Add or change by hand'}</span></h2><Acts part={part} spot={spot} /></section>}
    {part === 'voice' && <Words />}
    {gs.map(g => <section key={g.id} id={`g-${g.id}`}><h2 className="mo"><Pic id={g.icon} s={17} />{g.t === 'Auto' ? 'By itself' : g.t === 'Main' ? 'Most used' : g.t}<span>{g.about}</span></h2><Group rows={g.rows} part={part} id={g.id} d={d} base={base} langs={langs} /></section>)}</>;
}
/** A part's looks together, so they can be tuned in one go with the keyboard in view. */
function Look({ part, d, base, langs }: { part: string; d: Doc; base: Doc; langs: string[] }) {
  const rows = looksOf(part), can = rows.filter(r => r.u !== 'o' && !unmet(d, r) && !otherLang(langs, r)), box = useRef<HTMLUListElement>(null), first = can.slice(0, useRoom(box, part, 6)), rest = rows.filter(r => !first.includes(r)), on = useFind(f => !!f.peek[`look${part}`]);
  return <><ul ref={box}>{first.map(r => <Item key={r.k} r={r} part={part} />)}</ul>
    {rest.length > 0 && !on && <div className="ways"><button onClick={() => fi().set({ peek: { ...fi().peek, [`look${part}`]: true } })}><Pic id="_more" s={24} /><span>More looks</span><small>{rest.length}</small></button></div>}
    {on && <Group rows={rest} part={part} id="look" d={d} base={base} langs={langs} />}</>;
}

export function SettingsPanel() {
  const s = useStore(), d = s.doc!, base = s.base!, f = useFind(), { part, mo, view, q, chg } = f, list = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), [word, setWord] = useState(q ?? ''), [near, setNear] = useState('');
  const mods = useMemo(() => changed(d, base), [d, base]), langs = useMemo(() => languages(d), [d]), whole = q === null && !chg && view === 'main', gs = useMemo(() => grouped(part), [part]);
  // A swipe opens the page at what swiping does. Everything else opens it at the top.
  useLayoutEffect(() => { const l = list.current!, g = whole && mo ? groupFor(part, mo) : undefined, e = g && l.querySelector<HTMLElement>(`#g-${g.id}`); l.scrollTop = e ? e.offsetTop : 0; setNear(g?.id ?? gs[0]?.id ?? ''); }, [part, mo, view, q, chg, f.jump]);
  useEffect(() => { setWord(q ?? ''); }, [q]);
  useEffect(() => { if (q === '') field.current?.focus({ preventScroll: true }); }, [q === null]);   // opening search opens the keyboard
  useEffect(() => { if (chg && !mods.length) fi().set({ chg: false }); }, [chg, mods.length]);
  const see = () => { if (!whole) return; const l = list.current!, end = l.scrollTop + l.clientHeight >= l.scrollHeight - 4 && l.scrollTop > 0; let at = gs[0]?.id ?? ''; for (const g of gs) { const e = l.querySelector<HTMLElement>(`#g-${g.id}`); if (e && (e.offsetTop <= l.scrollTop + 8 || end && e.offsetTop < l.scrollTop + l.clientHeight * 0.4)) at = g.id; } if (at !== near) setNear(at); };
  const jump = (id: string) => { bridge.buzz(); const l = list.current!, e = l.querySelector<HTMLElement>(`#g-${id}`); if (e) { l.scrollTop = e.offsetTop; setNear(id); } };
  return <div className="find-tab">
    {q !== null && <label className="find"><Icon id="search" /><input id="find" ref={field} type="search" enterKeyHint="search" placeholder="A word, such as space or buzz" value={word} onChange={e => { setWord(e.target.value); fi().set({ q: e.target.value, peek: {}, open: '', focus: '' }); }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} autoCapitalize="off" autoComplete="off" /><button className="sq" aria-label="Close search" onClick={() => fi().set({ q: null })}><Icon id="close" /></button></label>}
    {whole && gs.length > 1 && <div className="rail" role="group" aria-label="Go to a group">{gs.map(g => <button key={g.id} aria-pressed={near === g.id} onClick={() => jump(g.id)}><Pic id={g.icon} s={19} />{g.t}<small>{g.rows.length}</small></button>)}</div>}
    <div className="list" ref={list} onScroll={see}>
      {chg ? <ul>{mods.map(r => <Item key={r.k} r={r} />)}</ul> : q !== null ? <Found langs={langs} /> : view === 'look' ? <Look key={part} part={part} d={d} base={base} langs={langs} /> : <Every key={part} part={part} d={d} base={base} langs={langs} />}
    </div>
  </div>;
}
export const partTitle = (part: string, view: View, spot: Spot, sel: string[]) => ({ n: titleOf(part, spot, layerNow(), sel), sub: view === 'look' ? 'How it looks' : `${titleOf(part, spot, layerNow(), sel).startsWith('The ') ? `${P[part].n}, ` : ''}${ofPart(part).length} options` });
