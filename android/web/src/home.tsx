// The start screen: your keyboard, one search box, four doors, and what you were doing. And How it looks, the way into every setting you can judge by eye.
import { bridge } from './bridge';
import { ADDONS, TOOLS } from './addons';
import { PACKS } from './packs';
import { Btn, Icon } from './bits';
import { changes, ROW } from './core/doc';
import { useStore } from './core/store';
import { changed, fi, go, isMod, looksOf, ofPart, P, useFind } from './find';
import { Item, Pic, say } from './settings';
import { save, show, ui, useUi, type Tab } from './state';

/** Opens a part on the Settings tab, or only its looks. */
export const toPart = (part: string, view: 'main' | 'look' = 'main', focus = '') => { show('settings'); go(part); fi().set({ view, focus }); };
const DOORS: [Tab, string, string, string][] = [['look', 'How it looks', 'theme', 'Colours, toolbar, letters'], ['size', 'Size and spacing', 'size', 'Height, width, gaps'], ['keys', 'Keys', 'keys', 'Move, add and change keys'], ['settings', 'What it does', 'settings', 'Touch any spot for its options']];
export function HomePanel() {
  const pack = useUi(u => u.pack), board = useUi(u => u.boards.find(b => b.id === u.board)?.name);
  const s = useStore(), d = s.doc!, b = s.base!, f = useFind(), n = changes(d, b).length, last = f.last ? ROW.get(f.last) : undefined, pins = f.pins.map(k => ROW.get(k)).filter(r => !!r);
  return <div className="home">
    <button className="ask" onClick={() => { go(f.part); fi().set({ q: '' }); show('settings'); }}><Icon id="search" s={26} />Find a setting</button>
    <button className="ask how" onClick={() => ui().set({ sheet: 'ask' })}><Pic id="_help" s={26} />Ask how, or have it done</button>
    <div className="doors">{DOORS.map(([t, name, i, sub]) => <button key={t} onClick={() => { bridge.buzz(); if (t === 'settings') fi().set({ view: 'main', q: null, chg: false, open: '', focus: '', mo: '' }); show(t); }}><Icon id={i} s={38} /><b>{name}</b><small>{sub}</small></button>)}</div>
    <button className="line go" onClick={() => { bridge.buzz(); show('packs'); }}><Pic id="ai" /><span><b>Packages</b><small>Yours is {PACKS.find(x => x.id === pack)?.n ?? 'Best'}: models and settings chosen together</small></span><Icon id="right" s={20} /></button>
    <div className="pair"><button className="line go" onClick={() => { bridge.buzz(); show('all'); }}><Pic id="toolbox" /><span><b>Everything</b><small>{ADDONS.length} add-ons, {TOOLS.length} tools</small></span></button>
      <button className="line go" onClick={() => { bridge.buzz(); show('boards'); }}><Icon id="keys" /><span><b>Keyboards</b><small>{board ?? 'Save this one, start new'}</small></span></button></div>
    <button className="line go" onClick={() => { bridge.buzz(); show('live'); }}><Icon id="text" /><span><b>Live keyboard</b><small>Type on it, then tap Edit</small></span><Icon id="right" s={20} /></button>
    {!d.extra.settingsKnown ? <div className="line"><Icon id="get" /><span>This is a stand-in until you get your own keyboard</span><Btn small onClick={() => ui().set({ sheet: 'get' })}>Get yours</Btn></div>
      : last && isMod(d, b, last) && <button className="line" onClick={() => toPart(last.h, last.c === 'k' ? 'look' : 'main', last.k)}><Pic id={last.h} /><span>Carry on with <b>{last.n}</b></span><Icon id="right" /></button>}
    {n > 0 && <div className="line lime"><button className="seen" disabled={!changed(d, b).length} onClick={() => { fi().set({ chg: true, q: null, open: '', focus: '' }); show('settings'); }}><b className="n">{n}</b><span>change{n === 1 ? '' : 's'} not sent yet</span></button><Btn small icon="undo" onClick={() => { bridge.buzz(); s.undo(); }}>Undo</Btn><Btn small icon="send" main onClick={() => ui().set({ sheet: 'send' })}>Send</Btn></div>}
    {pins.length > 0 && <><h3><Pic id="_pin" s={20} />Pinned</h3><ul>{pins.map(r => <Item key={r.k} r={r} />)}</ul></>}
  </div>;
}
const LOOKS = ['bar', 'strip', 'letters', 'size', 'space', 'nums', 'rows', 'bubble', 'popup', 'glide', 'emoji', 'clips', 'toolbox', 'float'];
/** From a tab to every option of its part, since the tab shows only the main ones. */
export const AllOf = ({ part, name }: { part: string; name: string }) => <button className="all-of" onClick={() => { bridge.buzz(); toPart(part); }}><Pic id={part} s={22} />{name}<small>{ofPart(part).length}</small><Icon id="right" s={18} /></button>;
export function LookPanel() {
  return <div className="looks"><button className="wide" onClick={() => show('theme')}><Icon id="theme" s={30} /><b>Colours and theme</b></button><button className="wide" onClick={() => show('make')}><Pic id="looks" s={30} /><b>Make a theme</b></button>
    {LOOKS.map(p => <button key={p} onClick={() => { bridge.buzz(); toPart(p, 'look'); }}><Pic id={p} s={28} /><b>{P[p].n}</b></button>)}
    <button onClick={() => { bridge.buzz(); toPart('looks', 'look'); }}><Pic id="access" s={28} /><b>Easier to see</b></button></div>;
}
export { looksOf, say, save };
