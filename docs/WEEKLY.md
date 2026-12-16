# Weekly manual sync

A Claude cloud task, weekly and also run by hand. It updates the manual copy from the WM Keyboard repository, marks the help entries whose manual page changed, rewrites them through the generator for at most $10 a run, and pushes to `main` only when XOL's checks, build and audit pass.

## What a run does

`npm run weekly -- <checkout> [--budget <usd>] [--dry]` runs these in order and exits non-zero on any failure:

1. Manual sync from `<checkout>` (`scripts/manual-sync.mjs`).
2. Key bridge (`scripts/help-map.mjs <checkout>`).
3. `helpgen mark-changed`, only when the sync changed `manual/changes.json`. It sets `status: stale` and `reasons: ['manual changed']` on every entry whose manual page changed or was removed. It spends nothing.
4. For each released area, `helpgen send --area <a> --changed` with the budget left. It stops and reports when this run's spend reaches the budget. The default and hard maximum is 10 dollars: a larger `--budget` is refused.
5. `helpgen collect` for batches earlier runs submitted.
6. `npm run check`, `npm run build`, `npm run audit`.
7. The guard (`npm run audit:helpsync`'s check, run in process): the run may change only `manual/`, `public/manual/`, `src/schema/help.map.json`, `src/schema/help.cards.json`, `src/schema/help/`, `docs/help-map-report.md`, `docs/HELP-RUN.md` and `scripts/helpgen-plan/`. Anything else fails the run and is named. Paths already changed when the run started are not counted, so run it on a clean checkout.

It ends with a short report: pages changed, entries marked, entries sent, spend, checks. `--dry` skips send and collect and spends nothing. With no credentials it skips them too and says so.

## The secret

`ANTHROPIC_API_KEY`, in the task's environment only. Make a key just for this task, in its own workspace, with a spend limit. Never put the key in a file, a commit or a prompt.

## The prompt the cloud task runs

```
Clone XOL (https://github.com/goldstar-ti/xol) and run npm ci.
Make a sparse, shallow clone of https://github.com/wasi-master/wmkeyboard with only docs/ and the source paths the key bridge reads (core/settings/src/main and app/src/main), next to XOL.
In XOL run: npm run weekly -- <path to that clone> --budget 10
If it exits 0, commit what changed as "Weekly manual sync <today's date>" and push to main.
If it exits non-zero, push nothing and open an issue in XOL with the report it printed.
```

## Run it by hand

Check out XOL and a wmkeyboard checkout, then `npm run weekly -- /path/to/wmkeyboard --dry` to see what would happen at no cost. Drop `--dry` to spend, with credentials from `ant auth login` or `.env.local`. Commit the result yourself.

## Create the task

In Claude Code, run `/schedule`, choose weekly, paste the prompt above, and add `ANTHROPIC_API_KEY` as a secret in the task's environment.

## Rewriting changed entries on the plan instead

The API path above is not the only one. Every help area was drafted and checked by Claude Code agents through `scripts/helpgen-plan/` (read the head of `scripts/helpgen-plan/main.mjs`), which never makes an API client and so spends nothing. For a weekly rewrite on the plan: run `npm run weekly -- <checkout> --dry`, which runs `mark-changed`, then follow `docs/HELP-RUN.md` and use `node scripts/helpgen-plan/main.mjs prep --area <a>`, have agents write the batch files, then `merge --area <a>` (`status --area <a>` shows the counts). Do this for each area that has stale entries. The result goes through the same guard, which allows `scripts/helpgen-plan/` and `docs/HELP-RUN.md`.
