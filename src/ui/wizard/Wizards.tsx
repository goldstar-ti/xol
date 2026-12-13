import { useEffect, useRef, useState } from 'react';
import { hooks } from '../../lib/shortcuts';
import { useStore } from '../../lib/store';
import { WIZARDS } from '../../lib/wizard';
import { useRun } from '../../lib/wizardrun';
import { DEMO } from './demo';

export const wizards = () => [...WIZARDS, ...(typeof location !== 'undefined' && /[?&]wizarddemo\b/.test(location.search) ? [DEMO] : [])];

export function Wizards() {
  const [open, setOpen] = useState(false), dlg = useRef<HTMLDialogElement>(null), has = useStore(s => !!s.doc), list = wizards();
  useEffect(() => { hooks.wizards = () => { if (!useRun.getState().wizard) setOpen(true); }; }, []);
  useEffect(() => { const d = dlg.current; if (d && open !== d.open) open ? d.showModal() : d.close(); }, [open]);
  return <dialog ref={dlg} className="wb-dialog" onClose={() => setOpen(false)}>
    {open && <div>
      <div className="wb-dialog-head"><h2>Wizards</h2></div>
      {!has && <p>Open a file first, then choose a wizard.</p>}
      {has && !list.length && <p>No wizards are written yet. Check back after the next update.</p>}
      {has && list.map(w => <button key={w.id} className="wb-btn" onClick={() => { setOpen(false); useRun.getState().begin(w); }}>Start {w.title}</button>)}
      <div className="wb-dialog-actions"><button className="wb-btn" autoFocus onClick={() => setOpen(false)}>Close</button></div></div>}
  </dialog>;
}
