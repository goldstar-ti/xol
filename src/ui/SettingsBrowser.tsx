// The All settings card: every catalogue setting in the Workbench look, with group chips, a filter, favourites and changed only.
import { useEffect, useMemo, useState } from 'react';
import catalog from '../schema/settings.catalog.json';
import { useCanvas } from '../lib/canvas';
import { classes } from '../lib/helpfallback';
import { useHelp } from '../lib/helpstate';
import { SECRET, usePersonal } from '../lib/personal';
import { invalid, write } from '../lib/preview';
import { useStore } from '../lib/store';
import type { Field as F } from '../lib/types';
import { useView } from '../lib/view';
import { label } from './Field';
import type { Entry } from './registry';
import { SettingRow, type Setting } from './SettingRow';
import { Head } from './wb';

const ROWS = catalog as Setting[], HELP = 'https://wmkeyboard.pages.dev/reference/settings/', FAV = 'xol-fav-settings', CAP = 150;
const HIDDEN = new Set(['custom_layouts', 'custom_themes']);
// The command bar never finds a secret setting; the browser lists it masked and read-only.
export const findSettings = (q: string, secrets = false) => ROWS.filter(r => !HIDDEN.has(r.k) && (secrets || !SECRET.test(r.k)) && r.k.includes(q.toLowerCase().replace(/ /g, '_')));
const CONTROL: Record<string, F['t']> = { boolean: 'bool', int: 'int', long: 'int', float: 'float', string: 'text', stringSet: 'json' };
export const loadFavs = (): string[] => { try { const v = JSON.parse(localStorage.getItem(FAV) ?? '[]'); return Array.isArray(v) && v.every(x => typeof x === 'string') ? v : []; } catch { return []; } };

export function SettingsBrowser({ entries }: { entries: Entry[] }) {
  const s = useStore(), q = useView(v => v.find), setFind = useView(v => v.set), [by, setBy] = useState<'g' | 'p'>('g'), [open, setOpen] = useState('Look');
  const show = usePersonal(p => p.show), [changed, setChanged] = useState(false), [onlyFav, setOnlyFav] = useState(false), [favs, setFavs] = useState(loadFavs);
  const internal = useHelp(h => h.internal), setInternal = useHelp(h => h.setInternal), [inner, setInner] = useState<Set<string>>();
  useEffect(() => { void classes().then(setInner, () => undefined); }, []);
  const set = s.doc?.settings, base = s.base?.settings;    // the objects themselves, so the memo below survives a render
  const owner = useMemo(() => { const m = new Map<string, Entry>(); for (const e of entries) for (const k of e.fields ?? []) if (!m.has(k)) m.set(k, e); return m; }, [entries]);
  const rows = useMemo(() => findSettings(q, true).filter(r => (internal || !inner?.has(r.k)) && (!changed || set?.[r.k] !== base?.[r.k]) && (!onlyFav || favs.includes(r.k))), [q, changed, onlyFav, favs, set, base, internal, inner]);
  if (s.doc?.kind !== 'config') return <p className="wb-empty">Open a .wmconfig.json backup to browse settings.</p>;
  const doc = s.doc, grp = (r: Setting) => r[by] || 'Other', groups = [...new Set(rows.map(grp))].sort(), filtering = !!q || changed || onlyFav;
  const group = groups.includes(open) ? open : groups[0], list = filtering ? rows : rows.filter(r => grp(r) === group), shown = list.slice(0, CAP);
  const toggleFav = (k: string) => { const next = favs.includes(k) ? favs.filter(x => x !== k) : [...favs, k]; localStorage.setItem(FAV, JSON.stringify(next)); setFavs(next); };
  const reveal = (e: Entry) => {
    useCanvas.getState().show(e.id);
    setTimeout(() => [...document.querySelectorAll<HTMLElement>('.xo-widget')].find(w => w.querySelector(':scope > header h2')?.textContent === (e.heading?.(useStore.getState()) ?? e.title))?.scrollIntoView({ block: 'center', inline: 'center' }), 60);
  };

  return <div className="xo-bleed">
    <div className="xo-block xo-inset">
      <p className="wb-intro">Every setting is listed here. A small square after a name means a preview widget owns it: select the name to open that widget.</p>
      <div className="xo-cluster">
        <input className="wb-text" type="search" aria-label="Filter settings" placeholder="Filter settings" value={q} onChange={e => setFind({ find: e.target.value })} />
        <button className="wb-btn" aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}>Favourites</button>
        <button className="wb-btn" aria-pressed={changed} onClick={() => setChanged(!changed)}>Changed only</button>
        <button className="wb-btn" aria-pressed={internal} onClick={() => setInternal(!internal)}>Show internal settings</button>
        <button className="wb-btn" aria-pressed={by === 'p'} onClick={() => setBy(by === 'g' ? 'p' : 'g')}>By app screen</button>
      </div>
      <div className="wb-seg" role="group" aria-label="Setting groups">
        {groups.map(g => <button key={g} aria-pressed={g === group && !filtering} onClick={() => { setOpen(g); setFind({ find: '' }); setChanged(false); setOnlyFav(false); }}>
          {label(g)}<small>{rows.filter(r => grp(r) === g).length}</small></button>)}
      </div>
    </div>
    <section className="xo-scroll">
      <Head title={filtering ? 'Matching settings' : label(group ?? 'Other')} note={`${list.length.toLocaleString()}${shown.length < list.length ? ` · ${shown.length} shown` : ''}`} />
      {shown.map(r => <SettingRow key={r.k} r={r} f={{ k: r.k, t: CONTROL[r.t], g: r.g, nullable: true }} value={set?.[r.k]?.value} help={HELP} secret={SECRET.test(r.k) ? (show ? 'show' : 'hide') : undefined}
        owner={(o => o && o.when(doc) ? o : undefined)(owner.get(r.k))} fav={favs.includes(r.k)} onFav={() => toggleFav(r.k)} onOpen={reveal}
        onChange={v => { const why = invalid(r.k, v); if (why) return why; s.edit(d => write(d, r.k, v)); }} />)}
      {!shown.length && <p className="wb-empty">No settings match. Clear the filter, or turn off Changed only and Favourites.</p>}
    </section>
  </div>;
}
