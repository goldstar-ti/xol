// file: scripts/weekly.mjs
// The weekly manual sync. Usage: npm run weekly -- <wmkeyboard checkout> [--budget <usd, at most 10>] [--dry]
import { spawnSync, execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ORDER } from './helpgen/areas.mjs';
import { hasCredentials, loadEnv } from './helpgen/env.mjs';
import { total } from './helpgen/ledger.mjs';
import { loadReleases } from './helpgen/release.mjs';
import { inflight, loadRun, pending } from './helpgen/runs.mjs';
import { changed, outside } from './audit-helpsync.mjs';

export const MAX_BUDGET = 10;
const gen = (...a) => ['npm', ['run', '--silent', 'helpgen', '--', ...a]];

export function parseArgs(argv) {
  const o = { budget: MAX_BUDGET, dry: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dry') o.dry = true;
    else if (argv[i] === '--budget') o.budget = Number(argv[++i]);
    else if (!argv[i].startsWith('--') && !o.checkout) o.checkout = argv[i];
    else throw new Error(`Unknown option ${argv[i]}. Usage: npm run weekly -- <checkout> [--budget <usd>] [--dry]`);
  }
  if (!o.checkout) throw new Error('Give the path to a wmkeyboard checkout. Usage: npm run weekly -- <checkout> [--budget <usd>] [--dry]');
  if (!Number.isFinite(o.budget) || o.budget <= 0) throw new Error('--budget must be a number of US dollars above zero.');
  if (o.budget > MAX_BUDGET) throw new Error(`--budget ${o.budget} is over the hard maximum of ${MAX_BUDGET} dollars a run. Nothing was run.`);
  return o;
}

export function realDeps(root) {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  const state = a => ({ spent: total(root, a) + pending(loadRun(root, a)), open: inflight(loadRun(root, a)).size });
  return {
    root, log: console.log,
    run(cmd, args) {
      const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
      return { status: r.status ?? 1, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
    },
    read: p => existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : '',
    credentials() { loadEnv(root); return hasCredentials(); },
    released: () => ORDER.filter(a => loadReleases(root)[a]),
    state, head: () => git('rev-parse', 'HEAD'), hash: p => existsSync(join(root, p)) ? git('hash-object', p) : '', changed: base => changed(base, root),
  };
}

export function weekly(argv, deps) {
  let o;
  try { o = parseArgs(argv); } catch (e) { deps.log(e.message); return 2; }
  const rep = { pages: 0, marked: 'not run', sent: [], spend: 0, notes: [], checks: [] };
  const start = deps.head(), dirty = new Map(deps.changed(start).map(p => [p, deps.hash(p)]));
  const step = (name, cmd, args) => {
    const r = deps.run(cmd, args);
    if (r.status) { deps.log(r.out.split('\n').slice(-30).join('\n')); rep.checks.push(`${name} failed`); return null; }
    return r.out;
  };
  const finish = () => {
    deps.log(`Weekly sync report\n  manual pages changed: ${rep.pages}\n  entries marked stale: ${rep.marked}\n  entries sent: ${rep.sent.join(', ') || 'none'}\n  spend this run: $${rep.spend.toFixed(2)} of $${o.budget}${rep.notes.map(n => `\n  ${n}`).join('')}\n  checks: ${rep.checks.join(', ')}`);
    return rep.checks.some(c => c.endsWith('failed')) ? 1 : 0;
  };
  const changes = () => deps.read('manual/changes.json');
  const was = changes();

  if (step('manual sync', 'node', ['scripts/manual-sync.mjs', o.checkout]) === null) return finish();
  if (step('key bridge', 'node', ['scripts/help-map.mjs', o.checkout]) === null) return finish();
  const now = changes();
  if (now && now !== was) {
    const p = JSON.parse(now).pages ?? {};
    rep.pages = ['added', 'changed', 'removed'].reduce((n, k) => n + (p[k]?.length ?? 0), 0);
    const out = step('mark-changed', ...gen('mark-changed'));
    if (out === null) return finish();
    rep.marked = out.match(/Marked (\d+)/)?.[1] ?? '0';
  } else rep.marked = '0 (the manual did not change)';

  const areas = deps.released(), before = Object.fromEntries(areas.map(a => [a, deps.state(a).spent]));
  const live = !o.dry && deps.credentials();
  if (!live) rep.notes.push(o.dry ? 'send and collect skipped: --dry.' : 'send and collect skipped: no credentials. Sign in with `ant auth login` or set ANTHROPIC_API_KEY.');
  const used = () => areas.reduce((s, a) => s + deps.state(a).spent - before[a], 0);
  for (const a of live ? areas : []) {
    rep.spend = used();
    if (rep.spend >= o.budget) { rep.notes.push(`budget reached before ${a}: stopped sending.`); break; }
    const r = deps.run(...gen('send', '--area', a, '--changed', '--budget', String(before[a] + o.budget - rep.spend)));
    if (/Submitted writer batch/.test(r.out)) rep.sent.push(a);
    if (r.status) { rep.notes.push(`send ${a} stopped: ${r.out.trim().split('\n')[0]}`); break; }
  }
  for (const a of live ? areas : []) if (deps.state(a).open) {
    const r = deps.run(...gen('collect', '--area', a));
    if (r.status) { rep.notes.push(`collect ${a} failed: ${r.out.trim().split('\n').pop()}`); rep.checks.push('collect failed'); }
  }
  rep.spend = areas.length ? used() : 0;

  for (const [name, args] of [['check', ['run', 'check']], ['build', ['run', 'build']], ['audit', ['run', 'audit']]]) {
    if (step(name, 'npm', args) === null) return finish();
    rep.checks.push(`${name} passed`);
  }
  const bad = outside(deps.changed(start).filter(p => dirty.get(p) !== deps.hash(p)));
  if (bad.length) { deps.log(`Guard failed. The run changed paths it may not touch:\n${bad.map(p => `  ${p}`).join('\n')}`); rep.checks.push('guard failed'); } else rep.checks.push('guard passed');
  return finish();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = weekly(process.argv.slice(2), realDeps(fileURLToPath(new URL('../', import.meta.url))));
}
