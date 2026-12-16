import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { applyPreset } from '../src/lib/presets';
import { useStore } from '../src/lib/store';
import { stepsFor } from '../src/lib/wizard';
import { useRun } from '../src/lib/wizardrun';
import { SIZE_POSITION as W } from '../src/ui/wizard/size/sizePosition';

const mini = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
const bare = () => parse(JSON.stringify({ format: 'wmkeyboard-config', version: 1, appVersion: 1, sections: { settings: { custom_layouts: { type: 'string', value: '[]' } }, themes: [], statistics: {} } }));
const st = () => useStore.getState(), run = () => useRun.getState();
const step = (id: string) => W.steps.find(s => s.id === id)!;

describe('Size and position', () => {
  it('shows the expected steps for each goal', () => {
    const d = mini(), shown = (g: string) => stepsFor(W, g, d).shown.map(s => s.id);
    expect(shown('height')).toEqual(['height', 'spacing']);
    expect(shown('hands')).toEqual(['placement', 'split']);
    expect(shown('landscape')).toEqual(['height', 'landscape']);
    expect(shown('gesture')).toEqual(['gesture']);
  });
  it('skips a step whose card does not apply to the document', () => {
    const live = stepsFor(W, 'landscape', bare());
    expect(live.shown.map(s => s.id)).toEqual([]);
    expect(live.more.map(s => s.id)).not.toContain('landscape');
  });
  it('writes a starting point inside the range', () => {
    const d = mini(); applyPreset(d, step('gesture').starts!.find(x => x.name === 'Large')!, step('gesture').fields);
    expect(d.settings.bottom_padding.value).toBe(32);
    applyPreset(d, step('height').starts!.find(x => x.name === 'Tall')!, step('height').fields);
    expect(d.settings.key_height.value).toBe(60);
  });
  it('Cancel after a card-stage edit leaves the document identical', () => {
    st().open(mini(), 'a.wmconfig.json');
    const doc = st().doc, past = st().past;
    run().begin(W); run().choose('gesture');
    st().edit(d => { d.settings.bottom_padding = { type: 'int', value: 20 }; });
    expect(run().dirty()).toBe(true);
    run().cancel();
    expect(st().doc).toEqual(doc); expect(st().past).toBe(past); expect(st().group).toBe(false);
  });
});
