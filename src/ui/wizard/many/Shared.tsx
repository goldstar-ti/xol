// Fields set once for every selected key: those where the keys already agree, and any other field chosen here.
import * as ops from '../../../lib/ops';
import { agree } from '../../../lib/keyedit';
import { cur, useStore } from '../../../lib/store';
import { KEY_FIELDS } from '../../../schema/key.fields';
import { Field, label } from '../../Field';
import { useMany } from './useMany';

const FIELDS = KEY_FIELDS.filter(f => f.t !== 'json');

export function Shared() {
  const s = useStore(), { layer, li } = cur(s), chosen = useMany(m => m.chosen), keys = layer ? ops.pick(layer, s.sel) : [];
  if (keys.length < 2) return <p className="wb-empty">Fewer than two keys are selected. Select Cancel, pick two or more keys on the keyboard, then start this wizard again.</p>;
  const same = (k: string) => agree(keys, x => x[k]), shown = FIELDS.filter(f => same(f.k) || chosen.includes(f.k)), rest = FIELDS.filter(f => !shown.includes(f));
  return <section className="xo-wiz-step">
    <p className="wb-intro">A change here is written to all {keys.length} selected keys. A field that says Mixed is different on each key until you set it.</p>
    <div className="xo-wiz-fields">{shown.map(f => <Field row key={f.k} f={f} value={same(f.k) ? keys[0][f.k] : undefined} mixed={!same(f.k)}
      onChange={v => { if (v != null || f.nullable) s.edit(d => ops.patch(d.layouts[li].layers[s.layer], s.sel, { [f.k]: v })); }} />)}</div>
    {rest.length > 0 && <select className="wb-input" aria-label="Set another field on all keys" value="" onChange={e => useMany.setState({ chosen: [...chosen, e.target.value] })}>
      <option value="" disabled>Set another field on all keys</option>{rest.map(f => <option key={f.k} value={f.k}>{label(f.k)}</option>)}</select>}
  </section>;
}
