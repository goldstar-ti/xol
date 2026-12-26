import { useRef, useState } from 'react';
import { ActionPick, Gesture } from './actions';
import { bridge } from './bridge';
import { Btn, Icon, Seg } from './bits';
import { layerNames, on, problems, view } from './core/doc';
import { duplicate, even, insertKey, nudge, order, pick, remove, rowOf, slide, at, addRow } from './core/ops';
import { useStore } from './core/store';
import type { Key } from './core/types';
import { skin } from './core/shapes';
import { TEMPLATES } from './data/key.fields';
import { dock, Face } from './dock';
import { few, fi, go, partOfKey } from './find';
import { Item } from './settings';
import { editLayer, layoutNow, put, show, themeNow, ui, useUi } from './state';

const text = (c: string): Partial<Key> => ({ label: c, output: null, width: 1, action: { type: 'text' } });
type T = { name: string; icon?: string; show?: string; key: Partial<Key> };
const by = (id: string) => TEMPLATES.find(t => t.id === id)!.key;
const TRAY: T[] = [
  { name: 'Letter', show: 'a', key: text('a') }, { name: 'Tab', icon: 'tab', key: by('tab') }, { name: 'Emoji', icon: 'emoji', key: { ...by('emoji') } },
  { name: 'Left', icon: 'left', key: by('left') }, { name: 'Right', icon: 'right', key: by('right') }, { name: 'Up', icon: 'up', key: by('up') }, { name: 'Down', icon: 'dn', key: by('down') },
  { name: 'Space', icon: 'space', key: { label: ' ', width: 3, action: { type: 'space' } } }, { name: 'Shift', icon: 'shift', key: { label: '⇧', width: 1.5, action: { type: 'shift' } } },
  { name: 'Delete', icon: 'delete', key: { label: '⌫', width: 1.5, action: { type: 'delete' } } }, { name: 'Enter', icon: 'enter', key: { label: '⏎', width: 1.5, action: { type: 'enter' } } },
  { name: 'Globe', icon: 'language_switch', key: { label: '🌐', width: 1, action: { type: 'language_switch' } } },
];

function Chip({ t }: { t: T }) {
  const go = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const add = (to: [number, number] | null) => editLayer(l => { const [r, i] = to ?? [Math.max(0, l.rows.length - 1), l.rows[l.rows.length - 1]?.length ?? 0]; return insertKey(l, r, i, { ...t.key, label: t.key.label ?? '' }); });
  return <button className="chip" onContextMenu={e => e.preventDefault()}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); go.current = { x: e.clientX, y: e.clientY, moved: false }; }}
    onPointerMove={e => { const c = go.current; if (!c) return; if (!c.moved && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 9) return; if (!c.moved) { c.moved = true; bridge.buzz(); } ui().set({ ghost: { x: e.clientX, y: e.clientY, label: t.name }, drop: dock.at(e.clientX, e.clientY) }); }}
    onPointerUp={() => { const c = go.current, d = ui().drop; go.current = null; ui().set({ ghost: null, drop: null }); if (c && !c.moved) add(null); else if (c && d) add(d); }}
    onPointerCancel={() => { go.current = null; ui().set({ ghost: null, drop: null }); }}>
    <i>{t.icon ? <Icon id={t.icon} s={26} /> : t.show}</i>{t.name}</button>;
}

export function Holds({ k }: { k: Key }) {
  const [sel, setSel] = useState(-1), [draft, setDraft] = useState(''), list = k.longPress, set = (n: string[]) => editLayer(l => pick(l, useStore.getState().sel).forEach(x => { x.longPress = n; }));
  const shift = (d: number) => { const n = [...list], [x] = n.splice(sel, 1); n.splice(sel + d, 0, x); set(n); setSel(sel + d); };
  const add = () => { const n = draft.trim().split(/\s+/).filter(Boolean); if (n.length) set([...new Set([...list, ...n])]); setDraft(''); };
  return <>
    <p className="hint">Hold this key for these. The first one also shows in its corner.</p>
    <div className="tiles">{list.map((c, i) => <button key={i + c} className="tile" aria-pressed={i === sel} onClick={() => setSel(i === sel ? -1 : i)}>{c}</button>)}{!list.length && <em>None yet</em>}</div>
    {list[sel] != null && <div className="row"><Btn icon="left" disabled={!sel} onClick={() => shift(-1)}>Earlier</Btn><Btn icon="right" disabled={sel === list.length - 1} onClick={() => shift(1)}>Later</Btn><Btn icon="trash" danger onClick={() => { set(list.filter((_, i) => i !== sel)); setSel(-1); }}>Remove</Btn></div>}
    <form className="row" onSubmit={e => { e.preventDefault(); add(); }}><input id="hold-add" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Add, with spaces between" autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} /><Btn icon="plus" main disabled={!draft.trim()}>Add</Btn></form>
  </>;
}
const DIRS = [['up', 'Up'], ['left', 'Left'], ['right', 'Right'], ['down', 'Down']] as const;
function Swipes({ k }: { k: Key }) {
  const set = (dir: string, v: string) => editLayer(l => pick(l, useStore.getState().sel).forEach(x => { const f = { ...x.flick }; if (v) f[dir] = v; else delete f[dir]; x.flick = f; }));
  return <><p className="hint">Swipe from this key to type these.</p>
    <div className="compass">{DIRS.map(([d, n]) => <label key={d} className={`c-${d}`}>{n}<input id={`flick-${d}`} value={typeof k.flick?.[d] === 'string' ? k.flick[d] : ''} onChange={e => set(d, e.target.value)} autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} /></label>)}<div className="c-mid"><Face k={k} size={34} hint={false} /></div></div></>;
}

export function KeysPanel() {
  const s = useStore(), u = useUi(), d = s.doc!, lo = layoutNow(d, s.layoutId), t = themeNow(d, s.themeId), v = view(d, lo, s.layer), [page, setPage] = useState<'key' | 'hold' | 'swipe' | 'does'>('key');
  const live = s.sel.filter(a => { const [r, i] = at(a); return (r < 0 ? v.layer.numberRow : v.layer.rows[r])?.[i]; }), ks = live.length ? pick(v.layer, live) : [], k = ks[0];
  const set = (p: Partial<Key>) => editLayer(l => pick(l, live).forEach(x => Object.assign(x, p)));
  const several = <Btn icon="many" on={u.multi} onClick={() => { u.set({ multi: !u.multi }); if (u.multi) s.set({ sel: [] }); }}>Several</Btn>;
  if (!u.multi && k) return <div className="panel">
    <div className="keyhead"><div className="bigkey" style={{ ...skin(k, t, false), position: 'relative' }}><Face k={k} size={38} /></div>
      <div><Seg label="Parts of this key" value={page} onPick={setPage} items={[['key', 'Key'], ['hold', 'Hold'], ['swipe', 'Swipe'], ['does', 'Does']]} />
        <div className="row"><Btn small icon="left" aria-label="Move left" onClick={() => editLayer(l => slide(l, live, -1))} /><Btn small icon="right" aria-label="Move right" onClick={() => editLayer(l => slide(l, live, 1))} /><Btn small icon="copy" onClick={() => editLayer(l => { duplicate(l, live); })}>Copy</Btn><Btn small icon="trash" danger onClick={() => { editLayer(l => { remove(l, live); return []; }); }}>Delete</Btn></div></div></div>
    {s.layer === 'letters' && live.length === 1 && <button className="line go" onClick={() => { const a = live[0]; show('settings'); fi().set({ scene: 'keys' }); go(partOfKey(k, at(a)[0]), '', false, { a }); }}><Icon id="settings" /><span>Every option for this key</span><Icon id="right" s={20} /></button>}
    {page === 'key' && <>
      <label className="field">Shows{['text', 'none'].includes(k.action.type) ? ' and types' : ''}<input id="key-label" value={k.label ?? ''} onChange={e => set({ label: e.target.value })} autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} /></label>
      {k.action.type === 'text' && <label className="field">Types something else<input id="key-output" value={k.output ?? ''} placeholder="Same as it shows" onChange={e => set({ output: e.target.value || null })} autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} /></label>}
      <div className="field">Width<div className="row"><Btn small icon="minus" aria-label="Narrower" onClick={() => editLayer(l => nudge(l, live, -0.25))} /><output className="big">{k.width}</output><Btn small icon="plus" aria-label="Wider" onClick={() => editLayer(l => nudge(l, live, 0.25))} /><span className="hint">or pull the lime handle</span></div></div></>}
    {page === 'hold' && <><Holds key={live[0]} k={k} /><Gesture id="gesture:hold" /></>}
    {page === 'swipe' && <><Swipes k={k} /><Gesture id="gesture:swipe" /></>}
    {page === 'does' && <ActionPick k={k} />}
  </div>;
  if (u.multi) return <div className="panel">
    <div className="row spread"><h2>{live.length ? `${live.length} key${live.length > 1 ? 's' : ''} picked` : 'Tap keys, or drag across them'}</h2>{several}</div>
    <div className="row"><Btn onClick={() => s.set({ sel: [...new Set([...live, ...live.flatMap(a => rowOf(v.layer, a))])] })} disabled={!live.length}>Whole row</Btn><Btn onClick={() => s.set({ sel: order(v.layer) })}>All keys</Btn><Btn onClick={() => s.set({ sel: [] })} disabled={!live.length}>None</Btn></div>
    <div className="field">Width<div className="row"><Btn icon="minus" disabled={!live.length} onClick={() => editLayer(l => nudge(l, live, -0.25))}>Narrower</Btn><Btn icon="plus" disabled={!live.length} onClick={() => editLayer(l => nudge(l, live, 0.25))}>Wider</Btn><Btn disabled={live.length < 2} onClick={() => editLayer(l => even(l, live))}>Make equal</Btn></div></div>
    <div className="row"><Btn icon="left" disabled={!live.length} onClick={() => editLayer(l => slide(l, live, -1))}>Left</Btn><Btn icon="right" disabled={!live.length} onClick={() => editLayer(l => slide(l, live, 1))}>Right</Btn><Btn icon="trash" danger disabled={!live.length} onClick={() => editLayer(l => { remove(l, live); return []; })}>Delete</Btn></div>
    <p className="hint">Hold a picked key and drag to move them all.</p>
  </div>;
  const about = ['nums', 'rows', 'letters'].flatMap(p => few(d, p, '', 4)).filter(r => r.k !== 'number_row' && r.u !== 'o');
  const bad = problems(lo), numRow = on(d, 'number_row', true);
  return <div className="panel">
    <div className="row spread"><Seg label="Layer" value={s.layer} onPick={layer => s.set({ layer, sel: [] })} items={layerNames(lo)} />{several}</div>
    {!!d.extra.starter && !s.past.length && <p className="note"><Icon id="get" />This is the standard layout. Tap Get to bring in your own.</p>}
    <h2>Tap a key to change it</h2>
    <p className="hint">Hold a key and drag to move it. Drag one of these down to add it.</p>
    <div className="chips tray">{TRAY.map(x => <Chip key={x.name} t={x} />)}</div>
    <div className="row"><Btn icon="play" main onClick={() => u.set({ sheet: 'actions' })}>See what keys can do</Btn><Btn icon="plus" onClick={() => editLayer(l => addRow(l))} disabled={v.layer.rows.length >= 8}>New row</Btn><Btn on={numRow} onClick={() => put('number_row', 'boolean', !numRow)}>Number row {numRow ? 'on' : 'off'}</Btn></div>
    {bad.length > 0 && <p className="warn"><Icon id="warn" />{bad.join('. ')}. {bad.some(b => !b.includes('shift')) ? 'WM Keyboard will add it back or refuse the layout.' : 'You can still use it.'}</p>}
    <h2 className="sub">Settings for keys and rows</h2><ul className="answers find-list">{about.map(r => <Item key={r.k} r={r} />)}</ul>
  </div>;
}
