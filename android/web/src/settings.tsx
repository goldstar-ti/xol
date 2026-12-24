import { useMemo, useState } from 'react';
import { bridge } from './bridge';
import { Btn, Icon, Slider } from './bits';
import { RANGE, ROWS, type Row } from './core/doc';
import { useStore } from './core/store';
import { put, toast } from './state';

const GROUPS = ['Appearance', 'Layout & size', 'Key press', 'Typing', 'Emoji', 'Clipboard', 'Languages & layouts', 'Voice typing', 'Privacy', 'Tools'];
const START = ['long_press_delay', 'key_popup', 'key_sound', 'auto_capitalize', 'autocorrect', 'bold_key_labels'];
const goto = (r: Row) => { const why = bridge.link(r.r ?? ''); if (why) toast(why === 'web' ? `In the app this opens ${r.n} in WM Keyboard.` : why); };
function Item({ r }: { r: Row }) {
  const s = useStore(), v = s.doc!.settings[r.k]?.value, g = RANGE[r.k];
  return <li><div className="s-top"><div><b>{r.n}</b>{r.p.length > 0 && <small>{r.p.join(' › ')}</small>}</div>
    {r.t === 'b' ? <div className="onoff" role="group" aria-label={r.n}><button aria-pressed={v === true} onClick={() => put(r.k, 'boolean', true)}>On</button><button aria-pressed={v === false} onClick={() => put(r.k, 'boolean', false)}>Off</button></div>
      : r.t === 'open' ? <Btn small icon="open" onClick={() => goto(r)}>Open</Btn> : null}</div>
    {r.d && <p>{r.d}</p>}
    {r.t === 'n' && g && <Slider name="" min={g.min ?? 0} max={g.max ?? 100} step={g.step} unit={g.unit} value={typeof v === 'number' ? v : g.def ?? g.min ?? 0} onChange={x => put(r.k, r.y, x)} begin={s.beginDrag} end={s.endDrag} />}
    {r.t === 'b' && v === undefined && <small>Left on WM Keyboard's own choice</small>}</li>;
}
export function SettingsPanel() {
  const [q, setQ] = useState(''), [g, setG] = useState(''), w = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = useMemo(() => {
    if (w.length) { const score = (r: Row) => (w.every(x => r.n.toLowerCase().includes(x)) ? 0 : 1); return ROWS.filter(r => { const h = `${r.n} ${r.d ?? ''} ${r.p.join(' ')}`.toLowerCase(); return w.every(x => h.includes(x)); }).sort((a, b) => score(a) - score(b)); }
    if (g) return ROWS.filter(r => r.p[0] === g);
    return START.map(k => ROWS.find(r => r.k === k)).filter((r): r is Row => !!r);
  }, [q, g]);
  return <div className="panel">
    <label className="find"><Icon id="search" /><input id="find" type="search" placeholder={`Search ${ROWS.length.toLocaleString('en-AU')} settings`} value={q} onChange={e => setQ(e.target.value)} autoCapitalize="off" autoComplete="off" /></label>
    {!w.length && <div className="parts">{GROUPS.map(x => <button key={x} aria-pressed={x === g} onClick={() => setG(x === g ? '' : x)}>{x}</button>)}</div>}
    <ul className="settings">{rows.slice(0, 60).map(r => <Item key={r.k} r={r} />)}</ul>
    {rows.length > 60 && <p className="hint">{rows.length - 60} more. Search to narrow it down.</p>}{!rows.length && <p className="hint">Nothing matches. Try another word.</p>}
  </div>;
}
