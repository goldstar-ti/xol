// What a key can do: a demo and a plain line for every action, on the key's Does page and in one list to browse.
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { bridge } from './bridge';
import { Btn, Icon, has } from './bits';
import { view } from './core/doc';
import { at, pick } from './core/ops';
import { useStore } from './core/store';
import type { Key } from './core/types';
import { ACTIONS, GESTURES, actOf, type Act } from './data/demos';
import { Demo } from './demo';
import { Sheet } from './sheets';
import { editLayer, layoutNow, ui, useUi } from './state';

const faceOf = (a: Act, s = 26): ReactNode => (a.icon && has(a.icon) ? <Icon id={a.icon} s={s} /> : a.face);
const Show = ({ a }: { a: Act }) => <Demo id={a.id} frames={a.f} face={faceOf(a)} name={a.name} say={a.say} />;
export const Gesture = ({ id }: { id: string }) => <Show a={GESTURES.find(g => g.id === id)!} />;

// Faces the keyboard draws from a label, as its shipped layouts write them. A tool or an edit key left without a label gets the keyboard's own icon.
const LABEL: Record<string, string> = { shift: '⇧', delete: '⌫', enter: '⏎', newline: '⏎', language_switch: '🌐', space: ' ', tab: 'Tab', left: '←', right: '→', up: '↑', down: '↓' };
export function setAction(a: Act) {
  const live = useStore.getState().sel;
  editLayer(l => pick(l, live).forEach(k => { const typed = k.action.type === 'text'; k.action = a.action as Key['action']; if (a.id !== 'text') k.label = LABEL[a.id] ?? ''; else if (!typed) k.label = 'a'; }));
  bridge.buzz();
}
export function ActionPick({ k }: { k: Key }) {
  const a = actOf(k.action);
  return <>
    {a ? <><Show a={a} /><div><h2>{a.name}</h2><p>{a.say}</p>{a.needs && <p className="hint">Needs: {a.needs}</p>}</div></> : <p className="note"><Icon id="keys" />This key has a special action from your layout. It stays as it is.</p>}
    <Btn icon="play" main onClick={() => ui().set({ sheet: 'actions' })}>Choose from all {ACTIONS.length} actions</Btn></>;
}

export function ActionsSheet() {
  const s = useStore(), u = useUi(), lo = layoutNow(s.doc!, s.layoutId), one = u.tab === 'keys' && !u.multi && s.sel.length === 1 ? s.sel[0] : '';
  const k = useMemo(() => { if (!one) return undefined; const [r, i] = at(one), l = view(s.doc!, lo, s.layer).layer; return (r < 0 ? l.numberRow : l.rows[r])?.[i]; }, [one, s.doc, lo, s.layer]), now = actOf(k?.action);
  const all = useMemo(() => [...ACTIONS, ...GESTURES], []), groups = useMemo(() => [...new Set(all.map(a => a.g))], [all]);
  const [id, setId] = useState(now?.id ?? 'shift'), [q, setQ] = useState(''), [only, setOnly] = useState(''), list = useRef<HTMLDivElement>(null), a = all.find(x => x.id === id)!;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), shown = all.filter(x => (!only || x.g === only) && words.every(w => `${x.name} ${x.say} ${x.g}`.toLowerCase().includes(w)));
  const top = () => { if (list.current) list.current.scrollTop = 0; }, gesture = a.id.startsWith('gesture');
  return <Sheet title={k ? 'What should this key do?' : 'What keys can do'} tall>
    <Show a={a} />
    <div className="act-now"><div><h2>{a.name}</h2><p>{a.say}</p>{a.needs && <p className="hint">Needs: {a.needs}</p>}</div>
      {k && !gesture && (a.ask ? <p className="note">Set this one in WM Keyboard’s own layout editor, which asks which one you mean.</p> : now?.id === a.id ? <p className="note"><Icon id="check" />This key does this now</p> : <Btn main icon="check" onClick={() => { setAction(a); ui().set({ sheet: '' }); }}>Use on this key</Btn>)}</div>
    <div className="act-find"><label className="find"><Icon id="search" /><input id="find-act" type="search" placeholder={`Search ${ACTIONS.length}`} aria-label="Search actions" value={q} onChange={e => { setQ(e.target.value); top(); }} autoCapitalize="off" autoComplete="off" /></label>
      <select aria-label="Which actions to show" value={only} onChange={e => { setOnly(e.target.value); top(); }}><option value="">All kinds</option>{groups.map(g => <option key={g}>{g}</option>)}</select></div>
    <div className="acts" ref={list}>{shown.map((x, i) => <div key={x.id}>{(!i || shown[i - 1].g !== x.g) && <h3>{x.g}</h3>}
      <button className="act" aria-pressed={x.id === id} onClick={() => { bridge.buzz(); setId(x.id); }}><i>{faceOf(x, 28)}</i><span><b>{x.name}</b>{x.say}</span></button></div>)}{!shown.length && <p className="hint">Nothing matches that.</p>}</div>
  </Sheet>;
}
