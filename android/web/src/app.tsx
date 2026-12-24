import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { events, bridge } from './bridge';
import { ActionsSheet } from './actions';
import { Btn, Icon } from './bits';
import { css } from './core/colour';
import { changes, KEYS } from './core/doc';
import { useStore } from './core/store';
import { Dock } from './dock';
import { KeysPanel } from './keys';
import { back, useFind } from './find';
import { partTitle, Pic, SettingsPanel } from './settings';
import { GetSheet, LayoutsSheet, SendSheet, TrySheet } from './sheets';
import { SizePanel } from './size';
import { ThemePanel } from './theme';
import { layoutNow, openText, themeNow, toast, ui, useUi, type Tab } from './state';

const TABS: [Tab, string, string][] = [['keys', 'Keys', 'keys'], ['theme', 'Theme', 'theme'], ['size', 'Size', 'size'], ['settings', 'Settings', 'settings']];
export function App() {
  const s = useStore(), u = useUi(), root = useRef<HTMLDivElement>(null), dockBox = useRef<HTMLDivElement>(null), [w, setW] = useState(500), [dh, setDh] = useState(334);
  useLayoutEffect(() => { const o = new ResizeObserver(() => { setW(root.current!.clientWidth); if (dockBox.current) setDh(dockBox.current.offsetHeight); }); o.observe(root.current!); if (dockBox.current) o.observe(dockBox.current); return () => o.disconnect(); }, []);
  useEffect(() => {
    events.file = openText; events.error = toast; events.ime = ime => u.set({ ime }); events.bars = (top, bottom) => u.set({ top, bottom });
    events.folder = () => { u.set({ info: bridge.info() }); toast('Folder chosen. Tap Refresh now.'); };
    events.back = () => { const used = !!ui().sheet || ui().multi || useStore.getState().sel.length > 0 || ui().tab === 'settings' && back(); if (ui().sheet) u.set({ sheet: '' }); else { u.set({ multi: false }); useStore.getState().set({ sel: [] }); } return used; };
    bridge.ready();
  }, []);
  const d = s.doc!, n = changes(d, s.base!).length, typing = u.ime > 0, theme = u.tab === 'theme', find = useFind(), menu = u.tab === 'settings', title = menu ? partTitle(find.part) : null, name = theme ? themeNow(d, s.themeId).name : u.tab === 'keys' ? layoutNow(d, s.layoutId).name : 'WM Keyboard';
  // When the real keyboard opens it covers the drawn one, so the tools above keep their place.
  // Typing in the settings search is the exception: the list needs the room more.
  const foot = menu && typing ? u.ime : Math.max(typing ? u.ime : 0, dh + u.bottom);
  return <div ref={root} className="app" style={{ paddingTop: u.top, '--top': `${u.top}px`, '--over': `${foot + 64}px` } as React.CSSProperties}>
    <header className="head">
      {u.tab === 'keys' ? <button className="name" onClick={() => u.set({ sheet: 'layouts' })}><b>{name}</b><Icon id="down" s={20} /></button> : title ? <div className="name part"><Pic id={find.q !== null ? '_search' : find.chg ? '_reset' : find.part} s={26} /><b>{find.q !== null ? 'Find by word' : find.chg ? 'Your changes' : title.n}<small>{find.q !== null || find.chg ? `${KEYS.toLocaleString('en-AU')} settings` : title.sub}</small></b></div> : <b className="name">{name}</b>}
      <button className="sq" aria-label="Undo" disabled={!s.past.length} onClick={() => { bridge.buzz(); s.undo(); }}><Icon id="undo" /></button>
      <button className="sq" aria-label="Redo" disabled={!s.future.length} onClick={() => { bridge.buzz(); s.redo(); }}><Icon id="redo" /></button>
      {menu ? <button className="sq" aria-label="Get" onClick={() => u.set({ sheet: 'get' })}><Icon id="get" /></button> : <Btn icon="get" onClick={() => u.set({ sheet: 'get' })}>Get</Btn>}
      <Btn icon="send" main={n > 0} onClick={() => u.set({ sheet: 'send' })}>Send{n > 0 && <em>{n}</em>}</Btn>
    </header>
    <main className={menu ? 'fixed' : undefined}>{u.tab === 'keys' ? <KeysPanel /> : theme ? <ThemePanel /> : u.tab === 'size' ? <SizePanel width={w} /> : <SettingsPanel />}</main>
    <nav aria-label="What to change">{TABS.map(([id, t, i]) => <button key={id} aria-current={u.tab === id ? 'page' : undefined} onClick={() => { u.set({ tab: id, multi: false }); s.set({ sel: [] }); }}><Icon id={i} s={26} />{t}</button>)}</nav>
    <div className="foot" style={{ height: foot, background: css(themeNow(d, s.themeId).boardBackground) }}><div ref={dockBox} style={{ visibility: typing ? 'hidden' : 'visible' }}><Dock width={w} /></div></div>
    {u.sheet === 'send' && <SendSheet />}{u.sheet === 'get' && <GetSheet />}{u.sheet === 'layouts' && <LayoutsSheet />}{u.sheet === 'try' && <TrySheet />}{u.sheet === 'actions' && <ActionsSheet />}
    {u.ghost && <div className="ghost" style={{ left: u.ghost.x, top: u.ghost.y }}>{u.ghost.label}</div>}
    {u.toast && <div className="toast" role="status" onClick={() => u.set({ toast: '' })}>{u.toast}</div>}
  </div>;
}
