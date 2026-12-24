// The Settings tab: the list for the part of the keyboard you touched, or for the word you typed. The keyboard itself is in dock.tsx and touch.tsx.
import { useEffect, useMemo, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react';
import { bridge } from './bridge';
import { Btn, Icon } from './bits';
import { ROW, ROWS, type Row } from './core/doc';
import { useStore } from './core/store';
import type { Doc } from './core/types';
import { ALLOF, changed, fi, GLYPH, go, hits, isMod, KI, languages, MO, NEAR, ofPart, otherLang, P, parents, resetRow, setRow, themed, unmet, useFind, valOf } from './find';
import { save, toast, ui, type Tab } from './state';

export const Pic = ({ id, s = 23 }: { id: string; s?: number }) => <svg className="pic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GLYPH[id] ?? '' }} />;
const open = (r: Row) => { const why = bridge.link(r.z ?? 'home'); if (why) toast(why === 'web' ? `In the app this opens ${r.w ?? r.n} in WM Keyboard.` : why); };
const to = (part: string) => { const t = go(part); if (t) toast(t); };
const say = (r: Row, v: unknown) => (r.u === 'b' ? (v ? 'On' : 'Off') : r.u === 'c' ? r.o!.find(o => o[0] === v)?.[1] ?? 'Set in WM Keyboard' : typeof v !== 'number' || v < r.r![0] ? 'Auto' : `${+v.toFixed(2)}${r.r![3] === 'x' ? '×' : r.r![3] && ` ${r.r![3]}`}`);

// A slider thin enough for one line. It moves only once the finger has gone sideways, so scrolling past it changes nothing.
function Slide({ name, value, range, onChange }: { name: string; value: number | undefined; range: Row['r']; onChange(v: number): void }) {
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
function Item({ r, part = '', tone = '' }: { r: Row; part?: string; tone?: string }) {
  const s = useStore(), d = s.doc!, isOpen = useFind(f => f.open === r.k), v = valOf(d, r), mod = isMod(d, s.base!, r), away = r.h !== part, step = r.r?.[2] ?? 1;
  const nudge = (n: number) => { bridge.buzz(); setRow(r, +Math.min(r.r![1], Math.max(r.r![0], (typeof v === 'number' ? v : r.r![0]) + n * step)).toFixed(3)); };
  return <li className={`s ${tone}`} data-k={r.k}>
    <div className="top">
      <button className="nm" aria-expanded={isOpen} onClick={() => fi().set({ open: isOpen ? '' : r.k })}>{mod && <i className="dot" />}<span>{r.n}{away && <small className="from"><Pic id={r.h} s={16} />{P[r.h].n}</small>}</span></button>
      {mod && <button className="sq put" aria-label={`Put back: ${r.n}`} onClick={() => { bridge.buzz(); resetRow(r); }}><Pic id="_reset" /></button>}
      {r.u === 'b' && <div className="onoff" role="group" aria-label={r.n}><button aria-pressed={v === true} onClick={() => { bridge.buzz(); setRow(r, true); }}>On</button><button aria-pressed={v === false} onClick={() => { bridge.buzz(); setRow(r, false); }}>Off</button></div>}
      {r.u === 'n' && <div className="slim"><Slide name={r.n} value={typeof v === 'number' ? v : undefined} range={r.r} onChange={x => setRow(r, x)} /><output>{say(r, v)}</output></div>}
      {r.u === 'o' && <button className="op" onClick={() => open(r)}><Pic id="_open" s={18} />Open</button>}
    </div>
    {r.u === 'c' && <div className="opts" role="group" aria-label={r.n}>{r.o!.map(([id, n]) => <button key={id} aria-pressed={v === id} onClick={() => { bridge.buzz(); setRow(r, id); }}>{n}</button>)}</div>}
    {isOpen && <div className="more">
      {r.u === 'n' && <div className="row"><button className="sq" aria-label={`Less: ${r.n}`} onClick={() => nudge(-1)}><Icon id="minus" /></button><button className="sq" aria-label={`More: ${r.n}`} onClick={() => nudge(1)}><Icon id="plus" /></button><span>One step at a time</span></div>}
      {themed(d, r) && <p><b>The theme in use sets this itself, so this won’t show.</b> Change it on the Size or Theme tab.</p>}
      {r.x && <p><b>WM Keyboard asks you something before it changes this, so change it there.</b></p>}
      {r.d && <p>{r.d}</p>}{r.i && <p>{r.i}</p>}
      <p className="w">{r.v !== undefined && r.u !== 'o' && `WM Keyboard’s own choice is ${say(r, r.v)}. `}{r.w && `WM Keyboard calls this “${r.w}”. `}{r.p && `It’s there under ${r.p}.`}</p>
      <div className="row"><Btn small icon="open" onClick={() => open(r)}>In WM Keyboard</Btn>{[r.h, ...(r.a ?? [])].filter(p => p !== part).map(p => <button key={p} className="tag" onClick={() => to(p)}><Pic id={p} s={18} />{P[p].n}</button>)}</div>
    </div>}
  </li>;
}

function Fold({ id, icon, children, items, part, tone }: { id: string; icon: string; children: ReactNode; items: Row[]; part: string; tone: string }) {
  const on = useFind(f => !!f.peek[id]);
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

export function SettingsPanel() {
  const s = useStore(), d = s.doc!, base = s.base!, f = useFind(), { part, mo, kind, q, chg, fs } = f, list = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), [word, setWord] = useState(q ?? '');
  const mods = useMemo(() => changed(d, base), [d, base]), langs = useMemo(() => languages(d), [d]), all = ofPart(part), near = NEAR.find(x => x.includes(part)), plain = q === null && !chg;
  useEffect(() => { if (list.current) list.current.scrollTop = 0; }, [part, mo, kind, q, chg, f.jump]);
  useEffect(() => { setWord(q ?? ''); }, [q]);
  useEffect(() => { if (q === '') field.current?.focus({ preventScroll: true }); }, [q === null]);   // opening search opens the keyboard
  useEffect(() => { if (chg && !mods.length) fi().set({ chg: false }); }, [chg, mods.length]);
  const rows = all.filter(r => (!mo || r.m === mo) && (!kind || r.c === kind)), n = (m: string) => all.filter(r => (!m || r.m === m) && (!kind || r.c === kind)).length, moments = MO.filter(([m]) => all.some(r => r.m === m)), kinds = KI.filter(([c]) => all.some(r => r.c === c)), there = HERE[part];
  return <div className="find-tab" style={{ '--fs': `${fs}px` } as React.CSSProperties}>
    {f.sizing && <div className="strip-row sizing"><b>Text size</b><Slide name="Text size" value={fs} range={[13, 24, 1, '']} onChange={x => { fi().set({ fs: x }); save(); }} /><output>{fs}</output><button className="sq" aria-label="Done" onClick={() => fi().set({ sizing: false })}><Icon id="check" /></button></div>}
    {q !== null && <label className="find"><Icon id="search" /><input id="find" ref={field} type="search" enterKeyHint="search" placeholder="A word, such as space or buzz" value={word} onChange={e => { setWord(e.target.value); fi().set({ q: e.target.value, peek: {} }); }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} autoCapitalize="off" autoComplete="off" /><button className="sq" aria-label="Close search" onClick={() => fi().set({ q: null })}><Icon id="close" /></button></label>}
    {plain && <div className="rail" role="group" aria-label="When it acts"><button aria-pressed={!mo} onClick={() => f.set({ mo: '' })}><Pic id={part} />All<small>{n('')}</small></button>{moments.map(([m, t, icon]) => <button key={m} aria-pressed={mo === m} onClick={() => f.set({ mo: mo === m ? '' : m, open: '' })}><Pic id={icon} />{t}<small>{n(m)}</small></button>)}</div>}
    {(plain && (near || kinds.length > 1 || there) || mods.length > 0) && <div className="strip-row">
      {mods.length > 0 && <button className="tag lime" aria-pressed={chg} onClick={() => f.set({ chg: !chg, q: null })}><Pic id="_reset" s={18} />Changed <small>{mods.length}</small></button>}
      {plain && near?.filter(p => p !== part).map(p => <button key={p} className="tag" onClick={() => to(p)}><Pic id={p} s={18} />{P[p].n}</button>)}
      {plain && kinds.length > 1 && kinds.filter(([c]) => c === kind || all.some(r => r.c === c && (!mo || r.m === mo))).map(([c, t, icon]) => <button key={c} className="tag" aria-pressed={kind === c} onClick={() => f.set({ kind: kind === c ? '' : c })}><Pic id={icon} s={18} />{t} <small>{all.filter(r => r.c === c && (!mo || r.m === mo)).length}</small></button>)}
      {plain && there && <button className="tag" onClick={() => ui().set({ tab: there[0] })}><Icon id={there[0]} s={18} />{there[1]}</button>}
    </div>}
    <div className="list" ref={list}>
      {!d.extra.settingsKnown && <div className="unread"><span>WM Keyboard’s own choices, not yours yet</span><Btn small icon="get" onClick={() => ui().set({ sheet: 'get' })}>Get yours</Btn></div>}
      {chg ? <ul>{mods.map(r => <Item key={r.k} r={r} />)}</ul> : q !== null ? <Found langs={langs} />
        : (mo ? MO.filter(x => x[0] === mo) : moments).map(([m, t, icon, about]) => { const g = rows.filter(r => r.m === m); return g.length > 0 && <section key={m}><h2 className="mo"><Pic id={icon} s={20} />{t}<span>{about}</span></h2><Group rows={g} part={part} d={d} base={base} langs={langs} whole={!!mo && !!kind} /></section>; })}
    </div>
  </div>;
}
export const partTitle = (part: string) => { const n = ofPart(part), pages = new Set(n.map(r => r.p)).size; return { n: P[part].n, sub: `${n.length} settings, ${pages} page${pages === 1 ? '' : 's'}` }; };
