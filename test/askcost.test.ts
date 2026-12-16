import { describe, expect, it } from 'vitest';
import { capPrompt, cost, dollars, weekStart, weekly } from '../src/lib/askcost';

describe('ask cost', () => {
  it('prices a known usage from the table', () => {
    expect(cost('claude-opus-5-5', { input_tokens: 1000, output_tokens: 500 })).toBeCloseTo(0.014, 6);
    expect(cost('claude-opus-5-5', { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 1e6 })).toBeCloseTo(0.2, 6);
    expect(cost('claude-haiku-5-5', { input_tokens: 1e6, output_tokens: 1e6 })).toBeCloseTo(0.6, 6);
    expect(cost('unknown', { input_tokens: 5 })).toBe(0);
  });
  it('writes money in dollars', () => expect([dollars(5), dollars(0.014), dollars(0.00012)]).toEqual(['$5.00', '$0.01', '$0.0001']));
  it('starts the week on Monday, local time', () => {
    expect(weekStart(new Date(2026, 11, 14, 0, 0))).toBe('2026-12-14');
    expect(weekStart(new Date(2026, 11, 20, 23, 59))).toBe('2026-12-14');
    expect(weekStart(new Date(2026, 11, 21, 0, 0))).toBe('2026-12-21');
    expect(weekStart(new Date(2027, 0, 3))).toBe('2026-12-28');
  });
  it('drops last week from the running total', () => {
    const s = { week: '2026-12-14', usd: 3 };
    expect(weekly(s, new Date(2026, 11, 20))).toBe(3);
    expect(weekly(s, new Date(2026, 11, 21))).toBe(0);
  });
  it('asks before sending at or over the cap, and not under it', () => {
    expect(capPrompt(4.99, 5)).toBeNull();
    expect(capPrompt(5.12, 5)).toBe("This week's Ask spend is $5.12 of your $5.00 cap. Send anyway?");
    expect(capPrompt(5, 5)).not.toBeNull();
  });
});
