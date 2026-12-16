// The shapes the Ask box shares with the Messages API. Declared here, not imported from the SDK, so the SDK's types stay out of the app build and its chunk.
import type { Usage } from './askcost';

export type Tool = { name: string; description: string; eager_input_streaming?: boolean; input_schema: { type: 'object'; properties: Record<string, object>; required: string[] } };
export type Block = { type: string; id?: string; name?: string; input?: unknown; text?: string; tool_use_id?: string; content?: string; is_error?: boolean; [k: string]: unknown };
export type Msg = { role: 'user' | 'assistant'; content: string | Block[] };
export type Body = { model: string; max_tokens: number; system: string; tools: Tool[]; messages: Msg[] };
export type Reply = { content: Block[]; stop_reason: string | null; usage: Usage; stop_details?: { category?: string | null; explanation?: string | null } | null };
// Sends one request, calling onText with each streamed piece of the answer, and resolves with the finished message.
export type Send = (body: Body, onText: (t: string) => void) => Promise<Reply>;
