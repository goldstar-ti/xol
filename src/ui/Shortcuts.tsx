// file: src/ui/Shortcuts.tsx
// The keyboard shortcut sheet. Its rows come from the table in src/lib/shortcuts.ts.
import { useEffect, useRef } from 'react';
import { SHORTCUTS } from '../lib/shortcuts';
import { Row } from './wb';

export function Shortcuts({ open, onClose }: { open: boolean; onClose(): void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (d && open !== d.open) open ? d.showModal() : d.close(); }, [open]);
  return <dialog ref={dlg} className="wb-dialog" aria-label="Keyboard shortcuts" onClose={onClose}>
    {open && <div>
      <div className="wb-dialog-head"><h2>Keyboard shortcuts</h2></div>
      <p>Single keys work when the cursor is not in a text box. Ctrl with the mouse wheel zooms too.</p>
      {SHORTCUTS.map(s => <Row key={s.id} label={s.title}><kbd className="xo-kbd">{s.keys}</kbd></Row>)}
      <div className="wb-dialog-actions"><button type="button" className="wb-btn wb-btn-primary" onClick={onClose}>Close</button></div></div>}
  </dialog>;
}
