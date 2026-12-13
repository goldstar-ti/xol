import { describe, expect, it } from 'vitest';
import { stepList, useRun } from '../src/lib/wizardrun';
import { stepsFor } from '../src/lib/wizard';
import { MADE_UP_KEY, SETUP_KEY, STARTS } from '../src/ui/wizard/key/setupKey';
import { STAGE_IDS } from '../src/ui/wizard/StepFrame';

describe('Set up a key wizard', () => {
  it('lists only its own steps for each goal', () => {
    const ids = (g: string) => stepsFor(SETUP_KEY, g, null).shown.map(s => s.id);
    expect(ids('types')).toEqual(['typing', 'spread']);
    expect(ids('press')).toEqual(['presses', 'flick', 'try', 'spread']);
    expect(ids('action')).toEqual(['action', 'spread']);
    expect(ids('look')).toEqual(['look', 'spread']);
    expect(stepsFor(SETUP_KEY, 'types', null).more.map(s => s.id)).toEqual(['presses', 'flick', 'action', 'look', 'try']);
  });
  it('keeps Spread last after a step added from More steps', () => {
    const r = { wizard: SETUP_KEY, goal: 'types', extra: ['look'] };
    expect(stepList(r, null).map(s => s.id)).toEqual(['typing', 'look', 'spread']);
    expect(useRun.getState().extra).toEqual([]);
  });
  it('gives every step a stage and help ids, and every goal known steps', () => {
    for (const s of SETUP_KEY.steps) { expect(STAGE_IDS).toContain(s.stage); expect(s.help.length).toBeGreaterThan(0); }
    const known = SETUP_KEY.steps.map(s => s.id);
    for (const g of SETUP_KEY.goals) expect(g.steps.every(id => known.includes(id))).toBe(true);
  });
  it('builds each starting point from the key as it is', () => {
    expect(STARTS.map(x => x.set(MADE_UP_KEY))).toEqual([
      { output: null, shiftLabel: null, shiftText: null }, { output: null, shiftLabel: 'Q', shiftText: null }, { output: 'q', shiftLabel: null, shiftText: null }]);
  });
});
