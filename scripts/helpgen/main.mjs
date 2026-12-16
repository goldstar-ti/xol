// Dispatches a command. Returns the exit code; the entry point prints errors and exits.
import { ids, send } from './send.mjs';
import { collect } from './collect.mjs';
import { CliError, HELP, parse } from './cli.mjs';
import { estimate, summary } from './estimate.mjs';
import { writerRequest } from './request.mjs';
import { status } from './status.mjs';
import { apply } from './apply.mjs';
import { release } from './release.mjs';
import { markChanged } from './markchanged.mjs';
import { approve, estimateSurvey, survey, surveyRequests } from './survey.mjs';

async function estimateCmd(ctx, o) {
  const reqs = o.survey ? surveyRequests(ctx) : ids(ctx, o).map(id => writerRequest(ctx, id));
  ctx.log(`${o.survey ? 'survey' : o.area}: ${reqs.length} requests.`);
  const client = await ctx.getClient(), args = [{ ...ctx, client }, reqs];
  ctx.log(summary(o.survey ? 'survey' : o.area, await (o.survey ? estimateSurvey(...args) : estimate(...args))));
  return 0;
}

export async function main(argv, ctx) {
  try {
    const o = parse(argv);
    if (o.help || !o.cmd) { ctx.log(HELP); return o.help ? 0 : 2; }
    if (['send', 'survey'].includes(o.cmd) && o.budget === undefined && !o.approve) throw new CliError(`${o.cmd} needs --budget <usd>. Nothing was sent.`);
    if (o.cmd === 'estimate') return await estimateCmd(ctx, o);
    if (o.cmd === 'send') return await send(ctx, o);
    if (o.cmd === 'collect') return await collect(ctx, o);
    if (o.cmd === 'apply') return apply(ctx, o);
    if (o.cmd === 'release') return release(ctx, o);
    if (o.cmd === 'mark-changed') return markChanged(ctx);
    if (o.cmd === 'status') return status(ctx, o);
    if (o.cmd === 'survey') return o.approve ? approve(ctx) : await survey(ctx, o);
    throw new CliError(`Unknown command ${o.cmd}. Run with --help.`);
  } catch (e) {
    if (!(e instanceof CliError) && !e?.code) throw e;
    ctx.log(e.message);
    return typeof e.code === 'number' ? e.code : 1;
  }
}
