import { describe, expect, it } from 'vitest';
import { credentials, loadFields, NOT_SECRET, scrub, WITHHELD, withheld } from '../src/lib/redact';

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
  it('matches secret names in any case and in the wider word list', () => {
    expect(['API_KEY', 'AuthToken', 'client_secret', 'Passwd', 'bearer_value', 'my_credential', 'auth_header'].map(k => withheld(k, new Set()))).toEqual(Array(7).fill(true));
  });
  it('keeps the listed plain words and the key_ layout settings readable', () => {
    expect(NOT_SECRET).toEqual(['keyboard', 'hotkey', 'keyword', 'keys']);
    expect(['keyboard_alignment', 'hw_suggestion_hotkeys', 'smart_tool_keywords', 'high_contrast_keys', 'key_height', 'key_popup_radius', 'theme.keyCornerRadiusDp'].map(k => withheld(k, new Set()))).toEqual(Array(7).fill(false));
  });
  it('withholds a URL with credentials, a signed query and a Bearer value', () => {
    const out = scrub({ a: 'https://user:pw@example.com/x', b: 'https://example.com/?key=abc', c: 'https://e.com/?a=1&access_token=z', d: 'Bearer abc', e: 'https://example.com/page?x=1' }, creds);
    expect(out).toEqual({ a: WITHHELD, b: WITHHELD, c: WITHHELD, d: WITHHELD, e: 'https://example.com/page?x=1' });
  });
});
