import { useEffect, useRef, useState } from 'react';
import { diff, type Change } from '../lib/io';
import { hasUnsaved, mayLeave } from '../lib/session';
import { useStore } from '../lib/store';
import { useConfirm } from './Confirm';
import { Icon } from './Icon';

const LIMIT = 200, show = (v: unknown) => { const t = v === undefined ? '(none)' : JSON.stringify(v); return t.length > 80 ? `${t.slice(0, 80)}...` : t; };
const at = (o: any, parts: string[]) => parts.reduce((x, k) => x?.[k], o);

export function Changes() {
  const s = useStore(), [confirm, ask] = useConfirm(), [err, setErr] = useState(''), [asking, setAsking] = useState(false), [name, setName] = useState(''), dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Record<string, number>>({}), groups = new Map<string, Change[]>();
  for (const c of diff(s.base, s.doc)) { const g = c.path.split('.').slice(0, 3).join('.'); groups.set(g, [...(groups.get(g) ?? []), c]); }
  useEffect(() => { const d = dlg.current; if (d && asking !== d.open) asking ? d.showModal() : d.close(); }, [asking]);
  const revert = (g: string) => s.edit(d => {
    const parts = g.split('.'), last = parts.pop()!, parent = at(d, parts), was = at(s.base, [...parts, last]);
    if (was === undefined) delete parent[last]; else parent[last] = was;
  });
  const switchTo = async (i: number) => {
    try {
      const lost = hasUnsaved() && !s.versions.some(v => v.doc === s.doc);
      if (lost && !await mayLeave(await ask({ title: 'Unsaved changes', message: `You have changes to ${s.file} that are not in a kept version. If you switch to ${s.versions[i].name} without saving, those changes will be lost.`, save: 'Save and switch', skip: 'Switch without saving' }))) return;
      s.restore(i); setErr('');
    } catch (e) { setErr(`${(e as Error).message} Try saving again.`); }
  };
  const keep = () => { if (name.trim()) s.keep(name.trim()); setName(''); setAsking(false); };
  return <div className="xo-split">
    <section><h2>{groups.size.toLocaleString()} changed areas since you opened {s.file}</h2>
      {groups.size === 0 && <p className="ng-empty">Nothing has changed yet. Edit a layout, theme or setting to see it here.</p>}
      {[...groups].map(([g, list]) => <div key={g}><div className="xo-row">
        <button className="ng-btn ng-btn-quiet ng-btn-sm" aria-expanded={g in open} onClick={() => setOpen(({ [g]: was, ...rest }) => was === undefined ? { ...rest, [g]: LIMIT } : rest)}><code>{g}</code></button>
        <span>{list.length.toLocaleString()} {list.length === 1 ? 'change' : 'changes'}</span>
        <button className="ng-icon-btn" title={`Revert ${g}`} aria-label={`Revert ${g}`} onClick={() => revert(g)}><Icon id="revert-icon" /></button></div>
        {g in open && <>{list.slice(0, open[g]).map(c => <div key={c.path} className="xo-detail"><code className="xo-code">{c.path}</code>: {show(c.a)} to {show(c.b)}</div>)}
          {list.length > open[g] && <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => setOpen({ ...open, [g]: open[g] + LIMIT })}>Show more</button>}</>}</div>)}</section>
    <aside className="xo-pane"><h2>Versions</h2>
      {err && <p className="ng-alert" role="alert">{err}</p>}
      <button className="ng-btn ng-btn-quiet" onClick={() => setAsking(true)}>Keep version</button>
      {!s.versions.length && <p className="ng-empty">There are no versions yet. Select Keep version to make one.</p>}
      <div className="xo-list">{s.versions.map((v, i) => <div key={v.at} className="xo-row">
        <span><strong>{v.name}</strong><br />{new Date(v.at).toLocaleString('en-AU')}</span>
        <div className="xo-equal"><button className="ng-btn ng-btn-quiet ng-btn-sm" aria-label={`Switch to ${v.name}`} onClick={() => switchTo(i)}>Switch</button>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" aria-label={`Delete ${v.name}`} onClick={() => s.set({ versions: s.versions.filter((_, j) => j !== i) })}>Delete</button></div></div>)}</div></aside>
    {confirm}
    <dialog ref={dlg} className="ng-dialog" onClose={() => setAsking(false)}>
      <form onSubmit={e => { e.preventDefault(); keep(); }}>
        <div className="ng-dialog-head"><h2>Keep version</h2></div>
        <label className="ng-field">Version name<input className="ng-input" autoFocus value={name} onChange={e => setName(e.target.value)} /></label>
        <div className="ng-dialog-actions">
          <button type="button" className="ng-btn ng-btn-quiet" onClick={() => setAsking(false)}>Cancel</button>
          <button type="submit" className="ng-btn ng-btn-primary" disabled={!name.trim()}>Keep version</button></div>
      </form></dialog>
  </div>;
}
