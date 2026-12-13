// Choose a shape for the selected keys. It is written now; what differs per key is left empty for the grid.
import * as ops from '../../../lib/ops';
import { applyPattern, PATTERNS, toFill } from '../../../lib/patterns';
import { cur, useStore } from '../../../lib/store';
import { useMany } from './useMany';

export function Pattern() {
  const s = useStore(), { layer, li } = cur(s), id = useMany(m => m.pattern), p = PATTERNS.find(x => x.id === id);
  if (!layer || ops.pick(layer, s.sel).length < 2) return <p className="wb-empty">Fewer than two keys are selected. Select Cancel, pick two or more keys on the keyboard, then start this wizard again.</p>;
  const left = p ? toFill(layer, s.sel, p).length : 0;
  return <section className="xo-wiz-step">
    <p className="wb-intro">Choose a pattern. Every selected key gets its shape now, and the part that differs is left for the grid.</p>
    <div className="xo-wiz-modes" role="group" aria-label="Pattern">{PATTERNS.map(x =>
      <button key={x.id} className="wb-btn" aria-pressed={x.id === id} onClick={() => { s.edit(d => applyPattern(d.layouts[li].layers[s.layer], s.sel, x)); useMany.setState({ pattern: x.id }); }}>{x.text}</button>)}</div>
    {p && <p className="wb-intro" role="status">{left === 0 ? 'Every key has its part filled.' : `${left} ${left === 1 ? 'key is' : 'keys are'} to fill. Select Next to fill ${left === 1 ? 'it' : 'them'} in the grid.`}</p>}
  </section>;
}
