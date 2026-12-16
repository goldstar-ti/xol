// file: scripts/audit-helpsync.mjs
// Fails when a weekly sync changed anything outside the manual copy, the help schema and the help tooling.
// Usage: node scripts/audit-helpsync.mjs [base-ref, default HEAD]
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const ALLOWED = [
  'manual/', 'public/manual/', 'src/schema/help.map.json', 'src/schema/help.cards.json', 'src/schema/help/',
  'docs/help-map-report.md', 'docs/HELP-RUN.md', 'scripts/helpgen-plan/',
];

export const outside = paths => paths.filter(p => !ALLOWED.some(a => a.endsWith('/') ? p.startsWith(a) : p === a));

export function changed(base = 'HEAD', cwd = process.cwd()) {
  const git = (...a) => execFileSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 1 << 26 });
  const tracked = git('diff', '--name-only', base).split('\n');
  const loose = git('status', '--porcelain', '-uall').split('\n').filter(l => l.startsWith('??')).map(l => l.slice(3));
  return [...new Set([...tracked, ...loose].filter(Boolean))].sort();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const bad = outside(changed(process.argv[2]));
  if (bad.length) {
    console.error(`The weekly sync changed ${bad.length} ${bad.length === 1 ? 'path' : 'paths'} it may not touch:\n${bad.map(p => `  ${p}`).join('\n')}\nRevert them, or fix the script that wrote them.`);
    process.exit(1);
  }
  console.log('Help sync guard: every changed path is allowed.');
}
