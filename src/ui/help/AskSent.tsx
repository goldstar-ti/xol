// "What was sent": the exact request bodies of one answer, pretty-printed, as they went to api.anthropic.com. The key travels in a header and is not part of a body.
import { useEffect, useRef } from 'react';

export function AskSent({ sent, onClose }: { sent: unknown[] | null; onClose(): void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (d && !!sent !== d.open) sent ? d.showModal() : d.close(); }, [sent]);
  return <dialog ref={dlg} className="wb-dialog xo-ask-sent" aria-label="What was sent" onClose={onClose}>
    {sent && <div>
      <div className="wb-dialog-head"><h2>What was sent</h2></div>
      <p>Each request XOL made for this answer, exactly as it was sent. The API key goes in a request header and is not shown.</p>
      {sent.map((b, i) => <details key={i} open={i === sent.length - 1}><summary>Request {i + 1} of {sent.length}</summary><pre className="xo-ask-json">{JSON.stringify(b, null, 2)}</pre></details>)}
      <div className="wb-dialog-actions"><button type="button" className="wb-btn" autoFocus onClick={onClose}>Close</button></div></div>}
  </dialog>;
}
