// Popover that sets how new layout names are built, with a live preview.
import { useState } from 'react';
import { PARTS, buildName, saveNameOpts, type NameOpts, type Part } from '../lib/names';
import type { Layout } from '../lib/types';

type Props = { layout: Layout | null; taken: string[]; opts: NameOpts; onOpts(o: NameOpts): void };

export function NameBuilder({ layout, taken, opts, onOpts }: Props) {
  const [open, setOpen] = useState(false);
  const set = (p: Partial<NameOpts>) => { const o = { ...opts, ...p }; saveNameOpts(o); onOpts(o); };
  const toggle = (p: Part) => set({ parts: opts.parts.includes(p) ? opts.parts.filter(x => x !== p) : [...opts.parts, p] });
  const shift = (i: number, d: -1 | 1) => { const ps = [...opts.parts];[ps[i], ps[i + d]] = [ps[i + d], ps[i]]; set({ parts: ps }); };
  const preview = open ? [0, 1, 2].map(() => buildName(layout, opts, taken)) : [];
  return <div className="xo-block">
    <button className="ng-btn ng-btn-quiet ng-btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>Name options</button>
    {open && <div className="xo-block" role="dialog" aria-label="Name options">
      <label className="xo-field"><span>Prefix</span><input className="ng-input" value={opts.prefix} onChange={e => set({ prefix: e.target.value })} /></label>
      <div className="xo-cluster">{PARTS.map(p => <button key={p} className="ng-chip" aria-pressed={opts.parts.includes(p)} onClick={() => toggle(p)}>{p}</button>)}</div>
      <div className="xo-list">{opts.parts.map((p, i) => <div key={p} className="xo-row"><span>{p}</span><div className="xo-equal">
        <button className="ng-btn ng-btn-quiet ng-btn-sm" disabled={!i} aria-label={`Move ${p} earlier`} onClick={() => shift(i, -1)}>Up</button>
        <button className="ng-btn ng-btn-quiet ng-btn-sm" disabled={i === opts.parts.length - 1} aria-label={`Move ${p} later`} onClick={() => shift(i, 1)}>Down</button></div></div>)}</div>
      <label className="xo-field"><span>Separator</span><select className="ng-select" value={opts.sep} onChange={e => set({ sep: e.target.value })}>
        {['-', '_', '.', ' ', ''].map(s => <option key={s} value={s}>{s === ' ' ? 'Space' : s || 'None'}</option>)}</select></label>
      <label className="xo-field"><span>Case</span><select className="ng-select" value={opts.case} onChange={e => set({ case: e.target.value as NameOpts['case'] })}>
        <option value="lower">Lower case</option><option value="title">Title case</option><option value="keep">Keep as typed</option></select></label>
      <label className="xo-field"><span>Words</span><select className="ng-select" value={opts.words} onChange={e => set({ words: +e.target.value as 1 | 2 })}>
        <option value={1}>1 word</option><option value={2}>2 words</option></select></label>
      <p>Preview: {preview.join(', ')}</p>
    </div>}
  </div>;
}
