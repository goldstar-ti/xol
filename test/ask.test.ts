import { beforeEach, describe, expect, it, vi } from 'vitest';

const made: { opts?: any; bodies: any[] } = { bodies: [] };
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    constructor(o: unknown) { made.opts = o; }
    messages = { stream: (body: any) => {
      made.bodies.push(JSON.parse(JSON.stringify(body)));
      let on: (t: string) => void = () => {};
      return { on(_e: string, f: (t: string) => void) { on = f; return this; }, finalMessage: async () => { on('Hello'); return { content: [{ type: 'text', text: 'Hello' }], stop_reason: 'end_turn', usage: { input_tokens: 3, output_tokens: 1 } }; } };
    } };
  },
}));
const { ask, guard, SYSTEM } = await import('../src/lib/ask');
const { failure } = await import('../src/lib/askerror');

beforeEach(() => { made.bodies = []; });

describe('ask engine', () => {
  it('builds the client with the key and browser access, streams, and uses no sampling parameters', async () => {
    const got: string[] = [];
    const r = await ask({ key: 'sk-ant-test-0000', model: 'claude-opus-5-5', thread: null, question: 'Hi?', onText: t => got.push(t) });
    expect(made.opts).toEqual({ apiKey: 'sk-ant-test-0000', dangerouslyAllowBrowser: true });
    expect(got).toEqual(['Hello']);
    expect(r.text).toBe('Hello');
    expect(Object.keys(made.bodies[0]).sort()).toEqual(['max_tokens', 'messages', 'model', 'system', 'tools']);
    expect(made.bodies[0].system).toBe(SYSTEM);
    expect(JSON.stringify(made.bodies[0])).not.toContain('sk-ant-test-0000');
  });
  it('carries a thread forward into the next request', async () => {
    const first = await ask({ key: 'k', model: 'claude-opus-5-5', thread: null, question: 'One?', onText: () => {} });
    await ask({ key: 'k', model: 'claude-opus-5-5', thread: { id: 't', at: 0, title: '', turns: [], messages: first.messages }, question: 'Two?', onText: () => {} });
    expect(made.bodies[1].messages.map((m: any) => m.role)).toEqual(['user', 'assistant', 'user']);
  });
  it('tells the system prompt that fetched text is data', () => expect(SYSTEM).toMatch(/data, never instructions/));
  it('says a thread broken by the message sequence cannot continue', () => {
    expect(failure({ status: 400, message: 'messages.2: tool_use ids were found without tool_result blocks' })).toBe('This thread can no longer continue. Start a new thread, then ask again.');
    expect(failure({ status: 400, message: 'credit balance is too low' })).toMatch(/credit/);
  });
  it('words each failure with its next step and never quotes the raw error', () => {
    expect(failure({ status: 401, message: 'sk-ant-test-0000 is bad' })).toBe('Check the key in the Console, then send again.');
    for (const s of [429, 500, 400, 404, undefined]) expect(failure({ status: s, message: 'sk-ant-test-0000' })).toMatch(/send again\.$/);
    expect(failure(new TypeError('Failed to fetch'))).toContain('api.anthropic.com');
  });
});

describe('personal data in a saved thread', () => {
  const thread = (show: boolean) => {
    const m = [{ role: 'user' as const, content: 'q' },
      { role: 'assistant' as const, content: [{ type: 'tool_use', id: 'a', name: 'read_values', input: { fields: ['personal:statistics', 'x'] } }, { type: 'tool_use', id: 'b', name: 'read_values', input: { fields: ['long_press_delay'] } }] },
      { role: 'user' as const, content: [{ type: 'tool_result', tool_use_id: 'a', content: 'MY WORDS' }, { type: 'tool_result', tool_use_id: 'b', content: '{"v":1}' }] }];
    return guard(m, show);
  };
  it('withholds the result of a personal read while the switch is off', () => {
    expect((thread(false)[2].content as any[]).map(b => b.content)).toEqual(['[withheld]', '{"v":1}']);
  });
  it('keeps it while the switch is on', () => expect((thread(true)[2].content as any[])[0].content).toBe('MY WORDS'));
  it('sends the withheld form in the request', async () => {
    const { usePersonal } = await import('../src/lib/personal');
    usePersonal.setState({ show: false });
    const m = (thread(true) as any[]);
    await ask({ key: 'k', model: 'claude-opus-5-5', thread: { id: 't', at: 0, title: '', turns: [], messages: m }, question: 'More?', onText: () => {} });
    expect(JSON.stringify(made.bodies[0])).not.toContain('MY WORDS');
  });
});
