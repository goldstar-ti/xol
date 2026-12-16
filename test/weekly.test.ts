import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain script with no types
import { weekly } from '../scripts/weekly.mjs';

type R = { status: number; out: string };
function setup(opts: { creds?: boolean; fail?: string; changes?: string[]; changed?: string[][]; spent?: number } = {}) {
  const calls: string[] = [], logs: string[] = [], reads = [...(opts.changes ?? ['{}', '{}'])], diffs = [...(opts.changed ?? [[], []])];
  const deps = {
    log: (s: string) => logs.push(s),
    run: (cmd: string, args: string[]): R => {
      const line = [cmd, ...args].join(' ').replace('npm run --silent helpgen -- ', 'helpgen ');
      calls.push(line);
      return { status: opts.fail && line.includes(opts.fail) ? 1 : 0, out: line.startsWith('helpgen send') ? 'Submitted writer batch b for 2 entries.' : line.includes('mark-changed') ? 'Marked 3 entries stale' : '' };
    },
    read: () => reads.shift() ?? '{}',
    credentials: () => opts.creds ?? true,
    released: () => ['keys', 'actions'],
    state: () => ({ spent: opts.spent ?? 0, open: 1 }),
    hash: (_p: string) => 'same',
    head: () => 'abc', changed: () => diffs.shift() ?? [],
  };
  return { deps, calls, logs };
}
const changed = ['{"pages":{}}', '{"pages":{"changed":["a"]}}'];

describe('weekly', () => {
  it('runs the steps in order', () => {
    const { deps, calls } = setup({ changes: changed });
    expect(weekly(['/wm'], deps)).toBe(0);
    expect(calls).toEqual([
      'node scripts/manual-sync.mjs /wm', 'node scripts/help-map.mjs /wm', 'helpgen mark-changed',
      'helpgen send --area keys --changed --budget 10', 'helpgen send --area actions --changed --budget 10',
      'helpgen collect --area keys', 'helpgen collect --area actions',
      'npm run check', 'npm run build', 'npm run audit',
    ]);
  });
  it('refuses a budget over 10 and runs nothing', () => {
    const { deps, calls, logs } = setup();
    expect(weekly(['/wm', '--budget', '10.5'], deps)).toBe(2);
    expect(calls).toEqual([]);
    expect(logs.join('')).toMatch(/hard maximum of 10/);
  });
  it('never sends or collects on --dry', () => {
    const { deps, calls } = setup({ changes: changed });
    expect(weekly(['/wm', '--dry'], deps)).toBe(0);
    expect(calls.filter(c => /send|collect/.test(c))).toEqual([]);
    expect(calls).toContain('npm run audit');
  });
  it('skips send and collect without credentials and says so', () => {
    const { deps, calls, logs } = setup({ creds: false });
    expect(weekly(['/wm'], deps)).toBe(0);
    expect(calls.filter(c => /send|collect/.test(c))).toEqual([]);
    expect(logs.join('')).toMatch(/no credentials/);
  });
  it('stops at a failing check with a non-zero exit', () => {
    const { deps, calls, logs } = setup({ fail: 'run check' });
    expect(weekly(['/wm', '--dry'], deps)).toBe(1);
    expect(calls).not.toContain('npm run build');
    expect(logs.join('')).toMatch(/check failed/);
  });
  it('stops sending once the run budget is spent', () => {
    const { deps, calls } = setup();
    let sent = false;
    const run = deps.run;
    deps.run = (c: string, a: string[]) => { sent ||= a.includes('send'); return run(c, a); };
    deps.state = () => ({ spent: sent ? 6 : 0, open: 0 });
    weekly(['/wm', '--budget', '5'], deps);
    expect(calls.filter(c => c.startsWith('helpgen send')).length).toBe(1);
  });
  it('fails the guard when the run changed a path outside the allowed list', () => {
    const { deps, logs } = setup({ changed: [['pre.txt'], ['pre.txt', 'src/ui/X.tsx']] });
    expect(weekly(['/wm', '--dry'], deps)).toBe(1);
    expect(logs.join('')).toMatch(/src\/ui\/X\.tsx/);
    expect(logs.join('')).not.toMatch(/pre\.txt/);
  });
  it('fails the guard when the run edited a path that was already dirty, and not when it left it alone', () => {
    const a = setup({ changed: [['src/ui/X.tsx'], ['src/ui/X.tsx']] });
    let n = 0;
    a.deps.hash = () => `h${n++}`;
    expect(weekly(['/wm', '--dry'], a.deps)).toBe(1);
    expect(a.logs.join('')).toMatch(/src\/ui\/X\.tsx/);
    const b = setup({ changed: [['src/ui/X.tsx'], ['src/ui/X.tsx']] });
    expect(weekly(['/wm', '--dry'], b.deps)).toBe(0);
  });
});
