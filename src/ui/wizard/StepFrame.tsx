import { useEffect, useState, type ReactNode } from 'react';
import { areaNames, loadArea } from '../../lib/help';
import type { Entry } from '../../lib/helptypes';
import { applyPreset } from '../../lib/presets';
import { fieldOf, read, write } from '../../lib/preview';
import { useStore } from '../../lib/store';
import type { Step, Wizard } from '../../lib/wizard';
import { Field } from '../Field';
import { HelpEntry } from '../help/HelpEntry';
import { ActionStep } from './key/ActionStep';
import { FlickStep } from './key/FlickStep';
import { LookStep } from './key/LookStep';
import { PressKinds } from './key/PressKinds';
import { Spread } from './key/Spread';
import { WhatItTypes } from './key/WhatItTypes';
import { Grid } from './many/Grid';
import { Pattern } from './many/Pattern';
import { Shared } from './many/Shared';
import { atOf, Presets } from './Presets';
import { TryKey } from './TryKey';

function FieldsStage({ step }: { step: Step }) {
  const s = useStore(), at = atOf(s.doc!, s.themeId);
  return <div className="xo-wiz-fields">{step.fields.map(f =>
    <Field key={f} f={fieldOf(f)} value={read(s.doc!, f, at).value} onChange={v => s.edit(d => write(d, f, v, atOf(d, s.themeId)))} row />)}</div>;
}
const STAGES: Record<string, (p: { step: Step }) => ReactNode> = { fields: FieldsStage, typing: WhatItTypes, presses: PressKinds, flick: FlickStep, action: ActionStep, look: LookStep, try: TryKey, spread: Spread, shared: Shared, pattern: Pattern, grid: Grid };
export const STAGE_IDS = Object.keys(STAGES);

export function StepFrame({ wizard, step }: { wizard: Wizard; step: Step }) {
  const s = useStore(), Stage = STAGES[step.stage] ?? FieldsStage;
  return <section className="xo-wiz-step"><h3>{step.title}</h3>
    {step.starts && <div className="xo-cluster" role="group" aria-label="Starting points">{step.starts.map(x =>
      <button key={x.name} className="wb-btn" onClick={() => s.edit(d => { applyPreset(d, x, step.fields, atOf(d, s.themeId)); })}>Start from {x.name}</button>)}</div>}
    <Stage step={step} /><Presets wizard={wizard} step={step} /></section>;
}

export function StepHelp({ ids }: { ids: string[] }) {
  const [found, set] = useState<Entry[]>([]);
  useEffect(() => { let on = true; Promise.all(areaNames().map(loadArea)).then(all => { if (on) set(all.flat().filter(e => ids.includes(e.id))); }); return () => { on = false; }; }, [ids]);
  return <section className="xo-wiz-help" aria-label="Help for this step">
    {found.length ? found.map(e => <HelpEntry key={e.id} entry={e} compact />) : <p className="wb-empty">Help for this step is not written yet. The fields still work, so carry on.</p>}</section>;
}
