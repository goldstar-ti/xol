// file: src/App.tsx
import { useEffect, useRef, useState } from 'react';
import { parse, saveFile, stamp } from './lib/io';
import { clearRename, discardSaved, hasUnsaved, isSession, loadSaved, markSaved, mayLeave, rename, resume, saveDoc, snapshot, startAutosave, type Session } from './lib/session';
import { useStore } from './lib/store';
import type { Doc } from './lib/types';
import { Canvas } from './ui/Canvas';
import { useConfirm } from './ui/Confirm';
import { HeaderBar } from './ui/HeaderBar';
import { cards } from './ui/registry';

export default function App() {
  const s = useStore(), [err, setErr] = useState(''), input = useRef<HTMLInputElement>(null);
  const [offer, setOffer] = useState<Session>(), [mode, setMode] = useState(localStorage.getItem('xol-mode') ?? 'light');
  const [confirm, ask] = useConfirm();
  const open = async (f?: File) => {
    if (!f) return;
    try {
      if (hasUnsaved() && !await mayLeave(await ask({ title: 'Unsaved changes', message: `You have unsaved changes to ${s.file}. If you open ${f.name} without saving, those changes will be lost.`, save: 'Save and open', skip: 'Open without saving' }))) return;
      const text = await f.text(); setOffer(undefined); discardSaved().catch(() => {});
      if (isSession(text)) resume(JSON.parse(text)); else { s.open(parse(text), f.name); clearRename(); markSaved(); }
      setErr('');
    } catch (e) { setErr(`${(e as Error).message} Choose a file exported by WM Keyboard, or try saving again.`); }
  };
  const save = async (as: Doc['kind']) => { try { await saveDoc(as); setErr(''); } catch (e) { setErr(`${(e as Error).message} Try saving again.`); } };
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
    <main className="xo-shell">
      <input ref={input} type="file" accept=".json" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; open(f); }} />
      <HeaderBar onOpen={() => input.current!.click()} onSave={save} onSaveSession={saveSession} onRename={rename} mode={mode} setMode={setMode} />
      {offer && <div className="ng-alert xo-notice" role="alert"><p className="ng-alert-title">You have an unsaved session from {offer.file}.</p>
        <div className="xo-cluster">
          <button className="ng-btn ng-btn-primary ng-btn-sm" onClick={() => { resume(offer); setOffer(undefined); }}>Resume</button>
          <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => { discardSaved().catch(() => {}); setOffer(undefined); }}>Discard</button></div></div>}
      {err && <div className="ng-alert xo-notice" role="alert"><p className="ng-alert-title">{err}</p></div>}
      {confirm}
      {s.doc ? <Canvas id="workbench">{cards(s)}</Canvas> : <p className="ng-empty">Drop a .wmconfig.json, .wmlayouts.json or .wmtheme.json file here, or select Open file.</p>}
    </main>
  </div>;
}
