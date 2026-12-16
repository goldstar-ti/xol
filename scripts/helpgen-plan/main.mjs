// Bridge so Claude Code agents, not the API, write help entries. Never makes a client. Run: node scripts/helpgen-plan/main.mjs <cmd> [--area a] [--size 20]
import { fileURLToPath, pathToFileURL } from 'node:url';
import { approve } from '../helpgen/survey.mjs';
import { CliError } from '../helpgen/cli.mjs';
import { merge, mergeSurvey, statusCmd } from './merge.mjs';
import { prep, prepCheck, prepSurvey } from './prep.mjs';

const NEEDS_AREA = new Set(['prep', 'prep-check', 'merge', 'status']);
const CMDS = { prep, 'prep-check': prepCheck, 'prep-survey': prepSurvey, merge, 'merge-survey': mergeSurvey, 'approve-survey': approve, status: statusCmd };

function parse(argv) {
  const [cmd, ...rest] = argv, o = { cmd, size: 20 };
  for (let i = 0; i < rest.length; i++) {
    const k = rest[i];
    if (k === '--area' && rest[i + 1]) o.area = rest[++i];
    else if (k === '--size' && rest[i + 1]) o.size = Number(rest[++i]);
    else throw new CliError(`Unknown or incomplete option ${k}.`);
  }
  if (!Number.isInteger(o.size) || o.size < 1) throw new CliError('--size must be a whole number above zero.');
  if (NEEDS_AREA.has(cmd) && !o.area) throw new CliError(`${cmd} needs --area <area>.`);
  return o;
}

export async function main(argv, ctx) {
  try {
    const o = parse(argv);
    if (!CMDS[o.cmd]) throw new CliError(`Unknown command ${o.cmd}. Commands: ${Object.keys(CMDS).join(', ')}.`);
    return await CMDS[o.cmd]({ repo: ctx.repo, work: ctx.work, log: ctx.log }, o);
  } catch (e) {
    if (!(e instanceof CliError)) throw e;
    ctx.log(e.message);
    return e.code;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repo = fileURLToPath(new URL('../../', import.meta.url));
  process.exitCode = await main(process.argv.slice(2), { repo, work: repo, log: console.log });
}
