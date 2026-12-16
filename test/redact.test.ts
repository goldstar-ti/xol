import { describe, expect, it } from 'vitest';
import { credentials, loadFields, scrub, WITHHELD, withheld } from '../src/lib/redact';

const creds = new Set(['ai_anthropic_key', 'ai_mcp_headers']);

describe('redaction', () => {
  it('withholds credential fields and keys matching the secret pattern', () => {
    expect(['ai_anthropic_key', 'ai_mcp_headers', 'my_api_key', 'x_token', 'a_password', 'plain'].map(k => withheld(k, creds))).toEqual([true, true, true, true, true, false]);
  });
  it('withholds token-shaped values wherever they sit', () => {
    const out = scrub({ a: 'sk-ant-test-0000', b: ['ghp_abc', 'xoxb-1', 'AIzaX', 'fine'], c: { d: 'A'.repeat(41), e: 'A'.repeat(40) } }, creds);
    expect(out).toEqual({ a: WITHHELD, b: [WITHHELD, WITHHELD, WITHHELD, 'fine'], c: { d: WITHHELD, e: 'A'.repeat(40) } });
  });
  it('withholds a nested value under a secret key', () => expect(scrub({ s: { my_secret: { x: 1 } } }, creds)).toEqual({ s: { my_secret: WITHHELD } }));
  it('leaves ordinary values alone', () => expect(scrub({ n: 3, t: 'hello world', b: true, z: null }, creds)).toEqual({ n: 3, t: 'hello world', b: true, z: null }));
  it('withholds a secret inside a JSON string, and returns other JSON text untouched', () => {
    expect(scrub({ s: '{"api_key":"abc","n":1}' }, creds)).toEqual({ s: `{"api_key":"${WITHHELD}","n":1}` });
    expect(scrub({ s: '[1, 2]' }, creds)).toEqual({ s: '[1, 2]' });
  });
  it('reads the credential class from the key bridge', async () => {
    const c = credentials(await loadFields());
    expect(c.has('ai_anthropic_key')).toBe(true);
    expect(c.size).toBeGreaterThan(20);
  });
});
