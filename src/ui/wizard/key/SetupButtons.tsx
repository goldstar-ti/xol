// On Selected keys with one key picked: start the wizard on it, or copy just that key as an example.
import { useRef, useState } from 'react';
import { exampleText } from '../../../lib/example';
import { useRun } from '../../../lib/wizardrun';
import { keyAt } from '../../../lib/spread';
import { cur, useStore } from '../../../lib/store';
import { TryKey } from '../TryKey';
import { resetSpread } from './Spread';
import { startMany } from '../many/setupMany';
import { SETUP_KEY } from './setupKey';

export function SetupButtons() {
  const s = useStore(), { layer } = cur(s), key = layer && keyAt(layer, s.sel[0]), [text, setText] = useState<string | null>(null), [done, setDone] = useState<boolean | null>(null), dlg = useRef<HTMLDialogElement>(null), tryDlg = useRef<HTMLDialogElement>(null), [trying, setTrying] = useState(false);
  if (!key) return null;
  if (s.sel.length >= 2) return <button className="wb-btn" onClick={startMany}>Set up these keys</button>;
  const open = () => { setText(exampleText(key)); setDone(null); queueMicrotask(() => dlg.current?.showModal()); };
  return <div className="xo-cluster">
    <button className="wb-btn" onClick={() => { resetSpread(); useRun.getState().begin(SETUP_KEY); }}>Set up this key</button>
    <button className="wb-btn" onClick={open}>Copy this key as an example</button>
    <button className="wb-btn" onClick={() => { setTrying(true); queueMicrotask(() => tryDlg.current?.showModal()); }}>Try this key</button>
    <dialog ref={tryDlg} className="wb-dialog" aria-label="Try this key" onClose={() => setTrying(false)}>
      {trying && <div>
        <div className="wb-dialog-head"><h2>Try this key</h2></div>
        <TryKey />
        <div className="wb-dialog-actions"><button className="wb-btn" autoFocus onClick={() => tryDlg.current?.close()}>Close</button></div></div>}
    </dialog>
    <dialog ref={dlg} className="wb-dialog" onClose={() => setText(null)}>
      {text !== null && <div>
        <div className="wb-dialog-head"><h2>Copy this key as an example</h2></div>
        <p>This is every field of this one key and nothing else from your file. Check it holds nothing private, then copy it and save it as fixtures/public/example.key.json.</p>
        <pre className="xo-wiz-json" tabIndex={0}>{text}</pre>
        {done !== null && <p role="status">{done ? 'Copied. Paste it into the file.' : 'Copying was blocked. Select the text above and copy it by hand.'}</p>}
        <div className="wb-dialog-actions">
          <button className="wb-btn" onClick={() => dlg.current?.close()}>Cancel</button>
          <button className="wb-btn wb-btn-primary" autoFocus onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true), () => setDone(false))}>Copy to clipboard</button></div></div>}
    </dialog>
  </div>;
}
