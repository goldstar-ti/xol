// file: src/ui/Field.tsx
// One generic control for theme fields and settings. `t` picks the input; null means "use the default".
import { alpha, argb, hex } from '../lib/colour';
import type { Field as F } from '../lib/types';

type Props = { f: F; value: any; onChange(v: any): void; mixed?: boolean };
export const label = (k: string) => k.replace(/_|(?<=[a-z])(?=[A-Z])/g, ' ').replace(/ Dp$| dp$/, ' (dp)').replace(/^./, c => c.toUpperCase());

export function Field({ f, value: v, onChange, mixed }: Props) {
  const num = (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value === '' ? null : f.t === 'int' ? Math.round(+e.target.value) : +e.target.value);
  const ph = mixed ? 'Mixed' : undefined;                  // the selected keys disagree, so no one value can show
  let input;
  if (f.t === 'bool') input = <input type="checkbox" checked={!!v} onChange={e => onChange(e.target.checked)} />;
  else if (f.t === 'colour') input = <>
    <input type="color" value={hex(v ?? 0)} onChange={e => onChange(argb(e.target.value, v == null ? 255 : alpha(v)))} />
    <input type="range" min={0} max={255} value={v == null ? 255 : alpha(v)} title="Opacity" onChange={e => onChange(argb(hex(v ?? 0), +e.target.value))} />
  </>;
  else if (f.t === 'enum') input = <select className="ng-select" value={v ?? ''} onChange={e => onChange(e.target.value || null)}>
    {(f.nullable || mixed) && <option value="">{ph ?? 'Default'}</option>}{f.opts!.map(o => <option key={o}>{o}</option>)}</select>;
  else if (f.t === 'int' || f.t === 'float') input = <input className="ng-input" type="number" step={f.t === 'int' ? 1 : 0.05} value={v ?? ''} placeholder={ph ?? 'Default'} onChange={num} />;
  else if (f.t === 'json') input = <textarea key={JSON.stringify(v ?? null)} className="ng-input" rows={2} defaultValue={v == null ? '' : JSON.stringify(v)} placeholder={ph ?? 'null'}
    onBlur={e => { try { onChange(e.target.value.trim() ? JSON.parse(e.target.value) : null); } catch { e.target.setCustomValidity('Invalid JSON'); e.target.reportValidity(); } }} />;
  else input = <input className="ng-input" value={v ?? ''} placeholder={ph ?? 'Default'} onChange={e => onChange(e.target.value || (f.nullable ? null : ''))} />;
  return <label className="xo-field"><span title={f.k}>{label(f.k)}</span>{input}
    {f.nullable && v != null && <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => onChange(null)}>Clear</button>}</label>;
}
