// Stage 5, ported from MultitapCycleTest.kt (app/src/test/java/com/wasimaster/wmkeyboard/core/input/), then the cycle through the machine.
import { describe, expect, it } from 'vitest';
import { start, step } from '../src/lib/gesture/machine';
import { isLive, NO_RUN, press, restart } from '../src/lib/gesture/multitap';
import type { Cfg, Ev, Out, State } from '../src/lib/gesture/types';
import { BLANK_KEY } from '../src/schema/key.fields';
import type { Key } from '../src/lib/types';

const key = (label: string, more: object = {}) => ({ ...BLANK_KEY, label, ...more }) as Key;
const giyeok = key('ㄱㅋ', { output: 'ㄱ', multitap: ['ㅋ', 'ㄲ'] }), nieun = key('ㄴㄹ', { output: 'ㄴ', multitap: ['ㄹ'] }), T = 1000;
const tap = (r: ReturnType<typeof press>) => [r.text, r.replaces];

describe('stage 5: the cycle', () => {
  it('MultitapCycleTest.kt:16 taps of one key walk its cycle and wrap back to the key', () => {
    let r = press(NO_RUN, giyeok, 0, T);
    const seen = [tap(r)];
    for (const t of [100, 200, 300]) { r = press(r.run, giyeok, t, T); seen.push(tap(r)); }
    expect(seen).toEqual([['ㄱ', null], ['ㅋ', 'ㄱ'], ['ㄲ', 'ㅋ'], ['ㄱ', 'ㄲ']]);
  });
  it('MultitapCycleTest.kt:24 a pause longer than the timeout starts a new letter', () => {
    const r = press(NO_RUN, giyeok, 0, T);
    expect([isLive(r.run, 1000, T), isLive(r.run, 1001, T)]).toEqual([true, false]);
    expect(tap(press(r.run, giyeok, 1001, T))).toEqual(['ㄱ', null]);
  });
  it('MultitapCycleTest.kt:32 a timeout changed between taps applies to the next one', () => {
    const r = press(NO_RUN, giyeok, 0, T), b = press(r.run, giyeok, 1500, 2000);
    expect(tap(b)).toEqual(['ㅋ', 'ㄱ']);
    expect(tap(press(b.run, giyeok, 2000, 400))).toEqual(['ㄱ', null]);
  });
  it('MultitapCycleTest.kt:41 a different key starts its own run', () => {
    const r = press(NO_RUN, giyeok, 0, T), n = press(r.run, nieun, 10, T);
    expect([tap(n), tap(press(n.run, nieun, 20, T))]).toEqual([['ㄴ', null], ['ㄹ', 'ㄴ']]);
  });
  it('MultitapCycleTest.kt:48 ending the run makes the next tap fresh', () => {
    press(NO_RUN, giyeok, 0, T);
    expect(isLive(NO_RUN, 1, T)).toBe(false);
    expect(press(NO_RUN, giyeok, 2, T).replaces).toBeNull();
  });
  it('MultitapCycleTest.kt:56 a key with no cycle never opens a run', () => {
    const r = press(press(NO_RUN, giyeok, 0, T).run, key('a'), 10, T);
    expect([tap(r), isLive(r.run, 11, T)]).toEqual([['a', null], false]);
  });
  it('MultitapCycleTest.kt:63 restart begins again at the key', () => {
    let r = press(press(NO_RUN, giyeok, 0, T).run, giyeok, 10, T);
    r = restart(giyeok, 20);
    expect([tap(r), tap(press(r.run, giyeok, 30, T))]).toEqual([['ㄱ', null], ['ㅋ', 'ㄱ']]);
  });
  it('MultitapCycleTest.kt:72 the step says where the run is in the cycle', () => {
    let r = press(NO_RUN, giyeok, 0, T);
    const steps = [r.run.step];
    for (const t of [10, 20, 30]) { r = press(r.run, giyeok, t, T); steps.push(r.run.step); }
    steps.push(press(r.run, nieun, 40, T).run.step);
    expect(steps).toEqual([0, 1, 2, 0, 0]);
  });
});

describe('stage 5: the cycle through the machine', () => {
  const cfg = (k: Key, multitapMs?: number): Cfg => ({ key: k, delayMs: 300, steerDp: 12, slopDp: 24, w: 52, h: 44, columns: 0, multitapMs });
  function taps(c: Cfg, times: number[], extra: Ev[] = []) {
    let s = start(c), out: Out[] = [];
    for (const t of times) for (const e of [{ k: 'down', x: 20, y: 20, t }, { k: 'up', t: t + 30 }, ...extra] as Ev[]) { const r = step(s, e); s = r.state; out = out.concat(r.out); }
    return out.flatMap(o => o.k === 'type' ? [[o.text, o.replaces ?? null]] : []);
  }
  it('taps within the timeout cycle and replace the last character, then a pause starts a new letter', () => {
    expect(taps(cfg(giyeok), [0, 100, 200, 300, 1500])).toEqual([['ㄱ', null], ['ㅋ', 'ㄱ'], ['ㄲ', 'ㅋ'], ['ㄱ', 'ㄲ'], ['ㄱ', null]]);
  });
  it('the multitap timeout from the settings is used, and another key ends the run', () => {
    expect(taps(cfg(giyeok, 300), [0, 400])).toEqual([['ㄱ', null], ['ㄱ', null]]);
    expect(taps(cfg(giyeok), [0, 100], [{ k: 'other' }])).toEqual([['ㄱ', null], ['ㄱ', null]]);
  });
  it('shift capitalises the entry it types, and a flick off the key ends the run', () => {
    const c = cfg(key('a', { multitap: ['b'], flick: { up: 'k' } }));
    let s: State = { ...start(c), shift: 'lock' }, out: Out[] = [];
    for (const e of [{ k: 'down', x: 20, y: 20, t: 0 }, { k: 'up', t: 30 }, { k: 'down', x: 20, y: 20, t: 100 }, { k: 'up', t: 130 }] as Ev[]) { const r = step(s, e); s = r.state; out = out.concat(r.out); }
    expect(out.flatMap(o => o.k === 'type' ? [o.text] : [])).toEqual(['A', 'B']);
    expect(taps(c, [0], [{ k: 'down', x: 20, y: 20, t: 40 }, { k: 'move', x: 20, y: -10, t: 60 }, { k: 'up', t: 80 }, { k: 'down', x: 20, y: 20, t: 90 }, { k: 'up', t: 100 }])).toEqual([['a', null], ['k', null], ['a', null]]);
  });
});
