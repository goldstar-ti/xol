// file: src/ui/Field.tsx
// One generic control for theme fields and settings. `t` picks the input; null means "use the default".
import { alpha, argb, hex } from '../lib/colour';
import { range } from '../lib/preview';
import type { Field as F } from '../lib/types';
import { IconBtn, Row } from './wb';

type Pair = readonly [value: string, label: string];
// `pairs` gives an enum value and label pairs, so a list can show names that differ from what is stored. `name` is the accessible name.
type Props = { f: F; value: any; onChange(v: any): void; mixed?: boolean; row?: boolean; compact?: boolean; pairs?: readonly Pair[]; name?: string };
export const label = (k: string) => k.replace(/_|(?<=[a-z])(?=[A-Z])/g, ' ').replace(/ Dp$| dp$/, ' (dp)').replace(/^./, c => c.toUpperCase());

export function Field({ f, value: v, onChange, mixed, row, compact, pairs, name }: Props) {
  const num = (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value === '' ? null : f.t === 'int' ? Math.round(+e.target.value) : +e.target.value);
  const r = range(f.k) ?? range(`key.${f.k}`), step = r?.step ?? (f.t === 'int' ? 1 : 0.05);
  const bump = (d: number) => onChange(Math.round(Math.min(r?.max ?? Infinity, Math.max(r?.min ?? -Infinity, (v ?? r?.def ?? 0) + d * step)) * 1e4) / 1e4);
  const ph = mixed ? 'Mixed' : undefined;                  // the selected keys disagree, so no one value can show
  const cls = row || compact ? 'wb-input' : f.t === 'enum' ? 'ng-select' : 'ng-input', aria = { 'aria-label': name ?? label(f.k) };
  let input;
  if (f.t === 'bool') input = <input {...aria} type="checkbox" className={row ? 'wb-toggle' : undefined} checked={!!v} onChange={e => onChange(e.target.checked)} />;
  else if (f.t === 'colour') input = <>
    <input type="color" value={hex(v ?? 0)} onChange={e => onChange(argb(e.target.value, v == null ? 255 : alpha(v)))} />
    <input type="range" min={0} max={255} value={v == null ? 255 : alpha(v)} title="Opacity" onChange={e => onChange(argb(hex(v ?? 0), +e.target.value))} />
  </>;
  else if (f.t === 'enum') input = <select {...aria} className={cls} value={v ?? ''} onChange={e => onChange(e.target.value || null)}>
    {(f.nullable || mixed) && <option value="">{ph ?? 'Default'}</option>}{(pairs ?? f.opts!.map(o => [o, o] as const)).map(([o, text]) => <option key={o} value={o}>{text}</option>)}</select>;
  else if (f.t === 'int' || f.t === 'float') {
    const n = <input {...aria} className={compact ? 'wb-step' : cls} type="number" step={step} min={r?.min ?? undefined} max={r?.max ?? undefined} value={v ?? ''} placeholder={ph ?? 'Default'} onChange={num} />;
    input = compact ? <><IconBtn bare icon="narrower" label={`Decrease ${label(f.k).toLowerCase()}`} onClick={() => bump(-1)} />{n}<IconBtn bare icon="wider" label={`Increase ${label(f.k).toLowerCase()}`} onClick={() => bump(1)} /></> : n;
  }
  else if (f.t === 'json') {
    const p = { ...aria, className: cls, defaultValue: v == null ? '' : JSON.stringify(v), placeholder: ph ?? 'null',
      onBlur: (e: React.FocusEvent<HTMLInputElement & HTMLTextAreaElement>) => { try { onChange(e.target.value.trim() ? JSON.parse(e.target.value) : null); } catch { e.target.setCustomValidity('Invalid JSON'); e.target.reportValidity(); } } };
    input = row ? <input key={JSON.stringify(v ?? null)} {...p} /> : <textarea key={JSON.stringify(v ?? null)} rows={2} {...p} />;
  } else input = <input {...aria} className={cls} value={v ?? ''} placeholder={ph ?? 'Default'} onChange={e => onChange(e.target.value || (f.nullable ? null : ''))} />;
  if (compact) return input;
  if (row) return <Row label={label(f.k)} set={v != null && !mixed}>{input}{f.nullable && v != null && <IconBtn bare icon="reset" label={`Clear ${label(f.k).toLowerCase()}`} onClick={() => onChange(null)} />}</Row>;
  return <label className="xo-field"><span title={f.k}>{label(f.k)}</span>{input}
    {f.nullable && v != null && <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => onChange(null)}>Clear</button>}</label>;
}
