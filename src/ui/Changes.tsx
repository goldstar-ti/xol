import { useEffect, useRef, useState } from 'react';
import { diff } from '../lib/io';
import { useStore } from '../lib/store';

const at = (o: any, parts: string[]) => parts.reduce((x, k) => x?.[k], o);

export function Changes() {
  const s = useStore(), [asking, setAsking] = useState(false), [name, setName] = useState(''), dlg = useRef<HTMLDialogElement>(null);
  const groups = new Map<string, number>();
  for (const c of diff(s.base, s.doc)) { const g = c.path.split('.').slice(0, 3).join('.'); groups.set(g, (groups.get(g) ?? 0) + 1); }
  useEffect(() => { const d = dlg.current; if (d && asking !== d.open) asking ? d.showModal() : d.close(); }, [asking]);
  const revert = (g: string) => s.edit(d => {
    const parts = g.split('.'), last = parts.pop()!, parent = at(d, parts), was = at(s.base, [...parts, last]);
    if (was === undefined) delete parent[last]; else parent[last] = was;
  });
  const keep = () => { if (name.trim()) s.keep(name.trim()); setName(''); setAsking(false); };
  return <div className="xo-split">
    <section><h2>{groups.size.toLocaleString()} changed areas since you opened {s.file}</h2>
      {groups.size === 0 && <p className="ng-empty">Nothing has changed yet. Edit a layout, theme or setting to see it here.</p>}
      {[...groups].map(([g, n]) => <div key={g} className="xo-row"><code>{g}</code><span>{n.toLocaleString()} {n === 1 ? 'change' : 'changes'}</span>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => revert(g)}>Revert</button></div>)}</section>
    <aside className="xo-pane"><h2>Versions</h2>
      <button className="ng-btn ng-btn-sm" onClick={() => setAsking(true)}>Keep version</button>
      {s.versions.map((v, i) => <div key={v.at} className="xo-row">
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => s.restore(i)}>{v.name}</button><span>{new Date(v.at).toLocaleString('en-AU')}</span>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => s.set({ versions: s.versions.filter((_, j) => j !== i) })}>Delete</button></div>)}</aside>
    <dialog ref={dlg} className="ng-dialog" onClose={() => setAsking(false)}>
      <form onSubmit={e => { e.preventDefault(); keep(); }}>
        <div className="ng-dialog-head"><h2>Keep version</h2></div>
        <label className="ng-field">Version name<input className="ng-input" autoFocus value={name} onChange={e => setName(e.target.value)} /></label>
        <div className="ng-dialog-actions">
          <button type="button" className="ng-btn" onClick={() => setAsking(false)}>Cancel</button>
          <button type="submit" className="ng-btn ng-btn-primary" disabled={!name.trim()}>Keep version</button></div>
      </form></dialog>
  </div>;
}
