// file: src/App.tsx
import { useEffect, useRef, useState } from 'react';
import { diff, fileName, parse, saveFile, serialise, stamp } from './lib/io';
import { useStore } from './lib/store';
import type { Doc } from './lib/types';
import { LayoutEditor } from './ui/LayoutEditor';
import { SettingsBrowser } from './ui/SettingsBrowser';
import { ThemeEditor } from './ui/ThemeEditor';

const TABS = { Layouts: LayoutEditor, Themes: ThemeEditor, Settings: SettingsBrowser, Changes } as const;
const show = (v: unknown) => { const t = v === undefined ? 'not set' : JSON.stringify(v); return t.length > 60 ? t.slice(0, 60) + '...' : t; };

function Changes() {
  const s = useStore(), list = diff(s.base, s.doc);
  return <div className="xo-split">
    <section><h2>{list.length.toLocaleString()} changes since you opened {s.file}</h2>
      {list.slice(0, 300).map(c => <div key={c.path} className="xo-row"><code>{c.path}</code><span>{show(c.a)}</span><strong>{show(c.b)}</strong></div>)}</section>
    <aside className="xo-pane"><h2>Versions</h2>
      <button className="ng-btn ng-btn-sm" onClick={() => { const n = prompt('Name this version'); if (n) s.keep(n); }}>Keep version</button>
      {s.versions.map((v, i) => <button key={v.at} className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => s.restore(i)}>{v.name}</button>)}</aside>
  </div>;
}

export default function App() {
  const s = useStore(), [tab, setTab] = useState<keyof typeof TABS>('Layouts'), [err, setErr] = useState(''), input = useRef<HTMLInputElement>(null);
  const Tab = TABS[tab];
  const open = async (f?: File) => { if (!f) return; try { s.open(parse(await f.text()), f.name); setErr(''); } catch (e) { setErr(`${(e as Error).message} Choose a file exported by WM Keyboard.`); } };
  const save = async (as: Doc['kind']) => {
    if (!s.doc) return;
    const layout = s.doc.layouts.find(l => l.id === s.layoutId) ?? s.doc.layouts[0], theme = s.doc.themes.find(t => t.id === s.themeId) ?? s.doc.themes[0];
    const name = as === 'layouts' ? fileName(layout?.name ?? 'layout', 'wmlayouts.json') : as === 'theme' ? fileName(theme?.name ?? 'theme', 'wmtheme.json') : `wmkeyboard-backup-${stamp()}.wmconfig.json`;
    try { await saveFile(name, serialise(s.doc, as, as === 'theme' ? s.themeId : as === 'layouts' && s.doc.kind !== 'layouts' ? s.layoutId : undefined)); setErr(''); } catch (e) { setErr(`${(e as Error).message} Try saving again.`); }
  };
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
      {(Object.keys(TABS) as (keyof typeof TABS)[]).map(t => <button key={t} aria-current={t === tab ? 'page' : undefined} className={`ng-btn ${t === tab ? 'ng-btn-primary' : 'ng-btn-quiet'}`} onClick={() => setTab(t)}>{t}</button>)}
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
        <span>{s.file}</span>
      </header>
      {err && <p className="ng-alert" role="alert">{err}</p>}
      {s.doc ? <Tab /> : <p className="ng-empty">Drop a .wmconfig.json, .wmlayouts.json or .wmtheme.json file here, or select Open file.</p>}
    </main>
  </div>;
}
