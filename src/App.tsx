// file: src/App.tsx
import { useEffect, useRef, useState } from 'react';
import { parse, saveFile, stamp } from './lib/io';
import { clearRename, discardSaved, hasUnsaved, isSession, loadSaved, markSaved, mayLeave, rename, resume, saveDoc, snapshot, startAutosave, type Session } from './lib/session';
import { hooks, listen } from './lib/shortcuts';
import { useStore } from './lib/store';
import type { Doc } from './lib/types';
import { Canvas } from './ui/Canvas';
import { useConfirm } from './ui/Confirm';
import { HelpDock } from './ui/help/HelpDock';
import { HelpLayer } from './ui/help/HelpLayer';
import { HeaderBar, MODES } from './ui/HeaderBar';
import { cards } from './ui/registry';
import { WizardStage } from './ui/wizard/WizardStage';
import { Wizards } from './ui/wizard/Wizards';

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
  useEffect(listen, []);
  useEffect(() => { hooks.theme = () => setMode(m => { const k = Object.keys(MODES); return k[(k.indexOf(m) + 1) % k.length]; }); }, []);
  useEffect(() => { hooks.save = () => { if (s.doc) save(s.doc.kind); }; });

  return <div className="xo-app" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
    <main className="xo-shell">
      <input ref={input} type="file" accept=".json" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; open(f); }} />
      <HeaderBar onOpen={() => input.current!.click()} onSave={save} onSaveSession={saveSession} onRename={rename} mode={mode} setMode={setMode} />
      {offer && <div className="wb-alert xo-notice" role="alert"><p className="wb-alert-title">You have an unsaved session from {offer.file}.</p>
        <div className="xo-cluster">
          <button className="wb-btn wb-btn-primary" onClick={() => { resume(offer); setOffer(undefined); }}>Resume</button>
          <button className="wb-btn" onClick={() => { discardSaved().catch(() => {}); setOffer(undefined); }}>Discard</button></div></div>}
      {err && <div className="wb-alert wb-alert-error xo-notice" role="alert"><p className="wb-alert-title">{err}</p></div>}
      {confirm}
      <Wizards /><WizardStage />
      <HelpDock>{s.doc ? <Canvas id="workbench">{cards(s)}</Canvas> : <p className="wb-empty">Drop a .wmconfig.json, .wmlayouts.json or .wmtheme.json file here, or select Open file.</p>}</HelpDock>
    </main>
    <HelpLayer />
  </div>;
}
