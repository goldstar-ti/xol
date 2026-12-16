import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { approve, exportNotes, group, load, KEY, readiness, reviewSample, save, saveEdit, saveNote, view, type State } from '../src/lib/helpreview';
import type { Entry } from '../src/lib/helptypes';
// @ts-expect-error a plain script with no types
import { main } from '../scripts/helpgen/main.mjs';

const sample = JSON.parse(readFileSync('fixtures/public/help/help.sample.json', 'utf8')) as { sample: boolean; entries: Record<string, Entry> };
const [a, b, c] = Object.values(sample.entries);
let work: string, lines: string[];
const run = (file: string) => main(['apply', file], { repo: '.', work, log: (m: string) => lines.push(m) });
const area = () => JSON.parse(readFileSync(join(work, 'src/schema/help/sample.json'), 'utf8')) as Record<string, Entry & { generated?: unknown }>;
const notes = (s: State) => { const f = join(work, 'notes.json'); writeFileSync(f, JSON.stringify(exportNotes(s))); return f; };

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'help-'));  lines = [];
  mkdirSync(join(work, 'src/schema/help'), { recursive: true });
  writeFileSync(join(work, 'src/schema/help/sample.json'), JSON.stringify(sample.entries));
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

describe('help review', () => {
  it('marks the fixture as a sample of three entries', () => { expect(sample.sample).toBe(true); expect([a.status, b.status, c.status]).toEqual(['checked', 'flagged', 'draft']); });

  it('groups the sample by status with the right counts', () => {
    const counts = Object.fromEntries(group(Object.values(sample.entries), {}).map(g => [g.status, g.entries.length]));
    expect(counts).toEqual({ draft: 1, checked: 1, flagged: 1, refused: 0, edited: 0, approved: 0, stale: 0 });
    expect(group([a, b, c], {}, 'buzz').flatMap(g => g.entries).map(e => e.id)).toEqual([b.id]);
  });

  it('moves an entry to edited or approved in the list, and ignores a record against an older source', () => {
    let s = saveEdit({}, a, 'sample', { summary: 'New.' });
    s = approve(s, b, 'sample');
    const by = Object.fromEntries(group([a, b, c], s).map(g => [g.status, g.entries.map(e => e.id)]));
    expect(by.edited).toEqual([a.id]); expect(by.approved).toEqual([b.id]);
    expect(view({ ...a, sourceHash: 'other' }, s)).toEqual({ ...a, sourceHash: 'other' });
  });

  it('keeps its state in localStorage under wmks.helpreview', () => {
    const mem = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) } });
    save(approve({}, a, 'sample'));
    expect(KEY).toBe('wmks.helpreview'); expect(mem.has(KEY)).toBe(true); expect(load()[a.id].approve).toBe(true);
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('exports only the fields of the notes format', () => {
    const s = saveNote(saveEdit(approve({}, a, 'sample'), b, 'sample', { summary: 'S', tryIt: 'T', values: [{ value: 'On', meaning: 'M' }] }), c, 'sample', 'Did not help.');
    const out = exportNotes(s, new Date('2026-01-02T03:04:00Z'));
    expect(Object.keys(out)).toEqual(['format', 'version', 'at', 'entries']);
    expect(out).toMatchObject({ format: 'xol-help-notes', version: 1, at: '2026-01-02T03:04:00.000Z' });
    for (const e of out.entries) expect(Object.keys(e).every(k => ['id', 'area', 'sourceHash', 'approve', 'edit', 'note'].includes(k))).toBe(true);
    expect(out.entries.map(e => e.id)).toEqual([a.id, b.id, c.id]);
  });

  it('applies an edit and an approval from the notes to a copy of the area file and leaves the rest', async () => {
    const f = notes(approve(saveEdit({}, a, 'sample', { summary: 'Sets the arrow row height in dp.' }), b, 'sample'));
    expect(await run(f)).toBe(0);
    const out = area();
    expect(out[a.id]).toMatchObject({ summary: 'Sets the arrow row height in dp.', status: 'edited', generated: { summary: a.summary, tryIt: a.tryIt } });
    expect(out[b.id]).toEqual({ ...b, status: 'approved' });
    expect(out[c.id]).toEqual(c);
    expect(readFileSync(join(work, '.helpgen/notes/notes.json'), 'utf8')).toContain('xol-help-notes');
  });

  it('reports a note whose source hash has changed and applies nothing for it', async () => {
    const f = notes(saveEdit({}, a, 'sample', { summary: 'Late.' }));
    const file = JSON.parse(readFileSync(join(work, 'src/schema/help/sample.json'), 'utf8')); file[a.id].sourceHash = 'changed';
    writeFileSync(join(work, 'src/schema/help/sample.json'), JSON.stringify(file));
    await run(f);
    expect(lines.join('\n')).toMatch(/sample-0001 then, changed now/);
    expect(area()[a.id].summary).toBe(a.summary);
  });
});

describe('review sample and readiness', () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ ...a, id: `setting:s${i}`, sourceHash: `h${i}`, status: i === 3 ? 'flagged' as const : 'checked' as const }));
  it('shows 30 entries for a big area plus every flagged one, the same 30 every time', () => {
    const s = reviewSample(many, 'look');
    expect(s.length).toBeGreaterThanOrEqual(30);
    expect(s.length).toBeLessThanOrEqual(31);
    expect(s.map(e => e.id)).toContain('setting:s3');
    expect(reviewSample(many, 'look').map(e => e.id)).toEqual(s.map(e => e.id));
  });
  it('shows every entry of a small area', () => expect(reviewSample([a, b, c], 'sample')).toHaveLength(3));
  it('counts approved sample entries and flagged entries left', () => {
    expect(readiness('look', many, {})).toBe('Look: 0 of 30 sample entries approved, 1 flagged left. Approve the rest, export the notes, run npm run helpgen -- apply <notes>, then npm run helpgen -- release look.');
    const s = approve({}, many[0], 'look');
    const ids = reviewSample(many, 'look');
    expect(readiness('look', many, s)).toMatch(ids.some(e => e.id === many[0].id) ? /^Look: 1 of 30/ : /^Look: 0 of 30/);
  });
  it('says an area is released from releases.json', () => expect(readiness('look', many, {}, '2026-12-16T00:00:00.000Z')).toBe('Look is released.'));
});
