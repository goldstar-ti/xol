// file: src/ui/Field.tsx
// One generic control for theme fields and settings. `t` picks the input; null means "use the default".
import { useState } from 'react';
import { alpha, argb, hex } from '../lib/colour';
import { scaleText } from '../lib/helpextra';
import { range } from '../lib/preview';
import type { Field as F } from '../lib/types';
import { Scale } from './Scale';
import { IconBtn, Row } from './wb';

type Pair = readonly [value: string, label: string];
// `pairs` gives an enum value and label pairs, so a list can show names that differ from what is stored. `name` is the accessible name.
type Props = { f: F; value: any; onChange(v: any): unknown; mixed?: boolean; row?: boolean; compact?: boolean; pairs?: readonly Pair[]; name?: string; help?: string };
export const label = (k: string) => k.replace(/_|(?<=[a-z])(?=[A-Z])/g, ' ').replace(/ Dp$| dp$/, ' (dp)').replace(/^./, c => c.toUpperCase());

// What a typed number box means: a number, null for empty (use the default), undefined for text that is not a number yet.
export const settle = (text: string, int: boolean) => text.trim() === '' ? null : Number.isFinite(+text) ? (int ? Math.round(+text) : +text) : undefined;
// Typing and pasting change the text; the spinner and the arrow keys fire a change with no such input type, and commit at once.
export const typedText = (e: { inputType?: string }) => /^(insert|delete)/.test(e.inputType ?? '');

type NumProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & { value: number | undefined; int: boolean; onChange(v: number | null): void };
// Keeps what you type as text and writes it on blur or Enter, so a field with a minimum can be cleared and retyped.
function NumBox({ value, int, onChange, ...rest }: NumProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const done = () => { if (draft === null) return; setDraft(null); const n = settle(draft, int); if (n !== undefined) onChange(n); };
  return <input {...rest} type="number" value={draft ?? value ?? ''} onBlur={done} onKeyDown={e => { if (e.key === 'Enter') done(); }}
    onChange={e => { if (typedText(e.nativeEvent as InputEvent)) return setDraft(e.target.value); setDraft(null); const n = settle(e.target.value, int); if (n !== undefined) onChange(n); }} />;
}

export function Field({ f, value: v, onChange, mixed, row, compact, pairs, name, help }: Props) {
  const r = range(f.k) ?? range(`key.${f.k}`), step = r?.step ?? (f.t === 'int' ? 1 : 0.05);
  const bump = (d: number) => onChange(Math.round(Math.min(r?.max ?? Infinity, Math.max(r?.min ?? -Infinity, (v ?? r?.def ?? 0) + d * step)) * 1e4) / 1e4);
  const ph = mixed ? 'Mixed' : undefined;                  // the selected keys disagree, so no one value can show
  const cls = row || compact ? 'wb-input' : f.t === 'enum' ? 'wb-select' : 'wb-text', attrs = { 'aria-label': name ?? label(f.k), 'data-help': compact ? help : undefined };
  let input;
  if (f.t === 'bool') input = <input {...attrs} type="checkbox" className={row ? 'wb-toggle' : undefined} checked={!!v} onChange={e => onChange(e.target.checked)} />;
  else if (f.t === 'colour') input = <>
    <input type="color" data-help={compact ? help : undefined} value={hex(v ?? 0)} onChange={e => onChange(argb(e.target.value, v == null ? 255 : alpha(v)))} />
    <input type="range" min={0} max={255} value={v == null ? 255 : alpha(v)} data-tip="Opacity" data-help={compact ? help : undefined} onChange={e => onChange(argb(hex(v ?? 0), +e.target.value))} />
  </>;
  else if (f.t === 'enum') input = <select {...attrs} className={cls} value={v ?? ''} onChange={e => onChange(e.target.value || null)}>
    {(f.nullable || mixed) && <option value="">{ph ?? 'Default'}</option>}{(pairs ?? f.opts!.map(o => [o, o] as const)).map(([o, text]) => <option key={o} value={o}>{text}</option>)}</select>;
  else if (f.t === 'int' || f.t === 'float') {
    const n = <NumBox {...attrs} className={compact ? 'wb-step' : cls} int={f.t === 'int'} step={step} min={r?.min ?? undefined} max={r?.max ?? undefined} value={v} placeholder={ph ?? 'Default'} onChange={onChange} />;
    const boxed = r && typeof r.min === 'number' && typeof r.max === 'number' && !mixed ? <span className="xo-numcell" data-fixed={compact || undefined} data-tip={scaleText(r)}>{n}<Scale r={r} value={typeof v === 'number' ? v : r.def} own={typeof v === 'number'} under /></span> : n;
    input = compact ? <><IconBtn bare icon="narrower" label={`Decrease ${label(f.k).toLowerCase()}`} onClick={() => bump(-1)} />{boxed}<IconBtn bare icon="wider" label={`Increase ${label(f.k).toLowerCase()}`} onClick={() => bump(1)} /></> : boxed;
  }
  else if (f.t === 'json') {
    const p = { ...attrs, className: cls, defaultValue: v == null ? '' : JSON.stringify(v), placeholder: ph ?? 'null',
      onBlur: (e: React.FocusEvent<HTMLInputElement & HTMLTextAreaElement>) => {
        let why: unknown;
        try { why = onChange(e.target.value.trim() ? JSON.parse(e.target.value) : null); } catch { why = 'Invalid JSON'; }
        const msg = typeof why === 'string' ? why : ''; e.target.setCustomValidity(msg); if (msg) e.target.reportValidity();
      } };
    input = row || compact ? <input key={JSON.stringify(v ?? null)} {...p} /> : <textarea key={JSON.stringify(v ?? null)} rows={2} {...p} />;
  } else input = <input {...attrs} className={cls} value={v ?? ''} placeholder={ph ?? 'Default'} onChange={e => onChange(e.target.value || (f.nullable ? null : ''))} />;
  if (compact) return input;
  if (row) return <Row label={label(f.k)} set={v != null && !mixed} help={help}>{input}{f.nullable && v != null && <IconBtn bare icon="reset" label={`Clear ${label(f.k).toLowerCase()}`} onClick={() => onChange(null)} />}</Row>;
  return <label className="xo-field" data-help={help} data-tip={help ? label(f.k) : undefined}><span>{label(f.k)}</span>{input}
    {f.nullable && v != null && <button className="wb-btn" onClick={() => onChange(null)}>Clear</button>}</label>;
}
