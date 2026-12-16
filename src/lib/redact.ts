// What the Ask box may read. Every field classed credential, every key the Your data card treats as secret and every value shaped like a token is withheld.
import { SECRET } from './personal';

export const WITHHELD = '[withheld]';
type Map = Record<string, { cls: string; title: string }>;

const TOKEN = /^(sk-|ghp_|xox|AIza)/, LONG = /^[A-Za-z0-9+/_=-]{41,}$/;
export const looksSecret = (v: unknown) => typeof v === 'string' && (TOKEN.test(v) || LONG.test(v));

let map: Promise<Map> | undefined;
export const loadFields = () => map ??= import('../schema/help.map.json').then(m => m.default as unknown as Map);
export const credentials = (m: Map) => new Set(Object.entries(m).filter(([, v]) => v.cls === 'credential').map(([k]) => k));

export const withheld = (key: string, creds: Set<string>) => SECRET.test(key) || creds.has(key);

// A copy of `v` with every withheld key's value and every token-shaped string replaced.
export function scrub(v: unknown, creds: Set<string>, key = ''): unknown {
  if (key && withheld(key, creds)) return WITHHELD;
  if (looksSecret(v)) return WITHHELD;
  if (typeof v === 'string' && /^\s*[{[]/.test(v)) try { const o = JSON.parse(v), c = scrub(o, creds); return JSON.stringify(c) === JSON.stringify(o) ? v : JSON.stringify(c); } catch { return v; }
  if (Array.isArray(v)) return v.map(x => scrub(x, creds));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrub(x, creds, k)]));
  return v;
}
