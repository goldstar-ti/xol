// file: test/size.test.ts
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const LIMIT = 150, SKIP = /^src\/styles\/nobbie\//;
const files = ['src', 'scripts', 'test'].flatMap(d => readdirSync(d, { recursive: true }).map(f => `${d}/${String(f)}`))
  .filter(f => /\.(tsx?|css|mjs)$/.test(f) && !SKIP.test(f));

describe('file size', () => {
  it(`keeps every source file under ${LIMIT} lines`, () => {
    expect(files.length).toBeGreaterThan(20);
    expect(files.map(f => [f, readFileSync(f, 'utf8').split('\n').length - 1] as const).filter(([, n]) => n >= LIMIT)).toEqual([]);
  });
});
