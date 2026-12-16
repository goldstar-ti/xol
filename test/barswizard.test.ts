import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { applyPreset } from '../src/lib/presets';
import { useStore } from '../src/lib/store';
import { stepsFor } from '../src/lib/wizard';
import { useRun } from '../src/lib/wizardrun';
import { TOOLBARS as W } from '../src/ui/wizard/bars/toolbars';

const mini = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
const st = () => useStore.getState(), run = () => useRun.getState();
const step = (id: string) => W.steps.find(s => s.id === id)!;
const start = (id: string, name: string) => { const d = mini(), s = step(id); applyPreset(d, s.starts!.find(x => x.name === name)!, s.fields); return d; };

describe('Toolbars', () => {
  it('shows the expected steps for each goal', () => {
    const d = mini(), shown = (g: string) => stepsFor(W, g, d).shown.map(s => s.id);
    expect(shown('tools')).toEqual(['tools', 'size']);
    expect(shown('suggest')).toEqual(['suggest']);
    expect(shown('rows')).toEqual(['rows']);
    expect(shown('floating')).toEqual(['floating']);
  });
  it('"Number and arrow rows" turns both on', () => {
    const d = start('rows', 'Number and arrow rows');
    expect(d.settings.number_row.value).toBe(true);
    expect(d.settings.arrow_row.value).toBe(true);
  });
  it('"None" turns them off and leaves the heights alone', () => {
    const d = start('rows', 'None');
    expect(d.settings.number_row.value).toBe(false);
    expect(d.settings.arrow_row.value).toBe(false);
    expect(d.settings.bottom_row_height).toEqual(mini().settings.bottom_row_height);
  });
  it('never writes the arrow key order', () => {
    expect(step('rows').fields).not.toContain('arrow_row_order');
    for (const x of step('rows').starts!) expect(Object.keys(x.values)).not.toContain('arrow_row_order');
  });
  it('Cancel after reordering tools leaves the document identical', () => {
    st().open(mini(), 'a.wmconfig.json');
    const doc = st().doc, past = st().past;
    run().begin(W); run().choose('tools');
    st().edit(d => { d.settings.toolbox_order = { type: 'string', value: 'b,a' }; });
    expect(run().dirty()).toBe(true);
    run().cancel();
    expect(st().doc).toEqual(doc); expect(st().past).toBe(past); expect(st().group).toBe(false);
  });
});
