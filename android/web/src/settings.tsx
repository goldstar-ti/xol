// The Settings tab: the list for the part of the keyboard you touched, or for the word you typed. The keyboard itself is in dock.tsx and touch.tsx.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react';
import { bridge } from './bridge';
import guide from './data/help.json';
import { Btn, Icon } from './bits';
import { ROW, ROWS, type Row } from './core/doc';
import { useStore } from './core/store';
import type { Doc } from './core/types';
import { ALLOF, changed, few, fi, GLYPH, go, hits, isMod, languages, looksOf, MO, NEAR, ofPart, otherLang, P, parents, resetRow, setRow, themed, togglePin, unmet, useFind, valOf, type View } from './find';
import { drawn } from './live';
import { rowScale, show, toast, type Tab, ui, useUi } from './state';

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

const HERE: Record<string, [Tab, string]> = { looks: ['theme', 'Theme tab'], size: ['size', 'Size tab'], letters: ['keys', 'Keys tab'] };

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
// One moment of one part: the part's own settings first, then what they switch on. Finer ones, ones that can't act yet and ones for other languages fold away.
function Group({ rows, part, d, base, langs, whole }: { rows: Row[]; part: string; d: Doc; base: Doc; langs: string[]; whole: boolean }) {
  const lang = rows.filter(r => otherLang(langs, r) && !isMod(d, base, r)), main = rows.filter(r => !lang.includes(r)), live = main.filter(r => !unmet(d, r)), wait: Record<string, Row[]> = {}, key = part + rows[0]?.m;
  for (const r of main) { const u = unmet(d, r); if (u) (wait[u.join()] ??= []).push(r); }
  live.sort((a, b) => +(b.h === part) - +(a.h === part) || +parents.has(b.k) - +parents.has(a.k) || (a.l ?? 0) - (b.l ?? 0));
  let fine = whole ? [] : live.filter(r => r.l === 2 && !isMod(d, base, r) && !parents.has(r.k)); if (fine.length < 4 || live.length - fine.length < 2) fine = [];
  return <ul>{live.filter(r => !fine.includes(r)).map(r => <Item key={r.k} r={r} part={part} />)}
    {fine.length > 0 && <Fold id={`${key}fine`} icon="_more" items={fine} part={part} tone="in">{fine.length} finer settings</Fold>}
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

// Four settings is the calm way to open a part. Once you have made the app smaller you want to see more, so it opens on as many as fit.
function useRoom(box: React.RefObject<HTMLUListElement | null>, at: string, least = 4): number {
  const fit = useUi(u => u.fit), tight = rowScale(fit) < 0.85, [n, setN] = useState(least), [high, setHigh] = useState(0);
  useEffect(() => { const list = box.current!.closest('.list')!, o = new ResizeObserver(() => setHigh(list.clientHeight)); o.observe(list); return () => o.disconnect(); }, []);
  useLayoutEffect(() => setN(least), [fit, at, tight, high]);
  // One more at a time while there is still room for one.
  useLayoutEffect(() => { const ul = box.current!, list = ul.closest('.list')!, all = ul.children.length; if (!tight || all < n || n > 40) return; const used = [...list.children].reduce((h, e) => h + e.getBoundingClientRect().height, 0); if (used + ul.offsetHeight / all < list.clientHeight) setN(n + 1); }, [n, fit, at, tight, high]);
  return n;
}
const MOVES: Record<string, string> = { h: 'a hold', w: 'a swipe' };
/** What a part opens on: four settings, then the ways further in. */
function Few({ part, mo }: { part: string; mo: string }) {
  const d = useStore(s => s.doc!), box = useRef<HTMLUListElement>(null), rows = few(d, part, mo, useRoom(box, part + mo)), all = ofPart(part), here = mo ? all.filter(r => r.m === mo) : all, looks = mo ? [] : looksOf(part).filter(r => r.u !== 'o'), look = looks.length > 2, near = NEAR.find(x => x.includes(part))?.filter(p => p !== part), there = HERE[part], set = (view: View, m = '') => { bridge.buzz(); fi().set({ view, mo: m, open: '', focus: '' }); };
  return <><ul ref={box}>{rows.map(r => <Item key={r.k} r={r} part={part} />)}</ul>
    <div className="ways">
      {look && <button onClick={() => set('look')}><Pic id="_looks" s={24} /><span>Tune how it looks</span><small>{looks.length}</small></button>}
      {here.length > rows.length && (mo ? <button onClick={() => set('all', mo)}><Pic id="_more" s={24} /><span>More for {MOVES[mo] ?? 'this'}</span><small>{here.length - rows.length}</small></button> : <button onClick={() => set('all')}><Pic id="_more" s={24} /><span>Everything here</span><small>{all.length}</small></button>)}
      {mo && <button onClick={() => fi().set({ mo: '' })}><Pic id={part} s={24} /><span>{P[part].n}</span></button>}
    </div>
    {!mo && (near || there) && <div className="near"><span>Nearby</span>{near?.map(p => <button key={p} className="tag" onClick={() => to(p)}><Pic id={p} s={18} />{P[p].n}</button>)}{there && <button className="tag" onClick={() => show(there[0])}><Icon id={there[0]} s={18} />{there[1]}</button>}</div>}</>;
}
/** A part's looks together, so they can be tuned in one go with the keyboard in view. */
function Look({ part, d, base, langs }: { part: string; d: Doc; base: Doc; langs: string[] }) {
  const rows = looksOf(part), can = rows.filter(r => r.u !== 'o' && !unmet(d, r) && !otherLang(langs, r)), box = useRef<HTMLUListElement>(null), first = can.slice(0, useRoom(box, part, 6)), rest = rows.filter(r => !first.includes(r)), on = useFind(f => !!f.peek[`look${part}`]);
  return <><ul ref={box}>{first.map(r => <Item key={r.k} r={r} part={part} />)}</ul>
    {rest.length > 0 && !on && <div className="ways"><button onClick={() => fi().set({ peek: { ...fi().peek, [`look${part}`]: true } })}><Pic id="_more" s={24} /><span>More looks</span><small>{rest.length}</small></button></div>}
    {on && <Group rows={rest} part={part} d={d} base={base} langs={langs} whole />}</>;
}

export function SettingsPanel() {
  const s = useStore(), d = s.doc!, base = s.base!, f = useFind(), { part, mo, view, q, chg } = f, list = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), [word, setWord] = useState(q ?? '');
  const mods = useMemo(() => changed(d, base), [d, base]), langs = useMemo(() => languages(d), [d]), all = ofPart(part), whole = q === null && !chg && view === 'all';
  useEffect(() => { if (list.current) list.current.scrollTop = 0; }, [part, mo, view, q, chg, f.jump]);
  useEffect(() => { setWord(q ?? ''); }, [q]);
  useEffect(() => { if (q === '') field.current?.focus({ preventScroll: true }); }, [q === null]);   // opening search opens the keyboard
  useEffect(() => { if (chg && !mods.length) fi().set({ chg: false }); }, [chg, mods.length]);
  const moments = MO.filter(([m]) => all.some(r => r.m === m));
  return <div className="find-tab">
    {q !== null && <label className="find"><Icon id="search" /><input id="find" ref={field} type="search" enterKeyHint="search" placeholder="A word, such as space or buzz" value={word} onChange={e => { setWord(e.target.value); fi().set({ q: e.target.value, peek: {}, open: '', focus: '' }); }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} autoCapitalize="off" autoComplete="off" /><button className="sq" aria-label="Close search" onClick={() => fi().set({ q: null })}><Icon id="close" /></button></label>}
    {whole && <div className="rail" role="group" aria-label="When it acts"><button aria-pressed={!mo} onClick={() => f.set({ mo: '' })}><Pic id={part} />All<small>{all.length}</small></button>{moments.map(([m, t, icon]) => <button key={m} aria-pressed={mo === m} onClick={() => f.set({ mo: mo === m ? '' : m, open: '', focus: '' })}><Pic id={icon} />{t}<small>{all.filter(r => r.m === m).length}</small></button>)}</div>}
    <div className="list" ref={list}>
      {chg ? <ul>{mods.map(r => <Item key={r.k} r={r} />)}</ul> : q !== null ? <Found langs={langs} /> : view === 'main' ? <Few part={part} mo={mo} /> : view === 'look' ? <Look key={part} part={part} d={d} base={base} langs={langs} />
        : (mo ? MO.filter(x => x[0] === mo) : moments).map(([m, t, icon, about]) => { const g = all.filter(r => r.m === m); return g.length > 0 && <section key={m}><h2 className="mo"><Pic id={icon} s={20} />{t}<span>{about}</span></h2><Group rows={g} part={part} d={d} base={base} langs={langs} whole={false} /></section>; })}
    </div>
  </div>;
}
export const partTitle = (part: string, view: View, mo: string) => { const m = MO.find(x => x[0] === mo)?.[1]; return { n: P[part].n, sub: view === 'look' ? 'How it looks' : view === 'all' ? `Everything${m ? `, ${m.toLowerCase()}` : ''}` : m ?? 'What it does' }; };
