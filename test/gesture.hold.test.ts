// HintFlickTest.kt (ported below) and stages 3 and 4 through the machine: flick arms, shift, capitals and returns, the hint flick, the hold action and the repeats.
// Left out of AuthoredHoldsTest.kt and ToolHoldActionsTest.kt: both are about a whole layout or the toolbar's tools (which layout keys a user wrote, the stored tool=action map), not one key held.
// The machine itself has no Kotlin test, so these cases name the rule they check and the rules are shown Not confirmed on the phone, except where a ported test above covers the arm.
import { describe, expect, it } from 'vitest';
import { GLIDE, inAnotherLetterCore, keyFlick } from '../src/lib/gesture/flick';
import { start, step } from '../src/lib/gesture/machine';
import { RULES } from '../src/lib/gesture/rules';
import type { Cfg, Ev, Out, Rect, Shift, Stamp } from '../src/lib/gesture/types';
import { BLANK_KEY } from '../src/schema/key.fields';
import { armRows } from '../src/ui/wizard/TryLog';
import type { Key } from '../src/lib/types';

const cfg = (key: object, more: Partial<Cfg> = {}): Cfg => ({ key: { ...BLANK_KEY, label: 'a', ...key }, delayMs: 300, steerDp: 12, slopDp: 24, w: 52, h: 44, columns: 0, ...more });
const down = (t = 0): Ev => ({ k: 'down', x: 20, y: 20, t }), to = (x: number, y: number, t: number): Ev => ({ k: 'move', x, y, t });
function run(c: Cfg, evs: Ev[], shift: Shift = 'off') {
  let s = { ...start(c), shift }, out: Out[] = [];
  for (const e of evs) { const r = step(s, e); s = r.state; out = out.concat(r.out); }
  return { s, out, types: out.flatMap(o => o.k === 'type' ? [o.text] : []), acts: out.flatMap(o => o.k === 'action' ? [o.type] : []), rules: out.flatMap(o => o.k === 'rule' ? [o.id] : []) };
}
const arms = { flick: { up: 'k', right: 'l' }, flickShift: { up: 'K' }, flickActions: { left: { label: 'Del', action: { type: 'delete' } } }, flickReturn: { right: { label: 'Tab', action: { type: 'enter' } } } };
const flickUp = [down(), to(20, -10, 40), { k: 'up', t: 80 } as Ev];

describe('stage 3: flick arms in the machine', () => {
  it('a flick types its arm, and a short move is still a tap', () => {
    expect(run(cfg(arms), flickUp).types).toEqual(['k']);
    expect(run(cfg(arms), [down(), to(25, 20, 40), { k: 'up', t: 80 }]).types).toEqual(['a']);
  });
  it('a stroke towards an arm the key lacks is a tap', () => expect(run(cfg({ flick: { up: 'k' } }), [down(), to(20, 70, 40), { k: 'up', t: 80 }]).types).toEqual(['a']));
  it('shift types the arm\'s flickShift, or its capital, and a one-shot shift ends', () => {
    const r = run(cfg(arms), flickUp, 'on');
    expect([r.types, r.s.shift]).toEqual([['K'], 'off']);
    expect(run(cfg({ flick: { right: 'l' } }), [down(), to(60, 20, 40), { k: 'up', t: 80 }], 'on').types).toEqual(['L']);
  });
  it('an action arm runs its action and is not typed', () => {
    const r = run(cfg(arms), [down(), to(-10, 20, 40), { k: 'up', t: 80 }]);
    expect([r.acts, r.types, r.rules]).toEqual([['delete'], [], expect.arrayContaining(['flick-action'])]);
  });
  it('out to an arm and more than halfway back types its capital, or runs its return action', () => {
    expect(run(cfg(arms), [down(), to(20, -10, 40), to(20, 18, 80), { k: 'up', t: 120 }]).types).toEqual(['K']);
    expect(run(cfg(arms), [down(), to(20, -10, 40), to(20, 5, 80), { k: 'up', t: 120 }]).types).toEqual(['k']);
    expect(run(cfg(arms), [down(), to(60, 20, 40), to(30, 20, 80), { k: 'up', t: 120 }]).acts).toEqual(['enter']);
  });
  it('an arm that has moved the finger cancels the long press', () => {
    const c = cfg({ ...arms, longPress: ['b'] });
    expect(run(c, [down(), to(20, -10, 40), { k: 'tick', t: 400 }]).out.some(o => o.k === 'popup')).toBe(false);
    expect(run(c, [down(), { k: 'tick', t: 400 }]).out.some(o => o.k === 'popup')).toBe(true);
  });
  it('a flick distance from the settings sets the slop', () => {
    expect(run(cfg(arms, { flickDp: 40 }), flickUp).types).toEqual(['a']);
    expect(run(cfg(arms, { flickDp: 8 }), [down(), to(20, 10, 40), { k: 'up', t: 80 }]).types).toEqual(['k']);
  });
  it('HintFlickTest.kt:48 a quick flick down off a key with a long press types its first entry', () => {
    const c = cfg({ longPress: ['é', 'è'] }), r = run(c, [down(), to(20, 50, 40), { k: 'up', t: 80 }]);
    expect([r.types, r.rules]).toEqual([['é'], expect.arrayContaining(['hint-flick'])]);
    expect(run(c, [down(), to(20, 50, 400), { k: 'up', t: 450 }]).rules).not.toContain('hint-flick');
    expect(run(cfg({ longPress: ['é'], flick: { up: 'k' } }), [down(), to(20, 50, 40), { k: 'up', t: 80 }]).types).toEqual(['a']);
  });
});

describe('stage 4: hold action and repeat', () => {
  const act = { holdAction: { label: 'Esc', action: { type: 'enter' } } }, held = (c: Cfg, ts: number[]) => run(c, [down(), ...ts.map(t => ({ k: 'tick', t }) as Ev), { k: 'up', t: ts[ts.length - 1] }]);
  it('a hold action runs once at the long press delay, and a quicker press is a tap', () => {
    expect(held(cfg(act), [299]).types).toEqual(['a']);
    const r = held(cfg(act), [300, 700, 2000]);
    expect([r.acts, r.types]).toEqual([['enter'], []]);
  });
  it('a hold action has no popup, and a flick key ignores it', () => {
    expect(run(cfg({ ...act, longPress: ['b'] }), [down(), { k: 'tick', t: 400 }]).out.some(o => o.k === 'popup')).toBe(false);
    expect(held(cfg({ ...act, flick: { up: 'k' } }), [400]).acts).toEqual([]);
  });
  it('a hold action that deletes runs at the delay, then repeats after the repeat delay at the delete rate', () => {
    const r = held(cfg({ holdAction: { label: 'Del', action: { type: 'delete' } } }), [300, 599, 600, 650, 700]);
    expect(r.acts).toEqual(['delete', 'delete', 'delete', 'delete']);
    expect(r.out.filter(o => o.k === 'repeat')).toHaveLength(4);
  });
  it('a key that repeats on hold waits the repeat delay, then types at the custom rate', () => {
    const c = cfg({ repeatOnHold: true });
    expect(held(c, [299]).types).toEqual(['a']);
    expect(held(c, [300, 350, 400]).types).toEqual(['a', 'a', 'a']);
    expect(held(cfg({ repeatOnHold: true }, { rates: { start: 500, custom: 100 } }), [499, 500, 600, 650]).types).toEqual(['a', 'a']);
  });
  it('delete and space repeat by themselves, at their own rates', () => {
    expect(held(cfg({ action: { type: 'delete' } }), [300, 350]).acts).toEqual(['delete', 'delete']);
    expect(held(cfg({ action: { type: 'space' } }), [300, 350, 400]).acts).toEqual(['space', 'space']);
  });
  it('a repeating key with arms still repeats on a still hold, and an arm ends it', () => {
    const c = cfg({ ...arms, repeatOnHold: true });
    expect(held(c, [300, 350]).types).toEqual(['a', 'a']);
    expect(run(c, [down(), to(20, -10, 40), { k: 'tick', t: 400 }, { k: 'up', t: 410 }]).types).toEqual(['k']);
  });
  it('a held delete arm repeats after the repeat delay and is not typed again on the lift', () => {
    const r = run(cfg(arms), [down(), to(-10, 20, 40), { k: 'tick', t: 339 }, { k: 'tick', t: 340 }, { k: 'tick', t: 440 }, { k: 'up', t: 450 }]);
    expect(r.acts).toEqual(['delete', 'delete', 'delete']);
  });
  it('every rule it names is in the table', () => {
    for (const id of run(cfg({ ...act, repeatOnHold: false }), [down(), { k: 'tick', t: 300 }]).rules) expect(RULES.map(r => r.id)).toContain(id);
  });
});

describe('the Try panel lists the arms', () => {
  it('names what each arm types under the shift, and what out and back does', () => {
    const rows = armRows(cfg(arms).key as Key, 'on', { dir: 'up', returned: false });
    expect(rows.map(r => [r.dir, r.types, r.back, r.live])).toEqual([['left', 'the delete action', null, false], ['up', '"K"', '"K"', true], ['right', '"L"', 'the enter action', false]]);
  });
});

const rad = (d: number) => d * Math.PI / 180;
describe('stage 3: the hint flick', () => {
  const keyH = 100, min = 50, stroke = (degrees = 0, length = 100, ms = 90, samples = 6): Stamp[] => Array.from({ length: samples + 1 }, (_, i) => ({ x: 200 + Math.sin(rad(degrees)) * length * i / samples, y: 400 + Math.cos(rad(degrees)) * length * i / samples, t: Math.trunc(ms * i / samples) }));
  const flick = (p: Stamp[]) => keyFlick(p, keyH, min, 'down');
  it('HintFlickTest.kt:48 a quick straight flick down types the hint', () => expect(flick(stroke())).toBe(true));
  it('HintFlickTest.kt:53 a slight lean either way is still a flick', () => expect([flick(stroke(20)), flick(stroke(-20))]).toEqual([true, true]));
  it('HintFlickTest.kt:59 half a key height is enough', () => expect(flick(stroke(0, min))).toBe(true));
  it('HintFlickTest.kt:64 two samples are enough to have a direction', () => expect(flick(stroke(0, 100, 90, 1))).toBe(true));
  it('HintFlickTest.kt:69 a flick that decelerates at the end still counts', () => {
    expect(flick([{ x: 200, y: 400, t: 0 }, { x: 200, y: 470, t: 30 }, { x: 200, y: 495, t: 90 }, { x: 200, y: 500, t: 180 }])).toBe(true);
  });
  it('HintFlickTest.kt:84 an upward stroke is never a hint flick', () => expect(flick(stroke(180))).toBe(false));
  it('HintFlickTest.kt:89 a sideways stroke is left alone', () => expect([flick(stroke(60)), flick(stroke(90))]).toEqual([false, false]));
  it('HintFlickTest.kt:95 too short is a tap that drifted', () => expect(flick(stroke(0, min - 1))).toBe(false));
  it('HintFlickTest.kt:100 too long is a drawn stroke', () => expect(flick(stroke(0, keyH * 2 + 1))).toBe(false));
  it('HintFlickTest.kt:105 a slow drag down is not a flick', () => expect(flick(stroke(0, 100, 251))).toBe(false));
  it('HintFlickTest.kt:110 a wandering path that ends lower is a glide', () => {
    expect(flick([{ x: 200, y: 400, t: 0 }, { x: 260, y: 420, t: 20 }, { x: 140, y: 440, t: 40 }, { x: 200, y: 500, t: 60 }])).toBe(false);
  });
  it('HintFlickTest.kt:123 a single point has no direction', () => expect(flick([{ x: 200, y: 400, t: 0 }])).toBe(false));

  // QWERTY's top two rows, keys 100 wide and 150 tall, the second row set in half a key.
  const qwerty: Rect[] = [...Array.from({ length: 10 }, (_, i) => ({ l: i * 100, t: 0, r: i * 100 + 100, b: 150 })), ...Array.from({ length: 9 }, (_, i) => ({ l: 50 + i * 100, t: 150, r: 150 + i * 100, b: 300 }))];
  const [o, k, d, e] = [qwerty[8], qwerty[17], qwerty[12], qwerty[2]], mid = (r: Rect) => ({ x: (r.l + r.r) / 2, y: (r.t + r.b) / 2 });
  const letterAt = (x: number, y: number) => qwerty.find(r => x >= r.l && x < r.r && y >= r.t && y < r.b) ?? null;
  const line = (from: Rect, x: number, y: number, ms: number): Stamp[] => Array.from({ length: 7 }, (_, i) => ({ x: mid(from).x + (x - mid(from).x) * i / 6, y: mid(from).y + (y - mid(from).y) * i / 6, t: Math.trunc(ms * i / 6) }));
  const onQwerty = (p: Stamp[], from: Rect, dir: 'up' | 'down') => keyFlick(p, from.b - from.t, (from.b - from.t) * 0.5, dir, GLIDE, (x, y) => inAnotherLetterCore({ x, y }, from, letterAt));
  it('HintFlickTest.kt:160 a quick glide from o to k types ok, not the hint', () => {
    for (const ms of [150, 250]) expect(onQwerty(line(o, mid(k).x, mid(k).y, ms), o, 'down')).toBe(false);
  });
  it('HintFlickTest.kt:167 a flick that stops short of the next row still types the hint', () => expect(onQwerty(line(o, mid(o).x, mid(o).y + 100, 120), o, 'down')).toBe(true));
  it('HintFlickTest.kt:173 a flick that overshoots onto the seam below still types the hint', () => expect(onQwerty(line(o, mid(o).x, mid(o).y + 160, 120), o, 'down')).toBe(true));
  it('HintFlickTest.kt:178 a quick glide from d up to e is the word, not the capital', () => expect(onQwerty(line(d, mid(e).x, mid(e).y, 150), d, 'up')).toBe(false));
  it('HintFlickTest.kt:183 the key the stroke began on is not another letter', () => {
    expect(inAnotherLetterCore(mid(o), o, letterAt)).toBe(false);
    expect(inAnotherLetterCore(mid(k), o, letterAt)).toBe(true);
  });
});

