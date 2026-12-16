import { useEffect, useRef, useState } from 'react';
import { hooks } from '../../lib/shortcuts';
import { openManual } from '../../lib/showme';
import { useStore } from '../../lib/store';
import { useRun } from '../../lib/wizardrun';
import { KeyPicker } from './key/KeyPicker';
import { SETUP_KEY } from './key/setupKey';
import { wizards } from './list';
import { SETUP_MANY, startMany } from './many/setupMany';
import { BUILD_THEME } from './theme/buildTheme';

export function Wizards() {
  const [open, setOpen] = useState(false), [pick, setPick] = useState(false), dlg = useRef<HTMLDialogElement>(null), has = useStore(s => !!s.doc), themed = useStore(s => !!s.doc?.themes.length), several = useStore(s => s.sel.length >= 2), list = wizards();
  useEffect(() => { hooks.wizards = () => { if (!useRun.getState().wizard) setOpen(true); }; hooks.manual = openManual; }, []);
  useEffect(() => { const d = dlg.current; if (d && open !== d.open) open ? d.showModal() : d.close(); }, [open]);
  return <dialog ref={dlg} className="wb-dialog" onClose={() => { setOpen(false); setPick(false); }}>
    {open && pick && <div><KeyPicker onStart={() => { setPick(false); setOpen(false); }} /><div className="wb-dialog-actions"><button className="wb-btn" onClick={() => setPick(false)}>Back to the list</button></div></div>}
    {open && !pick && <div>
      <div className="wb-dialog-head"><h2>Wizards</h2></div>
      {!has && <p>Open a file first, then choose a wizard.</p>}
      {has && !list.length && <p>No wizards are written yet. Check back after the next update.</p>}
      {has && list.map(w => <button key={w.id} className="wb-btn" disabled={(w === SETUP_MANY && !several) || (w === BUILD_THEME && !themed)} onClick={() => w === SETUP_KEY ? setPick(true) : (setOpen(false), w === SETUP_MANY ? startMany() : useRun.getState().begin(w))}>Start {w.title}</button>)}
      {has && !themed && <p className="wb-note">Open a theme file or a backup with a theme to build a theme.</p>}
      {has && !several && <p className="wb-note">To start Set up several keys, close this list, select two or more keys on the keyboard, then open the wizards again.</p>}
      <div className="wb-dialog-actions"><button className="wb-btn" autoFocus onClick={() => setOpen(false)}>Close</button></div></div>}
  </dialog>;
}
