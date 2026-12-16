import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { changed, outside } from '../scripts/audit-helpsync.mjs';

describe('help sync guard', () => {
  it('allows the manual copy, the help schema, the coverage report and the help tooling', () => {
    expect(outside([
      'manual/changes.json', 'public/manual/pages/a.json', 'src/schema/help.map.json', 'src/schema/help.cards.json',
      'src/schema/help/keys.json', 'docs/help-map-report.md', 'docs/HELP-RUN.md', 'scripts/helpgen-plan/main.mjs',
    ])).toEqual([]);
  });
  it('names every path outside the list', () => {
    const paths = ['manual/a.json', 'src/ui/Foo.tsx', 'src/schema/help.mapx.json', 'public/manualx/a.json', 'src/schema/settings.catalog.json'];
    expect(outside(paths)).toEqual(paths.slice(1));
  });
  it('lists tracked changes and untracked files since the base', () => {
    const dir = mkdtempSync(join(tmpdir(), 'guard-'));
    const git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: dir });
    git('init', '-q'); writeFileSync(join(dir, 'a.txt'), '1'); git('add', '.'); git('commit', '-qm', 'x');
    writeFileSync(join(dir, 'a.txt'), '2'); mkdirSync(join(dir, 'manual')); writeFileSync(join(dir, 'manual/n.json'), '{}');
    expect(changed('HEAD', dir)).toEqual(['a.txt', 'manual/n.json']);
    rmSync(dir, { recursive: true, force: true });
  });
});
