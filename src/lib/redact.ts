// What the Ask box may read. Every field classed credential, every key the Your data card treats as secret and every value shaped like a token is withheld.
import { SECRET } from './personal';

export const WITHHELD = '[withheld]';
type Map = Record<string, { cls: string; title: string }>;

const TOKEN = /^(sk-|ghp_|xox|AIza|Bearer )/, LONG = /^[A-Za-z0-9+/_=-]{41,}$/, URLSECRET = /\/\/[^/\s]*@|[?&](key|token|auth|sig|signature|access_token)=/i;
export const looksSecret = (v: unknown) => typeof v === 'string' && (TOKEN.test(v) || LONG.test(v) || URLSECRET.test(v));

// Names that hold "key" as a plain word and are not secrets: keyboard, hotkey, keyword, keys, and the key_ layout settings.
export const NOT_SECRET = ['keyboard', 'hotkey', 'keyword', 'keys'];
const KEYISH = /(key|token|secret|passw|auth|bearer|credential)/i;
// A camelCase Key inside a longer name (keyShape, modifierKeyText) is a layout word; apiKey and api_key are not.
export const secretName = (key: string) => SECRET.test(key) || KEYISH.test(NOT_SECRET.reduce((k, w) => k.split(w).join(''), key.replace(/^theme\./, '').replace(/[Kk]ey(?=[A-Z])/g, '').toLowerCase().replace(/^key_/, '')));

let map: Promise<Map> | undefined;
export const loadFields = () => map ??= import('../schema/help.map.json').then(m => m.default as unknown as Map);
export const credentials = (m: Map) => new Set(Object.entries(m).filter(([, v]) => v.cls === 'credential').map(([k]) => k));

export const withheld = (key: string, creds: Set<string>) => secretName(key) || creds.has(key);

// A copy of `v` with every withheld key's value and every token-shaped string replaced.
export function scrub(v: unknown, creds: Set<string>, key = ''): unknown {
  if (key && withheld(key, creds)) return WITHHELD;
  if (looksSecret(v)) return WITHHELD;
  if (typeof v === 'string' && /^\s*[{[]/.test(v)) try { const o = JSON.parse(v), c = scrub(o, creds); return JSON.stringify(c) === JSON.stringify(o) ? v : JSON.stringify(c); } catch { return v; }
  if (Array.isArray(v)) return v.map(x => scrub(x, creds));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrub(x, creds, k)]));
  return v;
}
