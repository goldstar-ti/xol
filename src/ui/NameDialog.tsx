import { useEffect, useRef, useState } from 'react';

type Props = { file: string; open: boolean; onSave(name: string): void; onClose(): void };

export function NameDialog({ file, open, onSave, onClose }: Props) {
  const dlg = useRef<HTMLDialogElement>(null), [name, setName] = useState(file);
  useEffect(() => { const d = dlg.current; if (d && open !== d.open) open ? d.showModal() : d.close(); }, [open]);
  const done = () => { if (name.trim()) { onSave(name.trim()); onClose(); } };
  return <dialog ref={dlg} className="ng-dialog" onClose={onClose}>
    {open && <form onSubmit={e => { e.preventDefault(); done(); }}>
      <div className="ng-dialog-head"><h2>Rename file</h2></div>
      <p>This name is used the next time you save. It does not change the document.</p>
      <input className="ng-input" aria-label="File name" autoFocus value={name} onChange={e => setName(e.target.value)} />
      <div className="ng-dialog-actions">
        <button type="button" className="ng-btn ng-btn-quiet" onClick={onClose}>Cancel</button>
        <button type="submit" className="ng-btn ng-btn-primary" disabled={!name.trim()}>Save name</button></div></form>}
  </dialog>;
}
