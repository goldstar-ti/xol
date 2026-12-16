// Credentials: the SDK's own chain (an `ant auth login` sign-in), else ANTHROPIC_API_KEY from .env.local. Nothing here prints or stores a key.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export function loadEnv(work, env = process.env) {
  const f = join(work, '.env.local');
  if (env.ANTHROPIC_API_KEY || !existsSync(f)) return;
  // [ \t] only, never \s: \s crosses a line break, so an empty "ANTHROPIC_API_KEY=" would take the next line as the key.
  const m = readFileSync(f, 'utf8').match(/^[ \t]*ANTHROPIC_API_KEY[ \t]*=[ \t]*(\S[^\r\n]*?)[ \t]*\r?$/m);
  const key = m?.[1].replace(/^["']|["']$/g, '');
  if (key) env.ANTHROPIC_API_KEY = key;
}

export function hasCredentials(env = process.env, home = homedir()) {
  const dir = join(home, '.config', 'anthropic');
  return Boolean(env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN || (existsSync(dir) && readdirSync(dir).length));
}

export const NEED_SIGN_IN = 'No credentials found. Sign in with `ant auth login`, or add a line ANTHROPIC_API_KEY=<your key> to .env.local in the project folder (git ignores that file). Nothing was sent.';
