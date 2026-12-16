// Argument parsing and the help text.
export class CliError extends Error {
  constructor(message, code = 2) { super(message); this.code = code; }
}

const BOOL = new Set(['changed', 'survey', 'approve', 'help']);
const VALUE = new Set(['area', 'budget', 'only']);

export function parse(argv) {
  const [cmd, ...rest] = argv, o = { cmd: cmd?.startsWith('--') ? undefined : cmd };
  if (cmd?.startsWith('--')) rest.unshift(cmd);
  for (let i = 0; i < rest.length; i++) {
    if (o.cmd === 'apply' && !rest[i].startsWith('--') && !o.file) { o.file = rest[i]; continue; }
    if (o.cmd === 'release' && !rest[i].startsWith('--') && !o.area) { o.area = rest[i]; continue; }
    const k = rest[i].replace(/^--/, '');
    if (BOOL.has(k)) o[k] = true;
    else if (VALUE.has(k) && i + 1 < rest.length) o[k] = rest[++i];
    else throw new CliError(`Unknown or incomplete option ${rest[i]}. Run with --help.`);
  }
  if (o.budget !== undefined) {
    o.budget = Number(o.budget);
    if (!Number.isFinite(o.budget) || o.budget <= 0) throw new CliError('--budget must be a number of US dollars above zero.');
  }
  o.only = o.only ? o.only.split(',').filter(Boolean) : undefined;
  return o;
}

export const HELP = `Help entry generator. It writes help entries through the Claude API with your own credentials and never spends without a budget.

Commands
  estimate --area <area> [--survey]   Count tokens and print entries, tokens and dollars. Spends nothing.
  send --area <area> --budget <usd> [--changed] [--only id,id]   Submit the writer batch. Refuses without a budget or over it.
  collect --area <area>               Fetch finished batches, write drafts, submit the checker batch.
  apply <notes.json>                  Write the edits and approvals exported by the Help review card into src/schema/help/. A note on an entry whose source changed is reported, not applied.
  release <area>                      Mark an area released once it has no flagged, refused or stale entries and its review sample of 30 is approved. Spends nothing.
  mark-changed                        Mark entries stale ('manual changed') when their manual page is in manual/changes.json. Spends nothing.
  status [--area <area>]              Counts by status and the spend so far.
  survey --budget <usd> [--approve]   One pass per manual area for the guide, glossary and dependency map. --approve copies the result to src/schema/help/concepts.json.

Areas, in release order: keys, actions, cards, look, feel, layout, text, tools, data, theme. send refuses an area until every area before it is released.

Credentials, either way
  1. Sign in once with: ant auth login   (the SDK finds it by itself)
  2. Put ANTHROPIC_API_KEY=<your key> in .env.local in the project folder. Git ignores that file and only this script reads it.
A key is never printed or written anywhere else.`;
