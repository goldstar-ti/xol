// The last step: how far to apply. Only the fields the wizard changed on the key are copied, and each change of mind is rewritten from the key as it started.
import { useEffect, useMemo, useRef } from 'react';
import { create } from 'zustand';
import { changedFields, copyFields, keyAt, MODES, spread, type Hit, type Mode } from '../../../lib/spread';
import { useRun } from '../../../lib/wizardrun';
import type { Key } from '../../../lib/types';
import { Board } from './Board';
import { NoKey, useTarget } from './useTarget';

type S = { mode: Mode; picks: string[]; hits: Hit[] };
const fresh: S = { mode: 'one', picks: [], hits: [] };
export const useSpread = create<S>(() => fresh);
export const resetSpread = () => useSpread.setState(fresh);
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export function Spread() {
  const { s, key, a, layout, li } = useTarget(), { mode, picks } = useSpread(), live = useRun(r => r.live), begun = useRun(r => r.start?.layouts[li]), json = JSON.stringify(key);
  const hits = useMemo(() => layout && key ? spread(layout, s.layer, a, mode, picks, begun) : [], [layout, s.layer, a, mode, picks, key, begun]);
  const apply = useRef(() => {});
  useEffect(() => { apply.current = () => {
    const { start } = useRun.getState(), now = layout && key;
    if (!start || !now || live) return;
    const fields = changedFields(keyAt(start.layouts[li].layers[s.layer], a), key), here = (h: Hit) => h.layer === s.layer && h.a === a;
    const all = [...useSpread.getState().hits, ...hits].filter((h, n, l) => !here(h) && l.findIndex(x => x.layer === h.layer && x.a === h.a) === n);
    const want = (h: Hit): Key => { const k = clone(keyAt(start.layouts[li].layers[h.layer], h.a)!); if (hits.some(x => x.layer === h.layer && x.a === h.a)) copyFields(k, key, fields); return k; };
    const stale = all.filter(h => changedFields(keyAt(layout.layers[h.layer], h.a), want(h)).length);
    if (stale.length) s.edit(d => stale.forEach(h => { const dst = keyAt(d.layouts[li].layers[h.layer], h.a)!, w = want(h); copyFields(dst, w, changedFields(dst, w)); }));
    useSpread.setState({ hits });
  }; });
  useEffect(() => apply.current(), [hits, json, live]);
  if (!key || !layout) return <NoKey />;
  const lit = hits.filter(h => h.layer === s.layer).map(h => h.a), other = hits.length - lit.length;
  return <>
    <div className="xo-wiz-modes" role="group" aria-label="Apply to">{MODES.map(m =>
      <button key={m.id} className="wb-btn" aria-pressed={m.id === mode} onClick={() => useSpread.setState({ mode: m.id })}>{m.text}</button>)}</div>
    <p className="wb-intro" role="status">{hits.length === 1 ? '1 key will change.' : `${hits.length} keys will change.`}{other > 0 && ` ${other} of them ${other === 1 ? 'is' : 'are'} on other layers.`}
      {mode === 'pick' ? ' Click a key to add it, and click it again to remove it.' : ' The lit keys are the ones that change.'}</p>
    <Board sel={lit} add={mode === 'pick'} zoom={2} onSel={sel => mode === 'pick' && useSpread.setState({ picks: sel.filter(x => x !== a) })} />
  </>;
}
