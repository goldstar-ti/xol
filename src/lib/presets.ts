// Named presets of one wizard step's values. They live in this browser only (never in a session or an export), so they carry to other files.
import { read, write, type At } from './preview';
import type { Doc } from './types';

export type Preset = { name: string; wizard: string; step: string; values: Record<string, unknown> };
const KEY = 'wmks.presets';

export function listPresets(): Preset[] {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(all) ? all.filter(p => p && typeof p.name === 'string' && typeof p.wizard === 'string' && typeof p.step === 'string' && p.values && typeof p.values === 'object' && !Array.isArray(p.values)) : [];
  } catch { return []; }
}
const same = (a: Preset, b: Pick<Preset, 'name' | 'wizard' | 'step'>) => a.name === b.name && a.wizard === b.wizard && a.step === b.step;
const store = (all: Preset[]) => localStorage.setItem(KEY, JSON.stringify(all));

export const presetsFor = (wizard: string, step: string) => listPresets().filter(p => p.wizard === wizard && p.step === step);
export const savePreset = (p: Preset) => store([...listPresets().filter(x => !same(x, p)), p]);
export const removePreset = (p: Pick<Preset, 'name' | 'wizard' | 'step'>) => store(listPresets().filter(x => !same(x, p)));

// The step's current values; null where the field is on its default, so applying it later resets that field.
export const capture = (doc: Pick<Doc, 'settings'>, fields: string[], at: At = {}): Record<string, unknown> =>
  Object.fromEntries(fields.map(f => { const r = read(doc, f, at); return [f, r.from === 'yours' ? r.value : null]; }));

// Writes the preset's values for fields the step still has, and names the ones it no longer has.
export function applyPreset(d: Pick<Doc, 'settings'>, p: Pick<Preset, 'values'>, fields: string[], at: At = {}): string[] {
  const missing: string[] = [];
  for (const [f, v] of Object.entries(p.values)) if (fields.includes(f)) write(d, f, v, at); else missing.push(f);
  return missing;
}
