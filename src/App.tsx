// file: src/App.tsx
import { useEffect, useRef, useState } from 'react';
import { fileName, parse, saveFile, serialise, stamp } from './lib/io';
import { discardSaved, hasUnsaved, isSession, loadSaved, markSaved, resume, snapshot, startAutosave, type Session } from './lib/session';
import { useStore } from './lib/store';
import type { Doc } from './lib/types';
import { Changes } from './ui/Changes';
import { LayoutEditor } from './ui/LayoutEditor';
import { SettingsBrowser } from './ui/SettingsBrowser';
import { ThemeEditor } from './ui/ThemeEditor';

const TABS = { Layouts: LayoutEditor, Themes: ThemeEditor, Settings: SettingsBrowser, Changes } as const;
const ICONS = { Layouts: 'layouts-icon', Themes: 'themes-icon', Settings: 'settings-icon', Changes: 'changes-icon' };
const MODES = { light: 'Light', dark: 'Dark', 'colourful-light': 'Colourful light', 'colourful-dark': 'Colourful dark' };
export default function App() {
  const s = useStore(), [tab, setTab] = useState<keyof typeof TABS>('Layouts'), [err, setErr] = useState(''), input = useRef<HTMLInputElement>(null);
  const [offer, setOffer] = useState<Session>(), [mode, setMode] = useState(localStorage.getItem('xol-mode') ?? 'light');
  const Tab = TABS[tab];
  const open = async (f?: File) => { if (!f) return; try { const text = await f.text(); setOffer(undefined); discardSaved().catch(() => {}); if (isSession(text)) resume(JSON.parse(text)); else { s.open(parse(text), f.name); markSaved(); } setErr(''); } catch (e) { setErr(`${(e as Error).message} Choose a file exported by WM Keyboard.`); } };
  const save = async (as: Doc['kind']) => {
    if (!s.doc) return;
    const layout = s.doc.layouts.find(l => l.id === s.layoutId) ?? s.doc.layouts[0], theme = s.doc.themes.find(t => t.id === s.themeId) ?? s.doc.themes[0];
    const name = as === 'layouts' ? fileName(layout?.name ?? 'layout', 'wmlayouts.json') : as === 'theme' ? fileName(theme?.name ?? 'theme', 'wmtheme.json') : `wmkeyboard-backup-${stamp()}.wmconfig.json`;
    try { if (await saveFile(name, serialise(s.doc, as, as === 'theme' ? s.themeId : as === 'layouts' && s.doc.kind !== 'layouts' ? s.layoutId : undefined))) markSaved(); setErr(''); } catch (e) { setErr(`${(e as Error).message} Try saving again.`); }
  };
  const saveSession = async () => { try { if (await saveFile(`xol-${stamp()}.wmstudio.json`, JSON.stringify(snapshot()))) markSaved(); setErr(''); } catch (e) { setErr(`${(e as Error).message} Try saving the session again.`); } };
  useEffect(() => { loadSaved().then(setOffer, () => {}); return startAutosave(); }, []);
  useEffect(() => { document.documentElement.dataset.theme = mode; localStorage.setItem('xol-mode', mode); }, [mode]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (hasUnsaved()) e.preventDefault(); };
    addEventListener('beforeunload', warn); return () => removeEventListener('beforeunload', warn);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); e.shiftKey ? s.redo() : s.undo(); }
      if (k === 'y') { e.preventDefault(); s.redo(); }
      if (k === 's' && s.doc) { e.preventDefault(); save(s.doc.kind); }
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  });

  return <div className="xo-app" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
    <nav className="xo-rail">
      <strong>WMKS</strong>
      {(Object.keys(TABS) as (keyof typeof TABS)[]).map(t => <button key={t} title={t} aria-label={t} aria-pressed={t === tab} aria-current={t === tab ? 'page' : undefined} className="ng-icon-btn" onClick={() => setTab(t)}>
        <svg width="20" height="20" aria-hidden="true"><use href={`${import.meta.env.BASE_URL}icons.svg#${ICONS[t]}`} /></svg></button>)}
    </nav>
    <main>
      <header className="ng-toolbar">
        <input ref={input} type="file" accept=".json" hidden onChange={e => open(e.target.files?.[0])} />
        <button className="ng-btn ng-btn-primary" onClick={() => input.current!.click()}>Open file</button>
        <button className="ng-btn" disabled={!s.past.length} onClick={s.undo}>Undo</button>
        <button className="ng-btn" disabled={!s.future.length} onClick={s.redo}>Redo</button>
        <button className="ng-btn" disabled={s.doc?.kind !== 'config'} onClick={() => save('config')}>Save backup</button>
        <button className="ng-btn" disabled={!s.doc?.layouts.length} onClick={() => save('layouts')}>Save layout</button>
        <button className="ng-btn" disabled={!s.doc?.themes.length} onClick={() => save('theme')}>Save theme</button>
        <button className="ng-btn" disabled={!s.doc} onClick={saveSession}>Save session</button>
        <button className="ng-btn" onClick={() => input.current!.click()}>Open session</button>
        <select className="ng-select" aria-label="Colour mode" value={mode} onChange={e => setMode(e.target.value)}>{Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <span>{s.file}</span>
      </header>
      {offer && <p className="ng-alert" role="alert">You have an unsaved session from {offer.file}.
        <button className="ng-btn ng-btn-sm" onClick={() => { resume(offer); setOffer(undefined); }}>Resume</button>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => { discardSaved().catch(() => {}); setOffer(undefined); }}>Discard</button></p>}
      {err && <p className="ng-alert" role="alert">{err}</p>}
      {s.doc ? <Tab /> : <p className="ng-empty">Drop a .wmconfig.json, .wmlayouts.json or .wmtheme.json file here, or select Open file.</p>}
    </main>
  </div>;
}
