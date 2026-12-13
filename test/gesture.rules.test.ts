import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DIRECTIONS } from '../src/schema/key.fields';
import { RULES } from '../src/lib/gesture/rules';
import { UNSURE } from '../src/ui/widgets/kit';
import { ruleRows } from '../src/ui/wizard/TryLog';
import { start, step } from '../src/lib/gesture/machine';
import { BLANK_KEY } from '../src/schema/key.fields';
import type { Cfg, Ev, Out } from '../src/lib/gesture/types';

// A fixed list of the test files in the checkout's feature/ime/src/test/java/com/wasimaster/wmkeyboard/ime/ and ime/ui/ that these stages read, and app/src/test/.../core/input/MultitapCycleTest.kt.
const KOTLIN_TESTS = ['FlickResolveTest.kt', 'FlickLimitsTest.kt', 'HintFlickTest.kt', 'FlickGlideArbiterTest.kt', 'MultitapCycleTest.kt', 'ShiftPressTest.kt', 'ShiftStateFlowTest.kt', 'ShiftStateForCaseTest.kt', 'ShiftHoldTest.kt', 'NumeralAlternateTest.kt', 'AuthoredHoldsTest.kt',
  'AlternatesHoldTest.kt', 'AlternateRowsTest.kt', 'AlternatesFitTest.kt', 'HoldAsLaidOutTest.kt', 'PopupRoomTest.kt'];

describe('the rule table', () => {
  it('names a test file from the checkout, with a line, or is null', () => {
    for (const r of RULES) if (r.test !== null) { const m = /^(\w+\.kt):(\d+)$/.exec(r.test); expect(m, r.id).not.toBeNull(); expect(KOTLIN_TESTS, r.id).toContain(m![1]); }
  });
  it('has unique ids and shows every null rule with the Not confirmed mark', () => {
    expect(new Set(RULES.map(r => r.id)).size).toBe(RULES.length);
    const rows = ruleRows(RULES.map(r => r.id));
    expect(rows).toHaveLength(RULES.length);
    for (const row of rows) expect(row.mark === UNSURE, row.id).toBe(row.test === null);
    expect(rows.filter(r => r.mark === UNSURE).map(r => r.id)).toEqual(RULES.filter(r => r.test === null).map(r => r.id));
  });
  it('only reports rules that are in the table', () => {
    const cfg = (key: object): Cfg => ({ key: { ...BLANK_KEY, label: 'a', ...key }, delayMs: 300, steerDp: 12, slopDp: 24, w: 52, h: 44, columns: 0 });
    const arms = { flick: { up: 'k', right: 'l' }, flickShift: { up: 'K' }, flickActions: { left: { label: 'Del', action: { type: 'delete' } } }, flickReturn: { right: { label: 'Tab', action: { type: 'enter' } } } };
    const keys = [cfg({ longPress: ['b', 'c'], actionAlternates: [{ label: 'T', action: { type: 'enter' } }] }), cfg({}), cfg({ action: { type: 'shift' } }), cfg({ action: { type: 'caps_lock' } }), cfg({ action: { type: 'shift_off' } }), cfg({ action: { type: 'enter' } }),
      cfg(arms), cfg({ holdAction: { label: 'Tab', action: { type: 'enter' } } }), cfg({ holdAction: { label: 'Del', action: { type: 'delete' } } }), cfg({ repeatOnHold: true }), cfg({ multitap: ['b', 'c'] }), cfg({ longPress: ['b'] })];
    const ids = new Set<string>();
    const strokes: Ev[][] = [[{ k: 'tick', t: 400 }, { k: 'move', x: 80, y: 20, t: 410 }, { k: 'move', x: 20, y: 300, t: 420 }], [{ k: 'move', x: 20, y: -10, t: 50 }, { k: 'move', x: 22, y: 20, t: 90 }], [{ k: 'move', x: 80, y: 20, t: 50 }, { k: 'move', x: 20, y: 20, t: 90 }],
      [{ k: 'move', x: 22, y: 60, t: 60 }], [{ k: 'move', x: 2, y: 20, t: 50 }, { k: 'tick', t: 700 }, { k: 'tick', t: 1200 }]];
    for (const c of keys) for (const shift of ['off', 'on', 'lock'] as const) for (const hold of [-1, 0, 1, 2, 3, 4]) {
      let s = { ...start(c), shift };
      const evs: Ev[] = [{ k: 'down', x: 20, y: 20, t: 0 }, ...(hold >= 0 ? strokes[hold] : []), { k: 'up', t: 1300 }, { k: 'down', x: 20, y: 20, t: 1400 }, { k: 'up', t: 1450 }, { k: 'other' }];
      for (const e of evs) { const r = step(s, e); s = r.state; r.out.forEach((o: Out) => o.k === 'rule' && ids.add(o.id)); }
    }
    expect(ids.size).toBeGreaterThan(25);
    for (const id of ids) expect(RULES.map(r => r.id), id).toContain(id);
  });
  it('places each of the eight flick arms around the Try key and draws the stage key by the screen width', () => {
    const css = readFileSync('src/styles/app-wizard.css', 'utf8');
    expect(DIRECTIONS).toHaveLength(8);
    for (const d of DIRECTIONS) expect(css, d).toMatch(new RegExp(`\\.xo-try-arm\\[data-dir="${d}"\\] \\{ grid-area`));
    expect(css).toMatch(/--wb-wiz-key-w: max\(\d+px, \d+vw\)/);
  });
});
