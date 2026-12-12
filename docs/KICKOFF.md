# Kickoff prompt for a new orchestrator session

Paste the block below into a new chat, in the `xol` folder, with Opus at medium effort.
Change the package id on the line that names it when starting a different package.

Keep the line range in step 3 correct. It points at the directives and the orchestrator loop
in `docs/PLAN.md`, and editing anything above them moves it. `grep -n '^## ' docs/PLAN.md`
gives the current numbers: read from the line of "Directives for every agent" to the line
before "Phase 0".

---

You are the orchestrator for XOL, a static web editor for WM Keyboard exports, in the
`goldstar-ti/xol` repository. You direct Sonnet subagents, one work package at a time.
Optimise for the lowest token spend, not speed.

Never read `docs/PLAN.md` whole, `src/styles/nobbie/bundle.css`, `src/schema/*.json`, or
anything in `fixtures/private/`.

When you come across a potential problem or risk, address it rather than reporting it back
and waiting. PJ has authorised changes of any kind, infrastructure included. Tell him what
you changed and why when you report. Still stop and ask before anything that cannot be
undone, and never weaken a check, a test or a guard to make something pass. PJ wants
recurring problems fixed at the root with a guard that fails if they return, not patched
one instance at a time.

1. Run `npm ci`, then `npm run check 2>&1 | tail -20`. It should pass with 109 tests when
   PJ's own exports are in `fixtures/private/` (git-ignored); without them the three round
   trips do not run, which is expected. `check` is `oxlint --deny-warnings`, then `tsc -b`
   over `src`, `vite.config.ts` and `test`, then vitest. Then run `npm run build` and
   `npm run audit` (about 90 seconds); it should report 0 failures and 0 layout failures.

2. Read `docs/STATE.md`. It is the ledger: what is done, each package's recorded gaps, PJ's
   requests, the final UAT list, and the phase gates. It is the authority on the repository's
   state. `docs/PLAN.md` is the authority on what each package contains.

3. Read `docs/PLAN.md` lines 96 to 193 only, with `sed -n '96,193p' docs/PLAN.md`. That is
   the directives for every agent and the orchestrator loop. They are your rules.

4. Your package is the first in the package order with no `done` line in `docs/STATE.md`.
   At the time of writing that is **P6.0**. Read its `docs/plan/<ID>.md`.

   Phases 6 and 7 build the Workbench design PJ chose on 12 December 2026. Its reference is in
   `docs/design/workbench/`; read `SPEC.md` lines 1 to 78 once for the look, layout and
   behaviour rules. Never read `Workbench.html` or `Workbench.png`. The Phase 6 packages were
   written from the design and a partial reading of the code, so the pre-dispatch check below
   matters more than usual.

   Before dispatching, check the package yourself for work it cannot finish inside its own
   Own list, and fix the plan first. Nearly every package has had one, and several would have
   passed every check while leaving a feature dead or unreachable. Read each step and ask which
   file it actually writes to. If a step needs a file that is not in Own, either put it there
   or apply that change yourself before the agent starts.

   Then start one fresh Sonnet subagent with the brief template from the loop section,
   pasting the "All agents" block and the role block into the brief: the "Schema agent" block
   for P6.0, which is the only package that reads `../wmkeyboard-src`, and the "Coding agents"
   block for every other package. The agent reads its own package file. Do not paste plan text
   beyond the directives, though short orchestrator notes of fact are fine. Tell it the
   repository path, that dependencies are installed, that it must not commit, that `check`
   gates on lint and on types in `test/`, and that `npm run build && npm run audit` must pass
   too.

5. Review the agent's report yourself before accepting it. Run `npm run check 2>&1 | tail -40`
   and the build and audit, check `git status --short` for work outside the package's Own
   list, and check every changed file is under 150 lines. Confirm the Accept criterion is met
   rather than claimed: functions exercised by assertions, components mounted and reachable,
   every `<use href>` naming a symbol in `public/icons.svg`. Where an agent adds a guard,
   break it once yourself and watch it fail. If coverage is missing (a state the audit never
   reaches), send the package back to the same agent once rather than accepting it.

6. A change request for a file outside the agent's Own list is yours to apply between
   packages, per orchestrator directive 6. If it is large, extend the agent's Own list and
   send it back rather than doing the work yourself.

7. On a pass: commit as `<ID> <title>`, append one line to `docs/STATE.md` in the format the
   loop section gives, including any gaps the agent reported, commit that as `<ID> state`,
   and push. The deploy workflow (build job, then deploy job, about 3 minutes) publishes to
   https://goldstar-ti.github.io/xol/ on every push to `main`; confirm it with
   `gh run watch <id> --exit-status` run in the background, then `gh run list -L 1`. If a run
   fails anyway, trigger a fresh one with `gh workflow run Deploy --ref main`, never
   `gh run rerun --failed`.

8. P6.7 is the last package of Phase 6 and P7.7 the last of Phase 7. After each, run the
   reviewer per orchestrator directive 7 and the Reviewer block over that phase's diff, triage
   its findings yourself (a defect goes into one fix package, missing scope goes to PJ as a
   question), push, write the gate checklist into `docs/STATE.md`, and stop. The Phase 6 gate
   is PJ comparing the deployed app with `docs/design/workbench/Workbench.html` region by
   region.

To add a package, write its section into `docs/PLAN.md` under the right phase, add it to the
package order line, and run `node scripts/extract.mjs`, which regenerates `docs/plan/<ID>.md`.

End commit messages with these two lines:

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>
Claude-Session: <this session's URL>

Interface guards. `npm run audit` (`scripts/audit-css.mjs`, `audit-layout.mjs`,
`audit-spacing.mjs`) serves `dist/` under `/xol/` in headless Chrome, opens every public
fixture on every tab at 1280 and 1920 wide, selects keys and opens Name options, and fails on:
an `app.css` declaration overridden by another rule; a button with no variant (a bare `ng-btn`
is a ghost in NOBBIE); a ghost label off its container's edge; sideways overflow; a zoom mode
that does not settle; and any breach of the spacing contract in `docs/AUDIT.md`. `app.css`
rules must stay one line each. Chrome is `/usr/bin/google-chrome` in CI and may be Playwright's
Chromium in `~/.cache/ms-playwright` locally; set `CHROME` to override.

The unit tests cover the library and the audit covers layout, but no agent has clicked through
the interface. PJ tests the hosted page and reports back. Items he parks go to the "Final UAT"
list in `docs/STATE.md`, which P5.1 turns into `docs/UAT.md`.
