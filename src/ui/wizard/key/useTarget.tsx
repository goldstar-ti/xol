// The one key the wizard is editing: the first selected key of the current layer, and the writes that change only it.
import * as ops from '../../../lib/ops';
import { keyAt } from '../../../lib/spread';
import { cur, useStore } from '../../../lib/store';
import type { Key, Layer, Obj } from '../../../lib/types';
import { BLANK_KEY, KEY_FIELDS } from '../../../schema/key.fields';
import { Field } from '../../Field';
import { skin } from '../../shapes';

export function useTarget() {
  const s = useStore(), { layout, layer, theme, li } = cur(s), a = s.sel[0], key = layer && a ? keyAt(layer, a) : undefined;
  const write = (fn: (l: Layer) => void) => s.edit(d => fn(d.layouts[li].layers[s.layer]));
  const sk = key && skin(key, theme, false);
  return {
    s, key, a, layout, layer, theme, li,
    patch: (p: Obj) => write(l => ops.patch(l, [a], p)), merge: (f: string, p: Obj) => write(l => ops.merge(l, [a], f, p)),
    shift: (fn: (k: Key) => Obj) => write(l => ops.pick(l, [a]).forEach(k => Object.assign(k, fn(k)))),
    look: { '--key-bg': sk?.background, '--key-fg': sk?.color } as React.CSSProperties,
  };
}

export const NoKey = () => <p className="wb-empty">No key is picked. Select Cancel, pick one key on the keyboard, then start this wizard again.</p>;

export function KeyFields({ names }: { names: string[] }) {
  const { key, patch } = useTarget();
  if (!key) return <NoKey />;
  return <div className="xo-wiz-fields">{names.map(k => { const f = KEY_FIELDS.find(x => x.k === k)!;
    return <Field row key={k} f={f} value={key[k]} onChange={v => { if (v == null && !f.nullable) { if (f.t === 'json') patch({ [k]: BLANK_KEY[k] }); return; } patch({ [k]: v }); }} />; })}</div>;
}
