// Everything: every add-on and every tool, downloaded in one go, then gone through and switched off one at a time or a group at a time.
import { Fragment, useState } from 'react';
import { ADDONS, GROUPS, HOME_TOOL, mb, MORE, NEEDS, REST, settle, TABS, TOOL_GROUPS, TOOLS, toolsOff, total, type Addon, type Group, type Tab } from './addons';
import { bridge } from './bridge';
import { Btn, Icon } from './bits';
import { useStore } from './core/store';
import { Pic } from './settings';
import { st, ui, useUi } from './state';

const setOff = (off: Set<string>) => { bridge.buzz(); const s = st(); s.beginDrag(); s.edit(d => { Object.assign(d.settings, settle(off)); }); s.endDrag(); };   // each press is its own Undo
const Switch = ({ on, set, name, off }: { on: boolean; set(v: boolean): void; name: string; off?: boolean }) => <button className="al-sw" role="switch" aria-checked={on} aria-label={name} disabled={off} onClick={() => { bridge.buzz(); set(!on); }}><i /></button>;

/** What was asked for last, for the question about mobile data. */
let asked: { ids: string[]; kb: number } = { ids: [], kb: 0 };
const fetchThem = (ids: string[], kb: number) => { bridge.buzz(); asked = { ids, kb }; ui().set({ addAsk: false }); bridge.fetchAll(ids); };
export function AllPanel() {
  const [tab, setTab] = useState<Tab>('words'), has = useUi(u => u.add), ask = useUi(u => u.addAsk), d = useStore(s => s.doc!), off = toolsOff(d), can = bridge.canFetch();
  const here = ADDONS.filter(a => has[a[0]]?.s === 'here'), left = ADDONS.filter(a => has[a[0]]?.s !== 'here'), busy = ADDONS.some(a => ['going', 'waiting'].includes(has[a[0]]?.s ?? '')), rest = has[REST]?.why, bad = ADDONS.filter(a => has[a[0]]?.s === 'failed'), done = total(here) + ADDONS.reduce((n, a) => n + (has[a[0]]?.s === 'going' ? (a[4] * (has[a[0]].p ?? 0)) / 100 : 0), 0);
  return <div className="al">
    <div className="al-top">
      <div className="al-sum"><span><b>{here.length ? `${here.length} of ${ADDONS.length} add-ons here` : `${ADDONS.length} add-ons, ${mb(total(ADDONS))}`}</b><small>{busy && rest ? `${rest}. ${mb(done)} of ${mb(total(ADDONS))} so far` : busy ? `${mb(done)} of ${mb(total(ADDONS))}` : bad.length ? `${bad.length} stopped. Carry on picks up where they were` : left.length ? here.length ? `${mb(total(left))} to go` : 'All of them in one go' : 'All downloaded'}</small></span>
        {can && left.length > 0 && (busy ? <Btn onClick={() => { bridge.buzz(); bridge.fetchStop(); }}>Pause</Btn> : <Btn main icon="get" onClick={() => fetchThem(left.map(a => a[0]), total(left))}>{here.length || bad.length ? 'Carry on' : 'Download all'}</Btn>)}</div>
      {(busy || here.length > 0) && left.length > 0 && <div className="al-bar" role="progressbar" aria-valuenow={Math.round((done / total(ADDONS)) * 100)} aria-label="Downloaded"><i style={{ width: `${(done / total(ADDONS)) * 100}%` }} /></div>}
      {ask && <div className="al-ask"><span>You’re on mobile data. This is {mb(asked.kb)}.</span><Btn small onClick={() => ui().set({ addAsk: false })}>Wait for Wi-Fi</Btn><Btn small main onClick={() => { bridge.buzz(); ui().set({ addAsk: false }); bridge.fetchAll(asked.ids, true); }}>Use mobile data</Btn></div>}
      {!can ? <p className="hint">Downloads run inside Studio Keyboard. Tools can be switched here.</p> : !here.length && !busy && <p className="hint">Each one lands switched off, for you to go through.</p>}
    </div>
    <div className="al-tabs" role="group" aria-label="Kinds">{TABS.map(([id, n]) => <button key={id} aria-pressed={id === tab} onClick={() => { bridge.buzz(); setTab(id); }}>{n}</button>)}</div>
    <div className="al-list" key={tab}>{tab === 'tools' ? <Tools off={off} /> : GROUPS.filter(g => g.tab === tab).map(g => <Fragment key={g.id}><Part g={g} can={can} />{g.id === 'themes' && <Extra can={can} />}</Fragment>)}</div>
  </div>;
}

function Part({ g, can }: { g: Group; can: boolean }) {
  const has = useUi(u => u.add), list = ADDONS.filter(a => a[1] === g.id), here = list.filter(a => has[a[0]]?.s === 'here'), on = here.filter(a => has[a[0]]?.on), all = here.length > 0 && on.length === here.length;
  return <section><header className={g.types ? 'types' : ''}><Pic id={g.icon} s={22} /><span><b>{g.n}<em>{list.length}</em></b><small>{g.about}</small></span>{can && !g.one && !g.always && here.length > 0 && <Btn small onClick={() => { bridge.buzz(); bridge.fetchSet(here.map(a => a[0]), !all); }}>{all ? 'All off' : 'All on'}</Btn>}</header>
    {list.map(a => <Row key={a[0]} a={a} g={g} />)}</section>;
}
/** More theme packs, each fetched by its own button. Closed at first, since the list is long. */
function Extra({ can }: { can: boolean }) {
  const [open, setOpen] = useState(false), has = useUi(u => u.add), here = MORE.filter(m => has[m[0]]?.s === 'here').length, sum = MORE.reduce((n, m) => n + m[4], 0);
  return <section className="al-more"><header><Pic id="gallery" s={22} /><span><b>More themes<em>{sum}</em></b><small>{here ? `${here} of ${MORE.length} packs here` : `In ${MORE.length} packs from Rboard, picked one at a time`}</small></span><Btn small onClick={() => { bridge.buzz(); setOpen(!open); }}>{open ? 'Close' : 'Show'}</Btn></header>
    {open && MORE.map(m => { const h = has[m[0]], s = h?.s ?? 'none', get = () => fetchThem([m[0]], m[3]);
      return <div key={m[0]} className="al-row"><span><b>{m[1]}</b><small>{s === 'failed' ? h?.why || 'Stopped' : `${m[2]}, ${mb(m[3])}`}</small></span>
        {!can ? <em>{mb(m[3])}</em> : s === 'here' ? <button className="al-use" onClick={() => { bridge.buzz(); bridge.fetchSet([m[0]], false); }}>Remove</button> : s === 'going' || s === 'waiting' ? <em>{s === 'going' ? `${h?.p ?? 0}%` : 'Waiting'}</em> : <button className="al-use" onClick={get}>{s === 'failed' ? 'Try again' : 'Get'}</button>}</div>; })}</section>;
}
function Row({ a, g }: { a: Addon; g: Group }) {
  const h = useUi(u => u.add[a[0]]), s = h?.s ?? 'none', set = (v: boolean) => bridge.fetchSet([a[0]], v);
  return <div className={`al-row${h?.on ? ' on' : ''}`}><span><b>{a[2]}</b><small>{s === 'failed' ? h?.why || 'Stopped' : a[3]}</small></span>
    {s === 'here' ? g.always ? <em>Here</em> : g.one ? <button className="al-use" aria-pressed={!!h?.on} onClick={() => { bridge.buzz(); set(!h?.on); }}>{h?.on ? <><Icon id="check" s={15} />In use</> : 'Use'}</button> : <Switch on={!!h?.on} set={set} name={a[2]} /> : <em>{s === 'going' ? `${h?.p ?? 0}%` : s === 'waiting' ? 'Waiting' : mb(a[4])}</em>}</div>;
}

function Tools({ off }: { off: Set<string> }) {
  const on = TOOLS.filter(t => !off.has(t[0])).length, flip = (ids: string[], v: boolean) => { const n = new Set(off); for (const i of ids) if (v) n.delete(i); else n.add(i); setOff(n); };
  return <><div className="al-tools"><b>{on} of {TOOLS.length} on</b><Btn small disabled={on === TOOLS.length} onClick={() => setOff(new Set())}>All on</Btn><Btn small disabled={on <= 1} onClick={() => setOff(new Set(TOOLS.map(t => t[0]).filter(t => t !== HOME_TOOL)))}>All off</Btn></div>
    {TOOL_GROUPS.map(([id, n]) => { const list = TOOLS.filter(t => t[1] === id), up = list.filter(t => !off.has(t[0])), all = up.length === list.length, ids = list.map(t => t[0]).filter(t => t !== HOME_TOOL);
      return <section key={id}><header><span><b>{n}<em>{up.length} of {list.length}</em></b></span>{list.length > 1 && <Btn small onClick={() => flip(ids, !all)}>{all ? 'All off' : 'All on'}</Btn>}</header>
        <div className="al-chips">{list.map(t => <button key={t[0]} role="switch" aria-checked={!off.has(t[0])} disabled={t[0] === HOME_TOOL && !off.has(t[0])} onClick={() => flip([t[0]], off.has(t[0]))}><b>{t[2]}</b><small>{t[0] === HOME_TOOL ? 'Always on' : off.has(t[0]) ? 'Off' : NEEDS[t[0]] ? `On, needs ${NEEDS[t[0]]}` : 'On'}</small></button>)}</div></section>; })}
    <p className="hint">Settings stays on, because Edit on the live keyboard lives there.</p></>;
}
