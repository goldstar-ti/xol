import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parse } from '../src/lib/io';
import { useStore } from '../src/lib/store';

const config = JSON.stringify({ format: 'wmkeyboard-config', version: 1, appVersion: 1, sections: { settings: { custom_layouts: { type: 'string', value: '[]' } }, themes: [{ id: 't', name: 'T' }], statistics: {} } });
const st = () => useStore.getState();
const put = (v: number) => st().edit(d => { d.settings.long_press_delay = { type: 'int', value: v }; });
const val = () => st().doc!.settings.long_press_delay?.value;

describe('drag bracket', () => {
  beforeEach(() => st().open(parse(config), 'a.wmconfig.json'));
  it('undoes fifty edits to an unset field in one step', () => {
    st().beginDrag();
    for (let i = 1; i <= 50; i++) put(i * 10);
    expect(val()).toBe(500);
    st().endDrag();
    expect(st().past).toHaveLength(1);
    st().undo();
    expect(val()).toBeUndefined();
    st().redo();
    expect(val()).toBe(500);
  });
  it('leaves history intact when a drag makes no edit or is abandoned', () => {
    put(100);
    st().beginDrag(); st().endDrag();
    expect(st().past).toHaveLength(1);
    st().beginDrag(); put(200);
    st().beginDrag(); st().endDrag();
    expect(st().past).toHaveLength(2);
    st().undo();
    expect(val()).toBe(100);
  });
  it('keeps one step per drag even when edits are over a second apart', () => {
    vi.useFakeTimers();
    st().beginDrag(); put(1); vi.advanceTimersByTime(3000); put(2); st().endDrag();
    vi.useRealTimers();
    expect(st().past).toHaveLength(1);
  });
  it('is called by Handle on pointer down, up, cancel, lost capture and key press', () => {
    const src = readFileSync('src/ui/wb.tsx', 'utf8'), handle = src.slice(src.indexOf('export function Handle'));
    expect(handle).toMatch(/onPointerDown=[^\n]*beginDrag\(\)/);
    expect(handle).toMatch(/finish = [^\n]*endDrag\(\)/);
    for (const ev of ['onPointerUp', 'onPointerCancel', 'onLostPointerCapture']) expect(handle).toMatch(new RegExp(`${ev}=\\{finish\\}`));
    expect(handle).toMatch(/onKeyDown=[^\n]*beginDrag\(\)[^\n]*endDrag\(\)/);
  });
});
