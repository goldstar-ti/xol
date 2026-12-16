import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { loadEnv } from '../scripts/helpgen/env.mjs';

let dir = '';
function load(text: string, env: Record<string, string> = {}) {
  dir = mkdtempSync(join(tmpdir(), 'helpgen-env-'));
  writeFileSync(join(dir, '.env.local'), text);
  loadEnv(dir, env);
  return env.ANTHROPIC_API_KEY;
}
afterEach(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

describe('loadEnv', () => {
  it('reads a key, with or without quotes', () => {
    expect(load('ANTHROPIC_API_KEY=abc\n')).toBe('abc');
    expect(load('  ANTHROPIC_API_KEY = "abc"  \r\n')).toBe('abc');
  });
  it('leaves an empty or commented line unset', () => {
    expect(load('ANTHROPIC_API_KEY=\n')).toBeUndefined();
    expect(load('# ANTHROPIC_API_KEY=abc\n')).toBeUndefined();
  });
  it('never takes the next line as the key', () => {
    expect(load('ANTHROPIC_API_KEY=\n# a note\nOTHER=1\n')).toBeUndefined();
  });
  it('keeps a key already in the environment', () => {
    expect(load('ANTHROPIC_API_KEY=file\n', { ANTHROPIC_API_KEY: 'shell' })).toBe('shell');
  });
});
