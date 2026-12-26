import { useState, type ReactNode } from 'react';
import { bridge } from './bridge';
import licence from './data/docs-licence.txt?raw';
import { Btn, Icon } from './bits';
import { allLayouts, changes, clone, outgoing, problems } from './core/doc';
import { useStore } from './core/store';
import { layoutNow, save, toast, ui, useLayout as turnOn, useUi } from './state';

export const Sheet = ({ title, tall, children }: { title: string; tall?: boolean; children: ReactNode }) => <div className="shade" onClick={e => e.target === e.currentTarget && ui().set({ sheet: '' })}>
  <section className={`sheet${tall ? ' tall' : ''}`} role="dialog" aria-label={title}><header><h2>{title}</h2><button className="sq" aria-label="Close" onClick={() => ui().set({ sheet: '' })}><Icon id="close" /></button></header>{children}</section></div>;
const when = (t: number) => new Date(t).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function SendSheet() {
  const s = useStore(), u = useUi(), d = s.doc!, b = s.base!, list = changes(d, b), files = outgoing(d, b), [sent, setSent] = useState<string[]>([]);
  const bad = d.layouts.filter(l => problems(l).some(p => !p.includes('shift')));
  const send = (i: number) => { const why = bridge.send(files[i].name, files[i].text); if (why) return toast(why === 'web' ? 'On your phone this opens WM Keyboard’s import screen.' : why); setSent([...sent, files[i].name]); u.set({ sentAt: Date.now() }); };
  const done = () => { useStore.setState({ base: d }); save(); u.set({ sheet: 'try' }); };
  return <Sheet title={list.length ? `${list.length} change${list.length > 1 ? 's' : ''} to send` : 'Nothing to send'}>
    {list.length ? <ul className="changes">{list.map((c, i) => <li key={i}><Icon id={c.kind === 'layout' ? 'keys' : c.kind === 'theme' ? 'theme' : 'settings'} /><b>{c.name}</b><span>{c.note}</span></li>)}</ul> : <p>Your keyboard already has everything here.</p>}
    {bad.map(l => <p key={l.id} className="warn"><Icon id="warn" />{l.name}: {problems(l).join('. ')}.</p>)}
    {files.map((f, i) => <div key={f.name} className="file"><p>{files.length > 1 && <b>{i + 1}. </b>}{f.does}.</p>
      <div className="row"><Btn icon={sent.includes(f.name) ? 'check' : 'send'} main={!sent.includes(f.name)} onClick={() => send(i)}>{sent.includes(f.name) ? 'Send again' : 'Send to WM Keyboard'}</Btn>{u.info.app && <Btn icon="file" onClick={() => bridge.save(f.name, f.text)}>Save file</Btn>}</div></div>)}
    {files.some(f => f.whole) && !sent.length && u.readAt > 0 && <p className="hint">This started from what your keyboard had on {when(u.readAt)}. If you have changed a layout or theme in WM Keyboard since then, get it again first.</p>}
    {files.length > 0 && !sent.length && <p className="hint">WM Keyboard asks you to confirm before anything changes.</p>}
    {sent.length > 0 && <><p>Did WM Keyboard say it was imported?</p><div className="row"><Btn main icon="check" onClick={done}>Yes, it’s in</Btn><Btn onClick={() => setSent([])}>Not yet</Btn></div></>}
  </Sheet>;
}
export function GetSheet() {
  const u = useUi(), dirty = useStore(s => !!s.doc && !!s.base && changes(s.doc, s.base).length), link = (r: string) => { const w = bridge.link(r); if (w) toast(w === 'web' ? 'In the app this opens that screen in WM Keyboard.' : w); };
  return <Sheet title="Get from your keyboard">
    {u.readAt > 0 && <p className="note"><Icon id="check" />Last read {when(u.readAt)}</p>}
    {!!dirty && <p className="warn"><Icon id="warn" />You have {dirty} unsent change{dirty > 1 ? 's' : ''}. A new read replaces them.</p>}
    <h3>Open a backup</h3><p>Brings in layouts, themes and settings. In WM Keyboard, export a backup with Settings and Themes ticked, then open it here.</p>
    <div className="row"><Btn icon="open" onClick={() => link('backup')}>Make a backup</Btn><Btn main icon="file" onClick={() => bridge.open()}>Open file</Btn></div>
    <h3>One-tap refresh</h3>
    {u.info.folder ? <><p>Reads layouts and settings, but not themes, from {u.info.folder}.</p><div className="row"><Btn main icon="get" onClick={() => bridge.refresh()}>Refresh now</Btn><Btn onClick={() => bridge.pickFolder()}>Change folder</Btn></div></>
      : <><p>Set up once, then layouts and settings come across with one tap. Themes still need a backup.</p>
        <ol><li>Turn on <b>Let other apps control the keyboard</b> and, under Allowed actions, <b>Export data</b>. Then pick an export folder.</li><li>Choose the same folder here.</li></ol>
        <p className="hint">While that switch is on, any app on the phone can send WM Keyboard the commands you allow.</p>
        <div className="row"><Btn icon="open" onClick={() => link('automation')}>Open that screen</Btn><Btn icon="file" onClick={() => (u.info.app ? bridge.pickFolder() : toast('In the app this asks you for the folder.'))}>Choose folder</Btn></div></>}
    <details><summary>Licence for WM Keyboard’s guide, layouts and themes</summary><small style={{ whiteSpace: 'pre-wrap' }}>{licence}</small></details>
  </Sheet>;
}
export function LayoutsSheet() {
  const s = useStore(), d = s.doc!, all = allLayouts(d), used = d.settings.active_layout_id?.value, cur = layoutNow(d, s.layoutId), own = d.layouts.some(l => l.id === cur.id), base = !!s.base!.layouts.find(l => l.id === cur.id);
  const pick = (id: string) => s.set({ layoutId: id, sel: [], layer: 'letters' });
  const copy = () => { const id = `custom_${Date.now()}`; s.edit(x => { x.layouts.push({ ...clone(cur), id, name: `${cur.name} copy` }); }); pick(id); };
  return <Sheet title="Layouts">
    <ul className="pick">{all.map(l => <li key={l.id}><button aria-pressed={l.id === cur.id} onClick={() => pick(l.id)}><b>{l.name}</b><span>{[d.layouts.some(x => x.id === l.id) ? (l.id.startsWith('builtin') ? 'Changed by you' : 'Yours') : 'Built in', l.id === used && 'in use'].filter(Boolean).join(', ')}</span></button></li>)}</ul>
    {own && <label className="field">Name<input id="layout-name" value={cur.name} onChange={e => s.edit(x => { x.layouts.find(l => l.id === cur.id)!.name = e.target.value; })} /></label>}
    <div className="row">{cur.id !== used && <Btn main icon="check" onClick={() => turnOn(cur.id)}>Use this one</Btn>}<Btn icon="copy" onClick={copy}>Copy it</Btn>
      {own && <Btn icon="trash" danger onClick={() => { s.edit(x => { x.layouts = x.layouts.filter(l => l.id !== cur.id); if (x.settings.active_layout_id?.value === cur.id && !cur.id.startsWith('builtin')) x.settings.active_layout_id.value = (x.layouts[0]?.id ?? 'builtin_qwerty'); }); s.set({ layoutId: d.layouts.find(l => l.id !== cur.id)?.id ?? 'builtin_qwerty', sel: [] }); toast(base ? 'Deleted here. Undo brings it back.' : 'Deleted'); }}>{cur.id.startsWith('builtin') ? 'Undo my changes' : 'Delete'}</Btn>}</div>
  </Sheet>;
}
export const TrySheet = () => <Sheet title="Try it"><p>Tap the box and type. Your real keyboard opens below.</p><textarea id="try" rows={4} placeholder="The quick brown fox" /></Sheet>;
