import { beforeEach, describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { useStore } from '../src/lib/store';
import { useRun } from '../src/lib/wizardrun';
import { DEMO } from '../src/ui/wizard/demo';

const config = JSON.stringify({ format: 'wmkeyboard-config', version: 1, appVersion: 1, sections: { settings: { custom_layouts: { type: 'string', value: '[]' } }, themes: [{ id: 't', name: 'T' }], statistics: {} } });
const st = () => useStore.getState(), run = () => useRun.getState();
const put = (k: string, v: number) => st().edit(d => { d.settings[k] = { type: 'int', value: v }; });
const handle = () => { st().beginDrag(); for (let i = 0; i < 3; i++) put('long_press_delay', 100 + i); st().endDrag(); };

describe('group bracket', () => {
  beforeEach(() => st().open(parse(config), 'a.wmconfig.json'));
  it('undoes fifty edits and three drag brackets in one step', () => {
    st().beginGroup();
    for (let i = 1; i <= 50; i++) put('long_press_delay', i * 10);
    handle(); handle(); handle();
    st().undo();
    expect(st().past).toHaveLength(0);
    st().endGroup();
    expect(st().past).toHaveLength(1);
    st().undo();
    expect(st().doc!.settings.long_press_delay).toBeUndefined();
  });
  it('leaves history alone for an empty group and refuses undo while open', () => {
    put('key_height', 50);
    st().beginGroup(); st().undo(); st().redo(); st().endGroup();
    expect(st().past).toHaveLength(1);
    expect(st().doc!.settings.key_height?.value).toBe(50);
  });
});

describe('wizard run', () => {
  beforeEach(() => { st().open(parse(config), 'a.wmconfig.json'); put('key_height', 50); useRun.setState({ wizard: null }); });
  const goal = (g: string) => { run().begin(DEMO); run().choose(g); };

  it('shows only the chosen goal steps, the rest as more', () => {
    goal('press');
    expect(run().wizard!.steps.map(s => s.id)).toEqual(['delay', 'height']);
    run().cancel();
  });
  it('Cancel after edits in two steps restores the document and history exactly', () => {
    st().set({ sel: ['0:1'] });
    const doc = st().doc, past = st().past;
    goal('both');
    put('long_press_delay', 300); run().next(); put('key_height', 70); run().next();
    expect(run().dirty()).toBe(true);
    run().cancel();
    expect(st().doc).toEqual(doc); expect(st().past).toBe(past); expect(st().future).toEqual([]); expect(run().wizard).toBeNull(); expect(st().group).toBe(false); expect(st().sel).toEqual(['0:1']);
  });
  it('makes one undo step per step that changed something', () => {
    const before = st().past.length;
    goal('both');
    put('long_press_delay', 300); put('long_press_delay', 310); run().next(); run().next();
    run().finish();
    expect(st().past.length - before).toBe(1);
    st().undo();
    expect(st().doc!.settings.long_press_delay).toBeUndefined();
  });
  it('counts both steps when both change', () => {
    const before = st().past.length;
    goal('both');
    put('long_press_delay', 300); run().next(); put('key_height', 70); run().next(); run().finish();
    expect(st().past.length - before).toBe(2);
  });
  it('reverts unticked areas and keeps ticked ones on Finish', () => {
    goal('both');
    put('long_press_delay', 300); run().next(); put('key_height', 70); run().next();
    run().toggle('settings.key_height');
    run().finish();
    expect(st().doc!.settings.long_press_delay?.value).toBe(300);
    expect(st().doc!.settings.key_height?.value).toBe(50);
    expect(run().wizard).toBeNull();
  });
  it('compares without touching history and puts the edits back', () => {
    goal('both'); put('long_press_delay', 300);
    const edited = st().doc, past = st().past, future = st().future;
    run().compare(true);
    expect(st().doc!.settings.long_press_delay).toBeUndefined();
    expect(st().past).toBe(past); expect(st().future).toBe(future);
    run().compare(false);
    expect(st().doc).toBe(edited); expect(st().past).toBe(past);
    run().cancel();
  });
});
