import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { range, scale, write } from '../src/lib/preview';
import { AXIS } from '../src/ui/widgets/kit';
import { FIELDS, lit, MAIN, MORE, ticks } from '../src/ui/widgets/Timing';

describe('timing lanes', () => {
  it('has ranges for every field and no field in two lanes', () => {
    expect(new Set(FIELDS).size).toBe(FIELDS.length);
    for (const f of FIELDS) expect(range(f), f).toBeDefined();
    expect(MAIN.map(l => l.label)).toContain('Key repeat');
    expect(MORE).toHaveLength(8);
  });
  it('writes only its own key from each lane', () => {
    for (const lane of [...MAIN, ...MORE]) for (const f of lane.f) {
      const next = produce({ settings: {} as Record<string, any> }, d => { write(d, f, 200); });
      expect(Object.keys(next.settings), lane.label).toEqual([f]);
    }
  });
  it('keeps the written value inside the field range', () => {
    const next = produce({ settings: {} as Record<string, any> }, d => { write(d, 'key_popup_min_duration', 900); });
    expect(next.settings.key_popup_min_duration.value).toBe(300);
  });
});

describe('scale', () => {
  it('maps values to px and back, snapped to the step', () => {
    const [toPx, toVal] = scale({ min: 0, max: 1000, step: 10 }, 400);
    expect(toPx(500)).toBe(200);
    expect(toVal(203)).toBe(510);
    expect(toVal(-50)).toBe(0);
    expect(toVal(900)).toBe(1000);
  });
  it('uses the widget axis when the field has no range', () => {
    const [toPx, toVal] = scale(undefined, 100);
    expect(toPx(AXIS.max)).toBe(100);
    expect(toVal(33.3)).toBe(330);
  });
});

describe('clock and ticks', () => {
  it('lights a lane once its moment has passed', () => {
    expect(lit(null, 0)).toBe(false);
    expect(lit(299, 300)).toBe(false);
    expect(lit(300, 300)).toBe(true);
  });
  it('marks the repeat interval after the start delay', () => {
    expect(ticks(300, 100)).toEqual([400, 500, 600, 700, 800, 900, 1000]);
    expect(ticks(900, 200)).toEqual([]);
  });
});
