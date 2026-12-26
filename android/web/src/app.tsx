import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { events, bridge } from './bridge';
import { ActionsSheet } from './actions';
import { AllPanel } from './all';
import { AskSheet } from './ask';
import { Btn, Icon } from './bits';
import { BoardsPanel } from './boards';
import { css } from './core/colour';
import { boardSkin } from './core/shapes';
import { changes, KEYS } from './core/doc';
import { useStore } from './core/store';
import { Dock } from './dock';
import { KeysPanel } from './keys';
import { FitBar } from './fit';
import { Guide, stop, useTour } from './guide';
import { back, fi, P, useFind } from './find';
import { HomePanel, LookPanel } from './home';
import { PacksPanel } from './packsview';
import { MakePanel, useMake } from './make';
import { partTitle, Pic, SettingsPanel } from './settings';
import { GetSheet, LayoutsSheet, SendSheet, TrySheet } from './sheets';
import { SizePanel } from './size';
import { ThemePanel } from './theme';
import { doneEditing, TypePanel } from './type';
import { layoutNow, openText, rowScale, show, themeNow, toast, ui, useSide, useUi, type Tab } from './state';

const TABS: [Tab, string, string][] = [['look', 'Looks', 'theme'], ['size', 'Size', 'size'], ['home', 'Home', 'home'], ['keys', 'Keys', 'keys'], ['settings', 'Settings', 'settings']], NAMES: Partial<Record<Tab, string>> = { look: 'How it looks', theme: 'Theme', size: 'Size and spacing', keys: 'Keys', live: 'Live keyboard', packs: 'Packages', make: 'Make a theme', all: 'Everything', boards: 'Keyboards' };
export function App() {
  const s = useStore(), u = useUi(), side = useSide(), root = useRef<HTMLDivElement>(null), dockBox = useRef<HTMLDivElement>(null), footBox = useRef<HTMLDivElement>(null), [w, setW] = useState(500), [dh, setDh] = useState(334);
  useLayoutEffect(() => { const o = new ResizeObserver(() => { { const f = footBox.current; if (f?.clientWidth) setW(f.clientWidth); else if (!f) setW(root.current!.clientWidth); } if (dockBox.current) setDh(dockBox.current.offsetHeight); }); o.observe(root.current!); if (dockBox.current) o.observe(dockBox.current); if (footBox.current) o.observe(footBox.current); return () => o.disconnect(); }, []);
  useEffect(() => {
    events.file = openText; events.error = toast; events.ime = ime => u.set({ ime }); events.bars = (top, bottom) => u.set({ top, bottom });
    events.addons = add => u.set({ add }); events.metered = () => u.set({ addAsk: true });
    events.folder = () => { u.set({ info: bridge.info() }); toast('Folder chosen. Tap Refresh now.'); };
    // Back goes up one level, ends at Home, and only then leaves the app.
    events.back = () => {
      if (useTour.getState().steps.length) stop(); else if (ui().zoom) u.set({ zoom: null }); else if (ui().sheet) u.set({ sheet: '' }); else if (ui().fitting) u.set({ fitting: false }); else if (ui().quick) u.set({ quick: false }); else if (ui().editing) doneEditing(); else if (ui().tab !== 'settings' && (ui().multi || useStore.getState().sel.length)) { u.set({ multi: false }); useStore.getState().set({ sel: [] }); }
      else if (ui().tab === 'settings' && back()) { /* up a level inside a part */ } else if (ui().tab === 'make') { const m = useMake.getState(); if (m.keeping) m.set({ keeping: false }); else if (m.finding) m.set({ finding: false }); else show('look'); } else if (ui().tab === 'theme') show('look'); else if (ui().tab !== 'home') show('home'); else return false;
      return true;
    };
    bridge.ready();
  }, []);
  const d = s.doc!, n = changes(d, s.base!).length, typing = u.ime > 0, theme = u.tab === 'theme', home = u.tab === 'home', find = useFind(), menu = u.tab === 'settings', title = menu ? partTitle(find.part, find.view, find.spot, s.sel) : null, name = theme ? themeNow(d, s.themeId).name : u.tab === 'keys' ? layoutNow(d, s.layoutId).name : home ? 'WM Keyboard Studio' : NAMES[u.tab] ?? 'WM Keyboard', at = theme || u.tab === 'make' || menu && find.view === 'look' && find.q === null ? 'look' : u.tab, back2 = u.was === 'settings' ? P[find.part].n.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase()) : u.was && NAMES[u.was]?.toLowerCase();
  // When the real keyboard opens it covers the drawn one, so the tools above keep their place.
  // Typing in the settings search is the exception: the list needs the room more.
  const foot = side ? 0 : menu && typing ? u.ime : Math.max(typing ? u.ime : 0, dh + u.bottom);
  const tab = ([id, t, i]: [Tab, string, string]) => <button key={id} className={id === 'home' ? 'to-home' : ''} aria-current={at === id ? 'page' : undefined} onClick={() => { bridge.buzz(); if (id === 'settings' && u.tab === 'settings') fi().set({ view: 'main', q: null, chg: false, open: '', focus: '', mo: '' }); show(id); }}><Icon id={i} s={26} />{t}</button>;
  return <div ref={root} className={`app${u.fit.help ? '' : ' nohelp'}${rowScale(u.fit) < 0.85 ? ' tight' : ''}${side ? ' lying' : ''}${side && typing ? ' typing' : ''}`} style={{ paddingTop: u.top, paddingBottom: side ? Math.max(u.ime, u.bottom) : undefined, '--top': `${u.top}px`, '--over': `${(side ? 14 : foot + 64) + (u.tab === 'packs' ? 58 : 0)}px` } as React.CSSProperties}>
    {u.fitting && <FitBar />}
    <header className="head">
      {u.tab === 'keys' ? <button className="name" onClick={() => u.set({ sheet: 'layouts' })}><b>{name}</b><Icon id="down" s={20} /></button> : title ? <div className="name part"><Pic id={find.q !== null ? '_search' : find.chg ? '_reset' : find.part} s={26} /><b>{find.q !== null ? 'Find by word' : find.chg ? 'Your changes' : title.n}<small>{find.q !== null || find.chg ? `${KEYS.toLocaleString('en-AU')} settings` : title.sub}</small></b></div> : <b className="name">{name}</b>}
      {!home && <button className="sq" aria-label="Ask" onClick={() => { stop(); u.set({ sheet: 'ask' }); }}><Pic id="_help" s={24} /></button>}
      {home && <button className="sq" aria-label="Size of this app" aria-pressed={u.fitting} onClick={() => u.set({ fitting: !u.fitting })}><Pic id="_size" s={24} /></button>}
      {!home && <><button className="sq" aria-label="Undo" disabled={!s.past.length} onClick={() => { bridge.buzz(); s.undo(); }}><Icon id="undo" /></button>
      <button className="sq" aria-label="Redo" disabled={!s.future.length} onClick={() => { bridge.buzz(); s.redo(); }}><Icon id="redo" /></button></>}
      {home ? <Btn icon="get" onClick={() => u.set({ sheet: 'get' })}>Get</Btn> : <Btn icon="send" main={n > 0} onClick={() => u.set({ sheet: 'send' })}>Send{n > 0 && <em>{n}</em>}</Btn>}
    </header>
    <main className={menu || ['packs', 'make', 'all'].includes(u.tab) ? 'fixed' : undefined}>{u.tab === 'keys' ? <KeysPanel /> : theme ? <ThemePanel /> : u.tab === 'size' ? <SizePanel width={w} /> : home ? <HomePanel /> : u.tab === 'look' ? <LookPanel /> : u.tab === 'live' ? <TypePanel /> : u.tab === 'all' ? <AllPanel /> : u.tab === 'boards' ? <BoardsPanel /> : u.tab === 'make' ? <MakePanel /> : u.tab === 'packs' ? <PacksPanel /> : <SettingsPanel />}</main>
    <nav aria-label="Where to go" className={home ? 'at-home' : ''}>{home ? !u.was ? <span /> : <button className="was" onClick={() => show(u.was as Tab)}><Icon id="left" s={26} />Back to {back2}</button> : TABS.slice(0, 2).map(tab)}{tab(TABS[2])}{home ? <span /> : TABS.slice(3).map(tab)}</nav>
    <div className="foot" ref={footBox} style={{ height: side ? undefined : foot, ...(!side && ['make', 'theme', 'keys', 'size'].includes(u.tab) ? boardSkin(themeNow(d, s.themeId)) : { background: css(((themeNow(d, s.themeId).boardBackground as number) | 0xff000000) >>> 0) }) }}><div ref={dockBox} style={{ visibility: typing && !side ? 'hidden' : 'visible' }}><Dock width={w} /></div></div>
    {u.sheet === 'send' && <SendSheet />}{u.sheet === 'get' && <GetSheet />}{u.sheet === 'layouts' && <LayoutsSheet />}{u.sheet === 'try' && <TrySheet />}{u.sheet === 'actions' && <ActionsSheet />}{u.sheet === 'ask' && <AskSheet />}<Guide />
    {u.ghost && <div className="ghost" style={{ left: u.ghost.x, top: u.ghost.y }}>{u.ghost.label}</div>}
    {u.zoom && <div className="zoom" role="dialog" aria-label={u.zoom.alt} onClick={() => u.set({ zoom: null })}><img src={u.zoom.src} alt={u.zoom.alt} /><button className="btn main"><Icon id="close" /><span>Close</span></button><small>From WM Keyboard’s own guide, © 2026 Wasi Master</small></div>}
    {u.toast && <div className="toast" role="status" onClick={() => u.set({ toast: '' })}>{u.toast}</div>}
  </div>;
}
