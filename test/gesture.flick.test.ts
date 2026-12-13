// Stage 3, ported from the phone's Kotlin tests (feature/ime/src/test/java/com/wasimaster/wmkeyboard/ime/): FlickResolveTest, FlickLimitsTest, FlickGlideArbiterTest. HintFlickTest is in gesture.hold.test.ts.
// One pixel is one dp. Kotlin's Float maths differs from double only in the last digit, so the cases keep their values.
import { describe, expect, it } from 'vitest';
import { armBearing, arbiter, flickReturned, GLIDE, HALF_KEY_DP, keyFlick, minTravel, resolveFlick, withoutGlide, type Limits } from '../src/lib/gesture/flick';
import type { Rect, Stamp } from '../src/lib/gesture/types';
import { DIRECTIONS } from '../src/schema/key.fields';
import { range } from '../src/lib/preview';

const rad = (d: number) => d * Math.PI / 180, slop = 22, all = new Set(DIRECTIONS), edges = new Set(['left', 'up', 'right', 'down']);
const at = (bearing: number, arms: Set<string>, length = 60) => resolveFlick(Math.sin(rad(bearing)) * length, -Math.cos(rad(bearing)) * length, slop, d => arms.has(d));
const dominant = (b: number) => { const dx = Math.sin(rad(b)), dy = -Math.cos(rad(b)); return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; };

describe('stage 3: which arm', () => {
  it('FlickResolveTest.kt:44 inside the slop nothing is chosen', () => { expect(resolveFlick(10, 10, slop, () => true)).toBeNull(); expect(resolveFlick(0, -21, slop, () => true)).toBeNull(); });
  it('FlickResolveTest.kt:50 a diagonal needs the same travel as an edge', () => expect(resolveFlick(16, -16, slop, () => true)).toBe('up_right'));
  it('FlickResolveTest.kt:57 eight arms split the compass into 45 degree sectors', () => {
    const want: [number, string][] = [[0, 'up'], [22, 'up'], [23, 'up_right'], [67, 'up_right'], [68, 'right'], [135, 'down_right'], [180, 'down'], [225, 'down_left'], [270, 'left'], [315, 'up_left'], [350, 'up']];
    for (const [b, d] of want) expect(at(b, all), `${b}`).toBe(d);
  });
  it('FlickResolveTest.kt:73 four edge arms resolve exactly as the dominant axis did', () => {
    for (let b = 0; b < 360; b++) if ((b - 45) % 90 !== 0) expect(at(b, edges), `${b}`).toBe(dominant(b));
  });
  it('FlickResolveTest.kt:86 an arm the key does not have falls back to the centre', () => {
    const upDown = new Set(['up', 'down']);
    expect([at(270, upDown), at(90, upDown), at(0, new Set())]).toEqual([null, null, null]);
    expect([at(30, upDown), at(200, upDown)]).toEqual(['up', 'down']);
  });
  it('FlickResolveTest.kt:97 a lone corner arm answers to a swipe up to 67 degrees off it', () => {
    const one = new Set(['down_right']);
    for (const b of [135, 90, 180, 200]) expect(at(b, one), `${b}`).toBe('down_right');
    expect([at(45, one), at(270, one)]).toEqual([null, null]);
  });
  it('FlickResolveTest.kt:109 neighbouring arms split the gap between them', () => {
    const two = new Set(['up', 'up_right']);
    expect([at(20, two), at(25, two), at(300, two), at(110, two)]).toEqual(['up', 'up_right', 'up', 'up_right']);
  });
  it('FlickResolveTest.kt:120 the return rule wants more than halfway back', () => {
    expect([flickReturned(100, 0), flickReturned(100, 50), flickReturned(100, 51), flickReturned(100, 100), flickReturned(0, 10)]).toEqual([false, false, true, true, false]);
  });
});

describe('stage 3: how far, how quick', () => {
  const keyH = 56, floor = 12, loose = withoutGlide(300), r = range('flick_distance_dp'), lo = r.min!, hi = r.max!;
  const up = (length: number, degrees = 0, ms = 120): Stamp[] => Array.from({ length: 7 }, (_, i) => ({ x: 200 + Math.sin(rad(degrees)) * length * i / 6, y: 400 - Math.cos(rad(degrees)) * length * i / 6, t: Math.trunc(ms * i / 6) }));
  const flick = (p: Stamp[], l: Limits, dist = 22) => keyFlick(p, keyH, minTravel(keyH, dist, floor), 'up', l);
  const check = (p: Stamp[], l: Limits, ...want: boolean[]) => expect([lo, 22, hi].map(d => flick(p, l, d))).toEqual(want);

  it('FlickLimitsTest.kt:43 the default flick distance is exactly half a key, at any key height', () => {
    expect(r.def).toBe(HALF_KEY_DP);
    for (const h of [32, 41, 56, 73.5, 108, 333]) expect(minTravel(h, 22, floor)).toBe(Math.max(h * 0.5, floor));
  });
  it('FlickLimitsTest.kt:52 flick distance scales the shortest flick and stops at the floor', () => {
    const m = (d: number) => minTravel(keyH, d, floor);
    expect([m(lo), m(11), m(22), m(44), m(hi)].map(v => Math.round(v * 100) / 100)).toEqual([12, 14, 28, 56, 61.09]);
  });
  it('FlickLimitsTest.kt:61 a longer flick distance still leaves room for a flick beside glide typing', () => {
    expect(minTravel(keyH, hi, floor)).toBeLessThan(keyH * 2);
    expect(flick(up(70), GLIDE, hi)).toBe(true);
    expect(flick(up(60), GLIDE, hi)).toBe(false);
  });
  it('FlickLimitsTest.kt:77 a short quick flick', () => { check(up(30), GLIDE, true, true, false); check(up(30), loose, true, true, false); check(up(20), loose, true, false, false); });
  it('FlickLimitsTest.kt:86 a long quick flick', () => { check(up(120), GLIDE, false, false, false); check(up(120), loose, true, true, true); });
  it('FlickLimitsTest.kt:93 a flick that ends on the key above', () => {
    check(up(56), GLIDE, true, true, false);
    check(up(56), loose, true, true, false);
    for (const l of [GLIDE, loose]) expect(keyFlick(up(56), keyH, 28, 'up', l, () => true)).toBe(false);
  });
  it('FlickLimitsTest.kt:104 a slow flick counts until just before the hold', () => {
    check(up(70, 0, 250), GLIDE, true, true, true);
    check(up(70, 0, 270), GLIDE, false, false, false);
    check(up(70, 0, 270), loose, true, true, true);
    check(up(70, 0, 290), loose, false, false, false);
  });
  it('FlickLimitsTest.kt:112 a diagonal flick', () => {
    check(up(70, 29), GLIDE, true, true, true);
    check(up(50, 40), GLIDE, false, false, false);
    check(up(50, 40), loose, true, true, false);
    check(up(100, 44), loose, true, true, true);
    check(up(100, 46), loose, false, false, false);
  });
  it('FlickLimitsTest.kt:125 a tap that slips less than the floor types its letter at every distance', () => {
    for (const d of [0, 20, 40, 45, 90]) check(up(11.5, d), loose, false, false, false);
  });
  it('FlickLimitsTest.kt:132 at the default a tap has to slip half a key upward, as before', () => {
    for (const d of [0, 15, 29, 35, 44, 60]) expect(flick(up(27.5, d), loose), `${d}`).toBe(false);
  });
  it('FlickLimitsTest.kt:140 past the glide cone the lean does not count towards the distance', () => { expect(flick(up(33, 44), loose)).toBe(false); expect(flick(up(40, 44), loose)).toBe(true); });
  it('FlickLimitsTest.kt:146 a stroke there and back is still no flick', () => {
    expect(flick([{ x: 200, y: 400, t: 0 }, { x: 200, y: 340, t: 60 }, { x: 200, y: 370, t: 120 }], loose)).toBe(false);
  });
  it('FlickLimitsTest.kt:158 every flick the glide limits take, the loose ones take too', () => {
    for (const hold of [100, 250, 300, 3000]) for (const len of [28, 40, 80, 112]) for (const d of [0, 15, 29]) for (const ms of [40, 150, 250]) {
      const s = up(len, d, ms);
      if (flick(s, GLIDE)) expect(flick(s, withoutGlide(hold))).toBe(true);
    }
  });
  it('FlickLimitsTest.kt:173 the clock follows the hold between its two ends', () => { expect([0, 250, 300, 3000].map(h => withoutGlide(h).maxMs)).toEqual([250, 250, 280, 500]); });
});

describe('stage 3: a flick or a glided word', () => {
  const w = 100, h = 150, rows = ['azertyuiop', 'qsdfghjklm'];
  const arms: Record<string, string[]> = { a: ['up_right', 'down_right'], e: ['up_right', 'down_left', 'down_right'], t: ['up_right', 'down_left', 'down_right'], d: ['up_right'], l: ['up_right'], p: ['up_right'] };
  const cell = (c: string): Rect => { const row = rows.findIndex(r => r.includes(c)), col = rows[row].indexOf(c); return { l: col * w, t: row * h, r: (col + 1) * w, b: (row + 1) * h }; };
  const letterAt = (x: number, y: number) => { const row = Math.trunc(y / h), col = Math.trunc(x / w); return y >= 0 && x >= 0 && row < rows.length && col < rows[row].length ? cell(rows[row][col]) : null; };
  const centre = (c: string): [number, number] => [(cell(c).l + cell(c).r) / 2, (cell(c).t + cell(c).b) / 2];
  const make = (key: string, onto = false) => arbiter({ down: { x: centre(key)[0], y: centre(key)[1] }, cell: cell(key), has: d => arms[key].includes(d), reach: 1.41 * Math.hypot(w, h), slop: 60, keyW: w, minWordReach: w * 0.65, ontoLetterGlides: onto, at: letterAt });
  const path = (...via: [number, number][]) => via.slice(1).flatMap(([x1, y1], i) => { const [x0, y0] = via[i], n = Math.max(1, Math.trunc(Math.hypot(x1 - x0, y1 - y0) / 10)); return Array.from({ length: n }, (_, s) => ({ x: x0 + (x1 - x0) * (s + 1) / n, y: y0 + (y1 - y0) * (s + 1) / n })); });
  const latch = (a: ReturnType<typeof make>, p: { x: number; y: number }[]) => p.slice(0, -1).findIndex(q => a.step(q));
  const judge = (key: string, p: { x: number; y: number }[], onto = false) => { const a = make(key, onto); return latch(a, p) >= 0 ? 'glide' : a.lift(p[p.length - 1]); };

  it('FlickGlideArbiterTest.kt:85 a corner flick that overshoots into the next key is still the arm', () => expect(judge('d', path(centre('d'), [330, 110]))).toBe('flick'));
  it('FlickGlideArbiterTest.kt:93 a sideways two-letter glide latches as soon as it reaches the second letter', () => {
    const p = path(centre('e'), centre('r')), at = latch(make('e'), p);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(p[at].x).toBeGreaterThanOrEqual(320);
  });
  it('FlickGlideArbiterTest.kt:104 a glide that turns is a glide even when it set off along an arm', () => {
    const p = path(centre('t'), centre('h'), centre('e')), at = latch(make('t'), p);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(p[at].x).toBeLessThan(centre('h')[0]);
  });
  it('FlickGlideArbiterTest.kt:115 words that come back to where they started glide', () => {
    expect(judge('p', path(centre('p'), centre('o'), centre('p')))).toBe('glide');
    expect(judge('l', path(centre('l'), centre('o'), centre('l')))).toBe('glide');
  });
  it('FlickGlideArbiterTest.kt:121 a stroke onto a neighbour along an arm takes the arm unless asked otherwise', () => {
    const p = path(centre('a'), centre('s'));
    expect([judge('a', p), judge('a', p, true)]).toEqual(['flick', 'word']);
  });
  it('FlickGlideArbiterTest.kt:129 out to an arm and back is the arm, for its capital', () => expect(judge('d', path(centre('d'), [310, 140], [265, 200]))).toBe('flick'));
  it('FlickGlideArbiterTest.kt:135 a straight stroke along an arm becomes a glide past the reach', () => {
    const [dx, dy] = centre('d'), p = path([dx, dy], [dx + 0.555 * 300, dy - 0.832 * 300]), at = latch(make('d'), p);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(Math.hypot(p[at].x - dx, p[at].y - dy)).toBeGreaterThan(254);
  });
  it('FlickGlideArbiterTest.kt:147 a short roll inside the key goes back to the key', () => expect(judge('e', path(centre('e'), [290, 75]))).toBe('key'));
  it("FlickGlideArbiterTest.kt:153 corner arms point at the cell's real corner", () => {
    const b = (d: string, ww = w, hh = h) => Math.round(armBearing(d, ww, hh) * 100) / 100;
    expect([b('up_right'), b('down_right'), b('down_left'), b('up_left'), b('right'), b('up_right', w, w)]).toEqual([33.69, 146.31, 213.69, 326.31, 90, 45]);
  });
});
