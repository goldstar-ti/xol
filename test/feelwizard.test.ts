import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { applyPreset } from '../src/lib/presets';
import { fieldOf, read } from '../src/lib/preview';
import { useStore } from '../src/lib/store';
import { stepsFor } from '../src/lib/wizard';
import { useRun } from '../src/lib/wizardrun';
import { TYPING_FEEL as W } from '../src/ui/wizard/feel/typingFeel';

const mini = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
const st = () => useStore.getState(), run = () => useRun.getState();
const step = (id: string) => W.steps.find(s => s.id === id)!;
const start = (id: string, name: string) => step(id).starts!.find(x => x.name === name)!;

describe('Typing feel', () => {
  it('shows the expected steps for each goal', () => {
    const d = mini(), shown = (g: string) => stepsFor(W, g, d).shown.map(s => s.id);
    expect(shown('press')).toEqual(['press', 'flick']);
    expect(shown('repeat')).toEqual(['repeat']);
    expect(shown('sound')).toEqual(['sound']);
    expect(shown('glide')).toEqual(['glide']);
    expect(shown('cursor')).toEqual(['cursor', 'trackpad']);
  });
  it('Patient writes larger values than Quick for each long-press field', () => {
    const q = mini(), p = mini(), s = step('press');
    applyPreset(q, start('press', 'Quick'), s.fields); applyPreset(p, start('press', 'Patient'), s.fields);
    for (const f of Object.keys(start('press', 'Quick').values)) expect(p.settings[f].value).toBeGreaterThan(q.settings[f].value as number);
  });
  it('Default leaves each field on its default', () => {
    for (const id of ['press', 'repeat', 'sound']) {
      const d = mini(), s = step(id);
      applyPreset(d, s.starts![2], s.fields);
      applyPreset(d, start(id, 'Default'), s.fields);
      for (const f of s.fields) expect(read(d, f).from, f).not.toBe('yours');
    }
  });
  it('Cancel after a starting point leaves the document identical', () => {
    st().open(mini(), 'a.wmconfig.json');
    const doc = st().doc, past = st().past;
    run().begin(W); run().choose('press');
    st().edit(d => applyPreset(d, start('press', 'Patient'), step('press').fields));
    expect(run().dirty()).toBe(true);
    run().cancel();
    expect(st().doc).toEqual(doc); expect(st().past).toBe(past); expect(st().group).toBe(false);
  });
});

describe('fieldOf', () => {
  it('types a boolean catalogue setting as bool', () => {
    expect(fieldOf('key_sound').t).toBe('bool');
    expect(fieldOf('long_press_delay').t).toBe('int');
  });
});
