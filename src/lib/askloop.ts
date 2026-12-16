// The tool loop on the Messages API, run in the browser. The send function is injected, so tests need no network and no SDK.
// Every request body is recorded as sent, for the What was sent dialog.
import type { Usage } from './askcost';
import type { Block, Body, Msg, Send, Tool } from './asktypes';

export type Result = { messages: Msg[]; bodies: Body[]; usage: Usage[]; text: string; note?: string };
export type Job = { send: Send; exec(name: string, input: unknown): Promise<string>; model: string; system: string; tools: Tool[]; messages: Msg[]; onText(t: string): void; steps?: number; onUsage?(u: Usage): void };

export const REFUSED = 'Claude declined to answer this. Rephrase the question, then send again.';
export const CUT = 'The answer was cut off. Ask for a shorter answer, then send again.';
export const LONG = 'The question needed more steps than one answer allows. Ask for one part of it, then send again.';
const UNRUN = 'The answer was cut off before this tool ran.';
const MAX_TOKENS = 16000;

export async function loop(j: Job): Promise<Result> {
  const messages = [...j.messages], bodies: Body[] = [], usage: Usage[] = [];
  let text = '', note: string | undefined;
  for (let step = 0; step < (j.steps ?? 10); step++) {
    const body: Body = { model: j.model, max_tokens: MAX_TOKENS, system: j.system, tools: j.tools, messages };
    bodies.push(JSON.parse(JSON.stringify(body)));
    let fresh = true;
    const reply = await j.send(body, t => { const lead = fresh && text ? '\n\n' : ''; fresh = false; text += lead + t; j.onText(lead + t); });
    usage.push(reply.usage); j.onUsage?.(reply.usage);
    const uses = reply.content.filter(b => b.type === 'tool_use');
    if (reply.stop_reason === 'refusal') { note = REFUSED; break; }
    messages.push({ role: 'assistant', content: reply.content });
    if (reply.stop_reason === 'max_tokens') {
      if (uses.length) messages.push({ role: 'user', content: uses.map(u => ({ type: 'tool_result', tool_use_id: u.id, content: UNRUN, is_error: true })) });
      note = CUT; break;
    }
    if (reply.stop_reason !== 'tool_use' || !uses.length) return { messages, bodies, usage, text };
    const results: Block[] = await Promise.all(uses.map(async u => {
      try { return { type: 'tool_result', tool_use_id: u.id, content: await j.exec(u.name ?? '', u.input) }; }
      catch (e) { return { type: 'tool_result', tool_use_id: u.id, content: e instanceof Error ? e.message : 'The tool failed.', is_error: true }; }
    }));
    messages.push({ role: 'user', content: results });
    if (step === (j.steps ?? 10) - 1) note = LONG;
  }
  return { messages, bodies, usage, text, note };
}
