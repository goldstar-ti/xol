// What went wrong, in plain words with the next step. Never the raw message, which could echo the request.
export function failure(e: unknown): string {
  const s = (e as { status?: number })?.status;
  if (s === 401 || s === 403) return 'Check the key in the Console, then send again.';
  if (s === 429) return 'The API is limiting this key for now. Wait a minute, then send again.';
  if (s && s >= 500) return 'Anthropic is busy right now. Wait a moment, then send again.';
  if (s === 400 && /tool_use|tool_result|alternate|roles?\b/i.test((e as Error).message ?? '')) return 'This thread can no longer continue. Start a new thread, then ask again.';
  if (s === 400) return 'The API refused the request. Check the key has credit in the Console, then send again.';
  if (s) return `The request failed (status ${s}). Check the key in the Console, then send again.`;
  return 'XOL could not reach api.anthropic.com. Check the connection, then send again.';
}
