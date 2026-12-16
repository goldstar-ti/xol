import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = (p: string) => readFileSync(p, 'utf8');
describe('button labels start with a verb', () => {
  it('the manual contents toggle says Show contents or Hide contents', () => {
    const s = src('src/ui/help/ManualReader.tsx');
    expect(s).toContain("menu ? 'Hide contents' : 'Show contents'");
    expect(s).not.toMatch(/>Contents</);
  });
  it('the Ask thread button says Start a new thread', () => {
    const s = src('src/ui/help/Ask.tsx');
    expect(s).toContain('>Start a new thread</button>');
    expect(s).not.toContain('>New thread<');
  });
});
