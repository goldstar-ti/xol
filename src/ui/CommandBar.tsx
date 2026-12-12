// file: src/ui/CommandBar.tsx
// Finds a card, a setting or a key by name, shows it, scrolls to it and moves focus into it.
import { useEffect, useRef, useState } from 'react';
import { useCanvas } from '../lib/canvas';
import * as ops from '../lib/ops';
import { hooks, SHORTCUTS } from '../lib/shortcuts';
import { cur, useStore } from '../lib/store';
import { useView } from '../lib/view';
import { label } from './Field';
import { REGISTRY, titleOf, type Entry } from './registry';
import { findSettings } from './SettingsBrowser';

type Hit = { id: string; text: string; kind: string; go(): void };
const FOCUSABLE = '.xo-widget-body :is(input:not([type=hidden]), select, textarea, button, [tabindex])';

function land(e: Entry) {
  setTimeout(() => {
    const title = titleOf(e, useStore.getState());
    const el = [...document.querySelectorAll<HTMLElement>('.xo-widget')].find(w => w.querySelector(':scope > header h2')?.textContent === title);
    if (!el) return;
    el.scrollIntoView({ block: 'center', inline: 'center' });
    (el.querySelector<HTMLElement>(FOCUSABLE) ?? Object.assign(el, { tabIndex: -1 })).focus();
  }, 60);
}
const reveal = (id: string) => { const e = REGISTRY.find(x => x.id === id)!; useCanvas.getState().show(id); land(e); };

function find(q: string): Hit[] {
  const s = useStore.getState(), doc = s.doc, text = q.trim().toLowerCase();
  if (!text) return [];
  const actions = SHORTCUTS.filter(a => a.id !== 'redo-y' && a.title.toLowerCase().includes(text)).map(a => ({ id: a.id, text: a.title, kind: 'Action', go: a.run }));
  if (!doc) return actions;
  const widgets = REGISTRY.filter(e => e.when(doc) && titleOf(e, s).toLowerCase().includes(text))
    .map(e => ({ id: e.id, text: titleOf(e, s), kind: 'Widget', go: () => reveal(e.id) }));
  const settings = doc.kind !== 'config' ? [] : findSettings(text).slice(0, 8)
    .map(r => ({ id: r.k, text: label(r.k), kind: 'Setting', go: () => { useView.getState().set({ find: r.k }); reveal('settings'); } }));
  const layer = cur(s).layer, seen = new Set<string>();
  const keys = !layer ? [] : ops.order(layer).flatMap(a => {
    const name = ops.pick(layer, [a])[0]?.label;
    if (!name || seen.has(name) || !name.toLowerCase().includes(text)) return [];
    seen.add(name);
    return [{ id: a, text: name, kind: 'Key', go: () => { s.set({ sel: [a] }); reveal('keyboard'); } }];
  }).slice(0, 8);
  return [...widgets, ...settings, ...keys, ...actions];
}

export function CommandBar() {
  const [q, setQ] = useState(''), [open, setOpen] = useState(false), input = useRef<HTMLInputElement>(null);
  useStore(s => s.doc);
  const hits = open ? find(q) : [];
  useEffect(() => {
    hooks.find = () => { input.current?.focus(); input.current?.select(); };
  }, []);
  const pick = (h: Hit) => { h.go(); setQ(''); setOpen(false); };
  return <div className="xo-bar xo-command">
    <input ref={input} className="xo-find" type="search" aria-label="Command bar" placeholder="Find a key, a setting or a widget" value={q} role="combobox" aria-expanded={!!hits.length} aria-controls="xo-hits"
      onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
      onKeyDown={e => { if (e.key === 'Enter' && hits[0]) pick(hits[0]); if (e.key === 'Escape') { setQ(''); input.current?.blur(); } }} />
    <kbd className="xo-kbd">Ctrl K</kbd>
    {!!hits.length && <ul id="xo-hits" className="xo-results" role="listbox" onMouseDown={e => e.preventDefault()}>
      {hits.map(h => <li key={`${h.kind}${h.id}`}><button className="xo-item" role="option" aria-selected={false} onClick={() => pick(h)}><span>{h.text}</span><small>{h.kind}</small></button></li>)}
    </ul>}
  </div>;
}
