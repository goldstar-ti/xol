// The selected-keys card. A value shows only when every selected key agrees; otherwise the field says Mixed.
import * as ops from '../lib/ops';
import { agree } from '../lib/keyedit';
import type { Field as F, Key, Obj } from '../lib/types';
import { ACTION_EXTRA, ACTION_TYPES, BLANK_KEY, GROUPS, KEY_FIELDS } from '../schema/key.fields';
import { Field, label } from './Field';
import { KeyActions, NoKeys } from './Inspector';
import { Missing, useLayer } from './LayoutEditor';
import { skin } from './shapes';
import { FlickPad } from './widgets/FlickPad';
import { Hints } from './widgets/Hints';
import { LongPress } from './widgets/LongPress';
import { SetupButtons } from './wizard/key/SetupButtons';
import { Head, IconBtn, Row } from './wb';

const SCALARS = ['labelScale', 'hintScale', 'hintShiftXDp', 'hintShiftYDp', 'labelShiftY'];
const PICTURED = ['multitap'];

export function SelectedKeys() {
  const { s, layout, layer, theme, li, editable, run, keep } = useLayer(), sel = s.sel;
  if (!layout || !layer) return <Missing />;
  const keys = ops.pick(layer, sel), at = sel.join();
  if (!keys.length) return <div className="xo-scroll xo-fill"><fieldset disabled={!editable} className="xo-pane"><NoKeys layer={layer} run={run} keep={keep} /></fieldset></div>;

  const type = agree(keys, k => k.action.type) ? keys[0].action.type : '';
  const patch = (p: Obj) => keep(l => ops.patch(l, sel, p)), merge = (field: string, p: Obj) => keep(l => ops.merge(l, sel, field, p));
  const shift = (fn: (k: Key) => Obj) => keep(l => ops.pick(l, sel).forEach(k => Object.assign(k, fn(k))));
  const sk = skin(keys[0], theme, false), look = { '--key-bg': sk.background, '--key-fg': sk.color } as React.CSSProperties;
  const field = (f: (typeof KEY_FIELDS)[number]) => {
    const ok = agree(keys, k => k[f.k]);
    return <Field row key={`${at}|${f.k}`} f={f} help={`key:${f.k}`} value={ok ? keys[0][f.k] : undefined} mixed={!ok}
      onChange={v => { if (v == null && !f.nullable) { if (f.t === 'json') patch({ [f.k]: BLANK_KEY[f.k] }); return; } patch({ [f.k]: f.k === 'rowSpan' ? Math.max(1, v) : v }); }} />;
  };
  const fields = (g: string, use: (f: F) => boolean = () => true) => KEY_FIELDS.filter(f => f.g === g && !PICTURED.includes(f.k) && use(f)).map(field);

  return <div className="xo-scroll xo-fill"><fieldset disabled={!editable} className="xo-pane">
    <h2>{keys.length} key{keys.length > 1 ? 's' : ''} selected</h2>
    <SetupButtons />
    <div className="xo-groups">
    <section className="xo-block"><Head title="Action" />
      <Row label="Type" set={!!type} help={type ? `action:${type}` : undefined}><select className="wb-input" aria-label="Type" value={type} onChange={e => patch({ action: { type: e.target.value } })}>
        {!type && <option value="" disabled>Mixed</option>}{ACTION_TYPES.map(t => <option key={t} value={t}>{label(t)}</option>)}</select></Row>
      {type && (ACTION_EXTRA[type] ?? []).map(f => { const ok = agree(keys, k => k.action[f.k]);
        return <Field row key={`${at}|${type}|${f.k}`} f={f} help={`action:${type}`} value={ok ? keys[0].action[f.k] : undefined} mixed={!ok} onChange={v => v == null && !f.nullable ? undefined : merge('action', { [f.k]: v })} />; })}</section>
    {GROUPS.map(g => <section key={g} className="xo-block"><Head title={g} />
      {g === 'Hints' && <Hints keys={keys} look={look} shift={shift} />}
      {g === 'Long press' && <LongPress keys={keys} look={look} set={(f, list) => patch({ [f]: list })} />}
      {g === 'Flick' && <FlickPad keys={keys} look={look} merge={merge} />}
      <div className="xo-block">
        {g === 'Hints' ? <>{fields(g, f => SCALARS.includes(f.k))}{fields(g, f => !SCALARS.includes(f.k))}</> : fields(g)}
        {g === 'Basics' && <Row label="Adjust width">
          <IconBtn icon="narrower" label="Narrower" onClick={() => keep(l => ops.nudge(l, sel, -0.05))} /><IconBtn icon="wider" label="Wider" onClick={() => keep(l => ops.nudge(l, sel, 0.05))} />
          <button className="wb-btn" disabled={keys.length < 2} onClick={() => keep(l => ops.even(l, sel))}>Make equal</button></Row>}
        {g === 'Long press' && <Row label="Copy list"><button className="wb-btn" disabled={keys.length < 2} onClick={() => keep(l => ops.copyLongPress(l, sel))}>Copy from first key</button></Row>}
      </div></section>)}
    <KeyActions layers={Object.keys(layout.layers)} layerName={s.layer} run={run} sel={sel} copyTo={to => s.edit(d => ops.copyTo(d.layouts[li].layers[s.layer], sel, d.layouts[li].layers[to]))} />
    </div>
  </fieldset></div>;
}
