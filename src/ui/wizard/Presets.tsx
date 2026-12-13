import { useState } from 'react';
import { capture, applyPreset, presetsFor, removePreset, savePreset } from '../../lib/presets';
import { cur, useStore } from '../../lib/store';
import type { Step, Wizard } from '../../lib/wizard';

export const atOf = (d: { themes: { id: string }[] }, id: string) => ({ theme: d.themes.find(t => t.id === id) as any });

export function Presets({ wizard, step }: { wizard: Wizard; step: Step }) {
  const s = useStore(), [name, setName] = useState(''), [, again] = useState(0), list = presetsFor(wizard.id, step.id);
  if (!s.doc || !step.fields.length) return null;
  const save = () => { if (!name.trim()) return; savePreset({ name: name.trim(), wizard: wizard.id, step: step.id, values: capture(s.doc!, step.fields, { theme: cur(s).theme }) }); setName(''); again(n => n + 1); };
  return <section className="xo-wiz-presets" aria-label="Presets">
    <h4>Presets</h4>
    {!list.length && <p className="wb-empty">You have no presets for this step yet. Name the current values and select Save preset to keep them for other files.</p>}
    {list.map(p => { const missing = Object.keys(p.values).filter(f => !step.fields.includes(f)); return <div key={p.name} className="xo-wiz-preset">
      <button className="wb-btn" onClick={() => s.edit(d => { applyPreset(d, p, step.fields, atOf(d, s.themeId)); })}>Apply {p.name}</button>
      <button className="wb-btn" aria-label={`Delete ${p.name}`} onClick={() => { removePreset(p); again(n => n + 1); }}>Delete</button>
      {missing.length > 0 && <span className="wb-intro">This step no longer has {missing.join(', ')}. Apply sets the rest.</span>}</div>; })}
    <form className="xo-cluster" onSubmit={e => { e.preventDefault(); save(); }}>
      <input className="wb-text" aria-label="Preset name" value={name} onChange={e => setName(e.target.value)} />
      <button type="submit" className="wb-btn" disabled={!name.trim()}>Save preset</button></form>
  </section>;
}
