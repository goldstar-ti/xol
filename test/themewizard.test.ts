import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checks } from '../src/lib/contrast';
import { parse } from '../src/lib/io';
import { applyPreset } from '../src/lib/presets';
import { useStore } from '../src/lib/store';
import { stepsFor } from '../src/lib/wizard';
import { useRun } from '../src/lib/wizardrun';
import { atOf } from '../src/ui/wizard/Presets';
import { BUILD_THEME as W } from '../src/ui/wizard/theme/buildTheme';

const mini = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
const layoutsOnly = () => parse(readFileSync('fixtures/public/mini.wmlayouts.json', 'utf8'));
const st = () => useStore.getState(), run = () => useRun.getState();
const step = (id: string) => W.steps.find(s => s.id === id)!;

describe('Build a theme', () => {
  it('shows the expected steps for each goal', () => {
    const d = mini(), shown = (g: string) => stepsFor(W, g, d).shown.map(s => s.id);
    expect(shown('photo')).toEqual(['photo', 'colours']);
    expect(shown('colour')).toEqual(['colours', 'gradient']);
    expect(shown('shape')).toEqual(['shape']);
    expect(shown('text')).toEqual(['text']);
    expect(shown('states')).toEqual(['states']);
  });
  it('skips every step for a document without a theme', () => {
    expect(mini().themes.length).toBeGreaterThan(0);
    const live = stepsFor(W, 'colour', layoutsOnly());
    expect(live.shown).toEqual([]); expect(live.more).toEqual([]);
  });
  it('gives every key state a ratio of at least 4.5 from High contrast', () => {
    const d = mini(), s = step('colours');
    applyPreset(d, s.starts!.find(x => x.name === 'High contrast')!, s.fields, atOf(d, d.themes[0].id));
    const list = checks(d, d.themes[0].id);
    expect(list).toHaveLength(5);
    for (const c of list) expect(c.ratio, c.name).toBeGreaterThanOrEqual(4.5);
  });
  it('shows the contrast check under Colours, Text and Pressed only', () => {
    expect(W.steps.filter(s => s.below).map(s => s.id)).toEqual(['colours', 'text', 'states']);
  });
  it('Cancel after a colour edit leaves the document identical', () => {
    st().open(mini(), 'a.wmconfig.json');
    const doc = st().doc, past = st().past;
    run().begin(W); run().choose('colour');
    st().edit(d => { d.themes[0].keyText = 0xff000000; });
    expect(run().dirty()).toBe(true);
    run().cancel();
    expect(st().doc).toEqual(doc); expect(st().past).toBe(past); expect(st().group).toBe(false);
  });
});
