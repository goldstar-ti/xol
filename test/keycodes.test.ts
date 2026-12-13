import { describe, expect, it } from 'vitest';
import { CODES, EVENT_CODES, findCodes, nameOf } from '../src/lib/keycodes';
import { TEMPLATES } from '../src/schema/key.fields';

describe('key codes', () => {
  it('records a source for every entry and keeps names and numbers unique', () => {
    expect(CODES.every(c => c.source.length > 0)).toBe(true);
    expect(new Set(CODES.map(c => c.code)).size).toBe(CODES.length);
    expect(new Set(CODES.map(c => c.name)).size).toBe(CODES.length);
  });
  it('maps the browser key names the way Android numbers them', () => {
    expect(EVENT_CODES.KeyA).toBe(29); expect(EVENT_CODES.KeyZ).toBe(54); expect(EVENT_CODES.Digit0).toBe(7); expect(EVENT_CODES.Tab).toBe(61);
    expect([EVENT_CODES.ArrowUp, EVENT_CODES.ArrowDown, EVENT_CODES.ArrowLeft, EVENT_CODES.ArrowRight]).toEqual([19, 20, 21, 22]);
    expect(EVENT_CODES.Escape).toBeUndefined();
  });
  it('agrees with the key templates', () => {
    for (const t of TEMPLATES) if (t.key.action?.type === 'send_key') expect(CODES.some(c => c.code === t.key.action!.keyCode)).toBe(true);
    expect(nameOf(61)).toBe('Tab'); expect(nameOf(111)).toBe('Escape'); expect(nameOf(9999)).toBeUndefined();
  });
  it('finds by name or by number', () => {
    expect(findCodes('arrow').map(c => c.code).sort()).toEqual([19, 20, 21, 22]);
    expect(findCodes('61').map(c => c.name)).toEqual(['Tab']);
    expect(findCodes('').length).toBe(CODES.length);
  });
});
