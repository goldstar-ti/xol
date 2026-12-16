import help from '../src/schema/help.map.json';
import { describe, expect, it } from 'vitest';
import { known, range } from '../src/lib/preview';
import { REGISTRY } from '../src/ui/registry';
import { wizards } from '../src/ui/wizard/list';

const ids = REGISTRY.map(e => e.id);
const all = wizards().flatMap(w => w.steps.map(s => ({ w, s })));

describe('every wizard', () => {
  it('uses only real cards as step stages', () => {
    for (const { w, s } of all) if (s.card) expect(ids, `${w.id}/${s.id}`).toContain(s.card);
  });
  it('lists only fields the catalogue or range() knows (settings and theme names alike)', () => {
    for (const { w, s } of all) for (const f of s.fields) expect(known(f), `${w.id}/${s.id}/${f}`).toBe(true);
  });
  it('keeps every starting point inside range() for its numeric fields', () => {
    for (const { w, s } of all) for (const x of s.starts ?? []) for (const [f, v] of Object.entries(x.values)) {
      expect(s.fields, `${w.id}/${s.id}/${x.name}`).toContain(f);
      const r = range(f); if (typeof v !== 'number' || !r) continue;
      expect(v).toBeGreaterThanOrEqual(r.min ?? -Infinity); expect(v).toBeLessThanOrEqual(r.max ?? Infinity);
    }
  });
  it('names only steps the wizard has in every goal', () => {
    for (const w of wizards()) for (const g of w.goals) for (const id of g.steps) expect(w.steps.map(s => s.id), `${w.id}/${g.id}`).toContain(id);
  });
  it('lists no credential field (help class, or a key, token, secret, password, auth or headers word in the name)', () => {
    const cls = help as unknown as Record<string, { cls: string }>, word = /(_key|token|secret|password|passphrase|auth|headers?)(_|$)/;
    for (const { w, s } of all) for (const f of s.fields) {
      const name = f.replace(/^(theme|key)\./, '');
      expect(cls[name]?.cls, `${w.id}/${s.id}/${f}`).not.toBe('credential');
      expect(word.test(name), `${w.id}/${s.id}/${f}`).toBe(false);
    }
  });
});
