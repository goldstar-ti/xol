import { useEffect, useRef, useState, type ReactNode } from 'react';

export type Choice = 'save' | 'skip' | 'cancel';
type Ask = { title: string; message: string; save: string; skip?: string };

export function useConfirm(): [ReactNode, (a: Ask) => Promise<Choice>] {
  const [ask, setAsk] = useState<Ask>(), done = useRef<((c: Choice) => void) | undefined>(undefined), dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (d && !!ask !== d.open) ask ? d.showModal() : d.close(); }, [ask]);
  const choose = (c: Choice) => { done.current?.(c); done.current = undefined; setAsk(undefined); };
  const node = <dialog ref={dlg} className="ng-dialog" onClose={() => choose('cancel')}>
    {ask && <div>
      <div className="ng-dialog-head"><h2>{ask.title}</h2></div>
      <p>{ask.message}</p>
      <div className="ng-dialog-actions">
        <button className="ng-btn ng-btn-quiet" onClick={() => choose('cancel')}>Cancel</button>
        {ask.skip && <button className="ng-btn ng-btn-quiet" onClick={() => choose('skip')}>{ask.skip}</button>}
        <button className="ng-btn ng-btn-primary" autoFocus onClick={() => choose('save')}>{ask.save}</button></div></div>}
  </dialog>;
  return [node, a => new Promise(ok => { done.current = ok; setAsk(a); })];
}
