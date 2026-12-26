// Keyboards: each one is a whole set of settings, keys and looks with a name. New keeps the one you have and starts a plain one.
import { useState } from 'react';
import { apart, HOME_TOOL, settle, TOOLS, toolsOff } from './addons';
import { bridge } from './bridge';
import { Btn, Icon } from './bits';
import { activeLayout, activeTheme, allThemes, clone, ROW } from './core/doc';
import { useStore } from './core/store';
import type { Doc, Pref } from './core/types';
import { Mini } from './make';
import { save, st, toast, ui, useUi, type Board } from './state';

/** Not part of a look or a way of typing: your own words, the language you translate into, and the services you set up. */
const YOURS = /^(voice_bias_words|translate_target_lang)$|server|endpoint|_url$|_host$|account|provider/;
/** Never swapped, only carried along: the app lock, first-time screens already seen, backups, paired devices, what was used lately, and WM Keyboard's own counters. */
const HELD = /^(app_lock|onboarding|auto_backup|ha|kde)_|_(version|done|recents)$|^(recent_layout_ids|globe_recent_order|translate_recent_langs|gif_recent|clipboard_pinned_last|toolbox_hint_dismissed|spd_last_result)$/;
const only = (s: Record<string, Pref>, held: boolean) => Object.fromEntries(Object.entries(s).filter(([k]) => HELD.test(k) === held));
/** A plain keyboard's settings. Inside the keyboard a setting that is taken away goes back to its own default; a file sent to it has to say the default. */
export function fresh(s: Record<string, Pref>): Record<string, Pref> {
  const out: Record<string, Pref> = {};
  for (const [k, p] of Object.entries(s)) { if (YOURS.test(k)) out[k] = p; else if (!bridge.whole) { const v = ROW.get(k)?.k === k ? ROW.get(k)!.v : undefined; out[k] = v === undefined ? p : { type: p.type, value: v }; } }
  return { ...out, ...settle(TOOLS.map(t => t[0]).filter(t => t !== HOME_TOOL)) };
}
/** Which add-ons are on, of those that are not a setting: a theme or a font in use is saved with the settings. */
const on = () => Object.entries(ui().add).filter(([id, h]) => h.on && apart(id)).map(([id]) => id);
const shot = (): Pick<Board, 'settings' | 'layouts' | 'themes' | 'on' | 'at'> => { const d = st().doc!; return clone({ settings: d.settings, layouts: d.layouts, themes: d.themes, on: on(), at: Date.now() }); };
export const HERE = (): Board => ({ id: 'first', name: 'My keyboard', ...shot() });
/** The list with the keyboard in use brought up to date. */
const current = (): Board[] => { const { boards, board } = ui(), all = boards.length ? boards : [HERE()]; return all.map(b => (b.id === (board || 'first') ? { ...b, ...shot() } : b)); };

/** Writes the list down and reads it back. Only then is anything on the keyboard changed. */
async function written(list: Board[]): Promise<boolean> {
  const was = ui().boards; ui().set({ boards: list }); save(); const want = JSON.stringify(list);
  for (let i = 0; i < 20; i++) { try { if (JSON.stringify(JSON.parse(bridge.get() || '{}').boards) === want) return true; } catch { /* half written: look again */ } await new Promise(r => setTimeout(r, 150)); }
  ui().set({ boards: was }); save(); return false;
}
/** Puts a set on the keyboard. Layouts and themes made since stay in the lists, ready to pick. */
function wear(b: Pick<Board, 'settings' | 'layouts' | 'themes' | 'on'>) {
  const by = <T extends { id: string }>(mine: T[], now: T[]) => [...clone(mine), ...now.filter(x => !mine.some(y => y.id === x.id))];
  st().edit((d: Doc) => { d.settings = clone({ ...only(b.settings, false), ...only(d.settings, true) }); d.layouts = by(b.layouts, d.layouts); d.themes = by(b.themes, d.themes); });
  const was = new Set(on()), next = new Set(b.on.filter(apart)), all = [...was].filter(i => !next.has(i)), add = [...next].filter(i => !was.has(i));
  if (all.length) bridge.fetchSet(all, false); if (add.length) bridge.fetchSet(add, true);
  const d = st().doc!; st().set({ layoutId: activeLayout(d), themeId: activeTheme(d), sel: [], past: [], future: [] });
}
const FAIL = 'The save could not be read back, so your keyboard was left as it is.';
export async function makeNew(oldName: string, name: string) {
  const list = current().map(b => (b.id === (ui().board || 'first') ? { ...b, name: oldName.trim() || b.name } : b)); if (!await written(list)) return toast(FAIL);
  const id = `k${Date.now()}`, d = st().doc!; wear({ settings: fresh(d.settings), layouts: [], themes: [], on: [] });
  ui().set({ boards: [{ id, name: name.trim() || 'New keyboard', ...shot() }, ...list], board: id }); save(); toast(`${oldName.trim() || 'Your keyboard'} is saved. This one starts plain.`);
}
export async function swap(id: string) {
  const list = current(), to = list.find(b => b.id === id); if (!to || id === (ui().board || 'first')) return;
  if (!await written(list)) return toast(FAIL);
  wear(to); ui().set({ board: id }); save(); toast(`${to.name} is on.`);
}

const day = (t: number) => new Date(t).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export function BoardsPanel() {
  const { boards, board } = useUi(), d = useStore(s => s.doc!), list = boards.length ? boards : [HERE()], now = board || 'first', [making, setMaking] = useState(false), [a, setA] = useState(''), [b, setB] = useState(''), [edit, setEdit] = useState(''), [gone, setGone] = useState(''), [busy, setBusy] = useState(false);
  const start = () => { setA(list.find(x => x.id === now)!.name); setB(''); setMaking(true); }, go = async (f: () => Promise<unknown>) => { bridge.buzz(); setBusy(true); await f(); setBusy(false); setMaking(false); };
  const rename = (id: string, name: string) => { ui().set({ boards: list.map(x => (x.id === id ? { ...x, name } : x)) }); save(); };
  return <div className="panel bd">
    {!making ? <button className="line go bd-new" onClick={() => { bridge.buzz(); start(); }}><Icon id="plus" /><span><b>New keyboard</b><small>Saves this one, then starts a plain one</small></span><Icon id="right" s={20} /></button>
      : <div className="bd-make"><label className="field">Save this one as<input value={a} onChange={e => setA(e.target.value)} maxLength={40} /></label><label className="field">Call the new one<input value={b} placeholder="New keyboard" onChange={e => setB(e.target.value)} maxLength={40} /></label>
        <ul><li><Icon id="check" s={18} />Add-ons, layouts and themes stay downloaded, switched off</li><li><Icon id="check" s={18} />Every tool is off except Settings</li><li><Icon id="check" s={18} />Words learnt from your typing, your dictionary, clipboard, notes and keys stay</li></ul>
        <div className="mk-row"><Btn onClick={() => setMaking(false)}>Not yet</Btn><Btn main icon="check" disabled={busy} onClick={() => void go(() => makeNew(a, b))}>Save and start fresh</Btn></div></div>}
    <h3>Your keyboards</h3>
    {list.map(x => { const mine = x.id === now, s = mine ? d : { ...d, settings: x.settings, themes: x.themes, layouts: x.layouts } as Doc, t = allThemes(s).find(y => y.id === activeTheme(s))!, off = toolsOff(s).size;
      return <div key={x.id} className={`bd-one${mine ? ' on' : ''}`}><Mini t={t} /><div>{edit === x.id ? <input autoFocus aria-label="Name" value={x.name} onChange={e => rename(x.id, e.target.value)} onBlur={() => setEdit('')} onKeyDown={e => e.key === 'Enter' && setEdit('')} /> : <b>{x.name}</b>}<small>{mine ? 'In use now' : `Saved ${day(x.at)}`}</small><small>{t.name}, {TOOLS.length - off} tools on</small></div>
        <div className="bd-do">{!mine && <Btn small main disabled={busy} onClick={() => void go(() => swap(x.id))}>Use</Btn>}<Btn small onClick={() => { if (!boards.length) ui().set({ boards: list, board: now }); setEdit(x.id); }}>Rename</Btn>{!mine && <Btn small danger onClick={() => { bridge.buzz(); if (gone !== x.id) return setGone(x.id); ui().set({ boards: list.filter(y => y.id !== x.id) }); save(); setGone(''); }}>{gone === x.id ? 'Delete it' : 'Delete'}</Btn>}</div></div>; })}
  </div>;
}
