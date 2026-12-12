// file: src/ui/Rail.tsx
// The three rail cards: Outline, Widgets and Your data.
import { useMemo } from 'react';
import { useCanvas } from '../lib/canvas';
import * as ops from '../lib/ops';
import { sections, sizeText, usePersonal } from '../lib/personal';
import { useStore } from '../lib/store';
import { Changes } from './Changes';
import type { Entry } from './registry';
import { Head, IconBtn } from './wb';

export const GROUPS = ['Layout', 'Keys', 'Theme', 'Typing feel', 'Panels'];

export function Outline() {
  const s = useStore(), doc = s.doc;
  if (!doc) return null;
  return <div className="xo-outline">
    <section>
      <Head title="Layouts" note={String(doc.layouts.length)} />
      {doc.layouts.map(l => <button key={l.id} className="xo-item" aria-current={l.id === s.layoutId || undefined} onClick={() => s.set({ layoutId: l.id, layer: 'letters', sel: [] })}>
        <span>{l.name}</span><small>{ops.editable(l) ? `${Object.keys(l.layers).length} layers` : 'built in'}</small></button>)}
    </section>
    <section>
      <Head title="Themes" note={String(doc.themes.length)} />
      {doc.themes.map(t => <button key={t.id} className="xo-item" aria-current={t.id === s.themeId || undefined} onClick={() => s.set({ themeId: t.id })}>
        <span>{t.name}</span><small>{t.id === s.themeId ? 'active' : ''}</small></button>)}
    </section>
    <Changes />
  </div>;
}

export function Widgets({ entries }: { entries: Entry[] }) {
  const doc = useStore(s => s.doc), { hidden, show, hide } = useCanvas();
  if (!doc) return null;
  const mine = entries.filter(e => e.when(doc));
  return <div className="xo-outline">{GROUPS.map(g => {
    const list = mine.filter(e => e.group === g);
    return list.length > 0 && <section key={g}>
      <Head title={g} note={`${list.filter(e => !hidden.includes(e.id)).length} of ${list.length}`} />
      {list.map(e => { const off = hidden.includes(e.id); return <div key={e.id} className="xo-item"><span>{e.title}</span>
        <IconBtn bare icon={off ? 'eye-off' : 'eye'} label={off ? `Show ${e.title} on the canvas` : `Hide ${e.title} from the canvas`} onClick={() => off ? show(e.id) : hide(e.id)} /></div>; })}
    </section>;
  })}</div>;
}

const kb = (v: unknown) => `${(JSON.stringify(v).length / 1024).toFixed(1)} kB`;
export function YourData() {
  const doc = useStore(s => s.doc), settings = doc?.settings, themes = doc?.themes, layouts = doc?.layouts, { show, selected, set } = usePersonal();
  const rows = useMemo(() => [['Settings', settings], ['Themes', themes], ['Layouts', layouts]].map(([n, v]) => [n as string, kb(v ?? null)]), [settings, themes, layouts]);
  const personal = useMemo(() => doc ? sections(doc) : [], [doc]);
  if (!doc) return null;
  const open = (name: string) => { set({ selected: name }); useCanvas.getState().show('data-viewer'); };
  return <div className="xo-outline">
    <section>
      <Head title="Sections" note={String(rows.length)} />
      {rows.map(([n, size]) => <div key={n} className="xo-item"><span>{n}</span><small>{size}</small></div>)}
    </section>
    {!!personal.length && <section>
      <Head title="Personal data" note={show ? 'shown' : 'hidden'} />
      <label className="xo-item"><span>Show personal data</span><input className="wb-toggle" type="checkbox" aria-label="Show personal data" checked={show} onChange={e => set({ show: e.target.checked })} /></label>
      {personal.map(s => show
        ? <button key={s.name} className="xo-item" aria-current={s.name === selected || undefined} onClick={() => open(s.name)}><span>{s.name}</span><small>{s.count.toLocaleString()} · {sizeText(s.size)}</small></button>
        : <div key={s.name} className="xo-item"><span>{s.name}</span><small>{s.count.toLocaleString()} · {sizeText(s.size)}</small></div>)}
    </section>}
  </div>;
}
