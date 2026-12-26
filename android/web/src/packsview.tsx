// The Packages screen: pick one, see every change it would make and why, untick what you don't want, then use it. One Undo takes it all back.
import { useMemo, useState } from 'react';
import { bridge } from './bridge';
import { Btn, Icon } from './bits';
import { ROW } from './core/doc';
import { settle } from './addons';
import { useStore } from './core/store';
import { setRow } from './find';
import { already, next, now, PACKS, size, type Get, type Pack, type Set as Line } from './packs';
import { Pic, say } from './settings';
import { Words } from './words';
import { save, st, toast, ui, useUi } from './state';

const Tick = ({ on, set, name, off }: { on: boolean; set(v: boolean): void; name: string; off?: boolean }) => <button className="tick" role="checkbox" aria-checked={on} aria-label={name} disabled={off} onClick={() => { bridge.buzz(); set(!on); }}>{on && <Icon id="check" s={16} />}</button>;
export function PacksPanel() {
  const d = useStore(s => s.doc!), got = useUi(u => u.got), mine = useUi(u => u.pack), [id, setId] = useState(() => (PACKS.find(x => x.id === mine) ?? PACKS[0]).id), [flip, setFlip] = useState<Record<string, boolean>>({}), p = PACKS.find(x => x.id === id)!;
  const on = (k: string, off?: boolean) => flip[id + k] ?? !off, set = (k: string) => (v: boolean) => setFlip({ ...flip, [id + k]: v });
  const sets = useMemo(() => p.parts.flatMap(x => x.sets ?? []), [p]), gets = p.parts.flatMap(x => x.gets ?? []), todo = sets.filter(s => on(s.k, s.off) && !already(d, s)), want = gets.filter(g => on(g.id, g.off)), left = want.filter(g => !got.includes(g.id)), mb = left.reduce((a, g) => a + g.mb, 0);
  const use = () => { bridge.buzz(); const s = st(); s.beginGroup(); for (const x of todo) { const r = ROW.get(x.k), v = next(d, x); if (r) setRow(r, v, true); else s.edit(q => { q.settings[x.k] = { type: typeof v === 'boolean' ? 'boolean' : 'string', value: v }; }); } if (todo.some(x => x.k === 'disabled_tools' && x.v === '')) s.edit(q => { Object.assign(q.settings, settle([])); }); s.endGroup(); choose(); toast(todo.length > 1 ? `${todo.length} settings changed. Undo takes them all back.` : 'One setting changed. Undo takes it back.'); };
  const choose = () => { ui().set({ pack: id }); save(); };
  const open = (g: Get) => { const why = bridge.link(g.at); if (why) toast(why === 'web' ? 'In the app this opens its page in WM Keyboard.' : why); };
  const have = (g: Get) => ui().set({ got: got.includes(g.id) ? got.filter(x => x !== g.id) : [...got, g.id] });
  return <div className="packs">
    <div className="pk-tabs" role="group" aria-label="Packages">{PACKS.map(x => <button key={x.id} aria-pressed={x.id === id} onClick={() => { bridge.buzz(); setId(x.id); }}><Pic id={x.icon} s={20} />{x.n}{x.id === mine && <Icon id="check" s={15} />}</button>)}</div>
    <div className="list">
      <div className="pk-top">{id === mine ? <p className="mine"><Icon id="check" s={16} />Your package</p> : <button className="link" onClick={() => { bridge.buzz(); choose(); }}>Make this your package</button>}<p>{p.line}</p><ul className="jobs">{p.jobs.map(([a, b]) => <li key={a}><span>{a}</span><b>{b}</b></li>)}</ul><p className="pk-net"><Pic id="data" s={18} />{p.net}</p></div>
      {p.parts.map(x => <section key={x.t}><h2 className="mo"><Pic id={x.icon} s={17} />{x.t}<span>{x.about}</span></h2>
        {x.words && <Words />}
        {x.sets?.map(s => <Change key={s.k} s={s} on={on(s.k, s.off)} set={set(s.k)} />)}
        {x.gets?.map(g => { const is = got.includes(g.id); return <div key={g.id} className={`pk${is ? ' same' : ''}`}><Tick on={on(g.id, g.off)} set={set(g.id)} name={g.n} /><div><b>{g.n}</b><em>{g.where === 'online' ? 'Online' : !g.mb ? 'A layout' : `${g.id === 'trans' ? 'about ' : ''}${size(g.mb)}`}</em><p>{g.why}</p>{g.need && <p className="need"><Icon id="warn" s={15} />{g.need}</p>}</div>
          {is ? <button className="tag" onClick={() => have(g)}><Icon id="check" s={16} />Have it</button> : on(g.id, g.off) && <div className="pk-go"><button className="tag" onClick={() => open(g)}><Pic id="_open" s={16} />Get</button><button className="link" onClick={() => have(g)}>I have it</button></div>}</div>; })}
      </section>)}
      <section><h2 className="mo"><Pic id="_x" s={17} />Left alone on purpose<span>And why</span></h2>{p.not.map(([a, b]) => <div key={a} className="pk not"><div><b>{a}</b><p>{b}</p></div></div>)}</section>
    </div>
    <div className="pk-bar"><span><b>{todo.length ? `${todo.length} setting${todo.length > 1 ? 's' : ''} to change` : 'Settings already match'}</b><small>{left.length ? `${left.length} model${left.length > 1 ? 's' : ''} or service${left.length > 1 ? 's' : ''} to get, ${size(mb)}` : 'Every model here is ready'}</small></span><Btn main icon="check" disabled={!todo.length} onClick={use}>Use {p.n}</Btn></div>
  </div>;
}
function Change({ s, on, set }: { s: Line; on: boolean; set(v: boolean): void }) {
  const d = useStore(x => x.doc!), r = ROW.get(s.k), same = already(d, s), name = s.n ?? r!.n;
  return <div className={`pk${same ? ' same' : ''}`}>{same ? <i className="tick" aria-label="Already set"><Icon id="check" s={16} /></i> : <Tick on={on} set={set} name={name} />}<div><b>{name}</b><em>{same ? `${s.to ?? say(r!, now(d, s))} already` : s.to ? <u>{s.to}</u> : <>{say(r!, now(d, s))} <Icon id="right" s={13} /> <u>{say(r!, s.v)}</u></>}</em><p>{s.why}</p></div></div>;
}
export type { Pack };
