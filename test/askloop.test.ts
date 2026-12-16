import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUT, loop, REFUSED } from '../src/lib/askloop';
import { run, TOOLS, type Ctx, type Data } from '../src/lib/asktools';
import type { Block, Reply, Send } from '../src/lib/asktypes';
import { sectionOf } from '../src/lib/help';
import { buildFallback } from '../src/lib/helpfallback';
import { parse } from '../src/lib/io';
import { loadFields } from '../src/lib/redact';

const usage = { input_tokens: 10, output_tokens: 5 };
const say = (text: string, stop = 'end_turn'): Reply => ({ content: [{ type: 'text', text }], stop_reason: stop, usage });
const call = (name: string, input: unknown, id = 'tu1'): Reply => ({ content: [{ type: 'tool_use', id, name, input }], stop_reason: 'tool_use', usage });
const script = (...replies: Reply[]): Send => async (_b, onText) => { const r = replies.shift()!; for (const b of r.content) if (b.text) onText(b.text); return r; };
const job = (send: Send, exec: (n: string, i: unknown) => Promise<string> = async () => 'result') => ({ send, exec, model: 'claude-opus-5-5', system: 'sys', tools: TOOLS, messages: [{ role: 'user' as const, content: 'How do I turn on glide typing?' }], onText: () => {} });

describe('a cut-off answer with a tool call', () => {
  it('answers each unrun tool_use with an error result so the thread stays valid', async () => {
    const cut: Reply = { content: [{ type: 'text', text: 'Let me' }, { type: 'tool_use', id: 'x1', name: 'search_manual', input: {} }, { type: 'tool_use', id: 'x2', name: 'read_help', input: {} }], stop_reason: 'max_tokens', usage };
    const r = await loop(job(script(cut)));
    expect(r.note).toBe(CUT);
    const last = r.messages.at(-1)!;
    expect(last.role).toBe('user');
    expect(last.content).toEqual(['x1', 'x2'].map(id => ({ type: 'tool_result', tool_use_id: id, content: 'The answer was cut off before this tool ran.', is_error: true })));
  });
  it('leaves a cut-off answer with no tool call as it was', async () => {
    const r = await loop(job(script(say('Part', 'max_tokens'))));
    expect(r.messages.at(-1)!.role).toBe('assistant');
  });
});

describe('ask loop spend', () => {
  it('reports each step\'s usage as it arrives, so a later failure keeps what was spent', async () => {
    const replies = [call('search_manual', { query: 'a' }, 't1'), call('search_manual', { query: 'b' }, 't2')];
    const send: Send = async (_b, onText) => { const r = replies.shift(); if (!r) throw Object.assign(new Error('boom'), { status: 500 }); for (const b of r.content) if (b.text) onText(b.text); return r; };
    const seen: unknown[] = [];
    await expect(loop({ ...job(send), onUsage: u => seen.push(u) })).rejects.toThrow('boom');
    expect(seen).toEqual([usage, usage]);
  });
});

describe('ask loop', () => {
  it('runs a tool call, sends its result in the second request, then returns the text', async () => {
    const seen: string[] = [];
    const r = await loop({ ...job(script(call('search_manual', { query: 'glide' }), say('Open Typing, then Gestures.')), async (n, i) => { seen.push(`${n} ${JSON.stringify(i)}`); return 'found it'; }), onText: t => seen.push(t) });
    expect(r.text).toBe('Open Typing, then Gestures.');
    expect(seen).toEqual(['search_manual {"query":"glide"}', 'Open Typing, then Gestures.']);
    expect(r.bodies.length).toBe(2);
    expect(r.bodies[0].messages.length).toBe(1);
    const second = r.bodies[1].messages;
    expect(second.map(m => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(second[2].content).toEqual([{ type: 'tool_result', tool_use_id: 'tu1', content: 'found it' }]);
    expect(r.usage.length).toBe(2);
    expect(r.note).toBeUndefined();
  });
  it('records each body as it was sent, even though the history grows afterwards', async () => {
    const r = await loop(job(script(call('x', {}), say('done'))));
    expect(r.bodies[0].messages.length).toBe(1);
    expect(r.messages.length).toBe(4);
  });
  it('sends a failing tool back as an error result and carries on', async () => {
    const r = await loop(job(script(call('x', {}), say('Sorry.')), async () => { throw new Error('No such page.'); }));
    expect(r.bodies[1].messages[2].content).toEqual([{ type: 'tool_result', tool_use_id: 'tu1', content: 'No such page.', is_error: true }]);
    expect(r.text).toBe('Sorry.');
  });
  it('stops at a refusal without running tools or keeping the refused turn', async () => {
    let ran = false;
    const refused: Reply = { content: [{ type: 'tool_use', id: 'a', name: 'x', input: {} }], stop_reason: 'refusal', usage };
    const r = await loop(job(script(refused), async () => { ran = true; return ''; }));
    expect(ran).toBe(false);
    expect(r.note).toBe(REFUSED);
    expect(r.messages.length).toBe(1);
    expect(r.bodies.length).toBe(1);
  });
  it('says so when the answer is cut off, and when it never finishes', async () => {
    expect((await loop(job(script(say('Part of', 'max_tokens'))))).note).toBe(CUT);
    const forever = async (): Promise<Reply> => call('x', {});
    const r = await loop({ ...job(forever), steps: 3 });
    expect(r.bodies.length).toBe(3);
    expect(r.note).toMatch(/more steps/);
  });
  it('runs several tool calls from one turn together, in one user message', async () => {
    const two: Reply = { content: [{ type: 'tool_use', id: 'a', name: 'x', input: {} }, { type: 'tool_use', id: 'b', name: 'y', input: {} }], stop_reason: 'tool_use', usage };
    const r = await loop(job(script(two, say('ok'))));
    expect((r.bodies[1].messages[2].content as Block[]).map(b => b.tool_use_id)).toEqual(['a', 'b']);
  });
});

const SECRETS = ['sk-ant-test-0000', 'hunter2-plain', 'A'.repeat(50), 'tok-private-123'];
function fixture(personal: boolean) {
  const doc = parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
  doc.settings.ai_anthropic_key = { type: 'string', value: SECRETS[0] };
  doc.settings.my_service_key = { type: 'string', value: SECRETS[1] };
  doc.settings.pasted_note = { type: 'string', value: SECRETS[2] };
  const ctx: Ctx = { doc, themeId: doc.themes[0].id, personal, sections: [{ name: 'dictionary', value: { words: ['pelican'], api_token: SECRETS[3] } }] };
  const data: Data = { search: async () => [], page: async () => undefined, section: sectionOf, entry: async id => buildFallback(id), fields: loadFields, ctx: () => ctx };
  return data;
}

describe('what the client sends', () => {
  for (const personal of [false, true]) it(`holds no withheld value in any request body with Show personal data ${personal ? 'on' : 'off'}`, async () => {
    const data = fixture(personal), fields = ['ai_anthropic_key', 'my_service_key', 'pasted_note', 'key_gap_scale', 'personal:dictionary'];
    const r = await loop({ ...job(script(call('read_values', { fields }), say('Done.'))), exec: (n, i) => run(n, i, data) });
    const sent = JSON.stringify(r.bodies);
    for (const s of SECRETS) expect(sent).not.toContain(s);
    expect(sent).toContain('[withheld]');
    expect(sent.includes('pelican')).toBe(personal);
  });
});
