import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { fieldOf, write } from '../src/lib/preview';
import { useStore } from '../src/lib/store';
import { stepsFor } from '../src/lib/wizard';
import { useRun } from '../src/lib/wizardrun';
import { TOOLS as W } from '../src/ui/wizard/tools/tools';

const mini = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
const st = () => useStore.getState(), run = () => useRun.getState();

describe('Tools', () => {
  it('shows the expected steps for each goal', () => {
    const d = mini(), shown = (g: string) => stepsFor(W, g, d).shown.map(s => s.id);
    expect(shown('clipboard')).toEqual(['history', 'panel']);
    expect(shown('provider')).toEqual(['provider', 'cloud', 'local']);
    expect(shown('prompts')).toEqual(['prompts']);
    expect(shown('translate')).toEqual(['translate', 'server']);
  });
  it('draws switches, choices and text as the right control', () => {
    expect(fieldOf('clipboard_history').t).toBe('bool');
    expect(fieldOf('ai_provider').t).toBe('text');
    expect(fieldOf('clipboard_max_items').t).toBe('int');
  });
  it('Cancel after a change leaves the document identical', () => {
    st().open(mini(), 'a.wmconfig.json');
    const doc = st().doc, past = st().past;
    run().begin(W); run().choose('clipboard');
    st().edit(d => write(d, 'clipboard_history', true));
    expect(run().dirty()).toBe(true);
    run().cancel();
    expect(st().doc).toEqual(doc); expect(st().past).toBe(past); expect(st().group).toBe(false);
  });
});
