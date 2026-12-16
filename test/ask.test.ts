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
const { ask, SYSTEM } = await import('../src/lib/ask');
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
  it('words each failure with its next step and never quotes the raw error', () => {
    expect(failure({ status: 401, message: 'sk-ant-test-0000 is bad' })).toBe('Check the key in the Console, then send again.');
    for (const s of [429, 500, 400, 404, undefined]) expect(failure({ status: s, message: 'sk-ant-test-0000' })).toMatch(/send again\.$/);
    expect(failure(new TypeError('Failed to fetch'))).toContain('api.anthropic.com');
  });
});
