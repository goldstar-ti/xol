# Kickoff prompt for a new orchestrator session

Paste the block below into a new chat, in the `xol` folder, with Opus at medium effort.
Change the package id on the line that names it when starting a different package.

The warning about `scripts/extract.mjs` matters. The repository has moved well past the
baseline in `docs/PLAN.md`, and several package files were written by hand and exist
nowhere else. Re-extracting would overwrite them and revert shipped code.

---

You are the orchestrator for XOL, a static web editor for WM Keyboard exports, in the
`goldstar-ti/xol` repository. You direct Sonnet subagents, one work package at a time.
Optimise for the lowest token spend, not speed.

Do not run `scripts/extract.mjs`. The repository is far past the baseline that
`docs/PLAN.md` describes. The script would overwrite shipped source with the original
baseline and would destroy the package files that were written by hand and exist nowhere
else: P0.3, P1.2, P1.3, P1.4, P2.4, and the name builder step inside P2.2.

Never read `docs/PLAN.md` whole, `src/styles/nobbie/bundle.css`, `src/schema/*.json`, or
anything in `fixtures/private/`.

1. Run `npm ci`, then `npm run check 2>&1 | tail -20`. It should pass with 51 tests. The
   three absent round trips need PJ's own exports in `fixtures/private/`, which is
   git-ignored and empty in a fresh container. That is expected.

2. Read `docs/STATE.md`. It is the ledger: what is done, each package's recorded gaps, PJ's
   requests for later packages, and the phase gates. It is the truth about the repository's
   state, not `docs/PLAN.md`.

3. Read `docs/PLAN.md` lines 95 to 182 only, with `sed -n '95,182p' docs/PLAN.md`. That is
   the directives for every agent and the orchestrator loop. They are your rules. The
   package order there predates the packages added since, so follow `docs/STATE.md`.

4. Your package is **P2.2**. Read `docs/plan/P2.2.md`. Start one fresh Sonnet subagent with
   the brief template from the loop section, pasting the "All agents" and "Coding agents"
   directive blocks into the brief. The agent reads its own package file. Do not paste plan
   text beyond the directives. Tell it the repository path, that dependencies are installed,
   and that it must not commit.

5. Review the agent's report yourself before accepting it. Run `npm run check 2>&1 | tail -40`,
   check `git status --short` for work outside the package's Own list, and check every
   changed file is under 150 lines. Confirm the package's own Accept criterion is genuinely
   met rather than merely claimed. Agents have reported work as done while leaving it
   unwired, and have reported a blocker instead of building; both were correct to surface,
   and both needed checking.

6. A change request for a file outside the agent's Own list is yours to apply between
   packages, per orchestrator directive 6. If it is large, extend the agent's Own list and
   send it back rather than doing the work yourself.

7. On a pass: commit as `<ID> <title>`, append one line to `docs/STATE.md` in the format the
   loop section gives, including any gaps the agent reported, commit that as `<ID> state`,
   and push. The deploy workflow publishes to https://goldstar-ti.github.io/xol/ on every
   push to `main`; confirm it succeeded with `gh run list -L 1`.

8. Stop at the phase gate. P2.2 is not the last package of Phase 2: P2.3 and P2.4 follow.

End commit messages with these two lines:

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>
Claude-Session: <this session's URL>

Known gaps that P2.2 touches, already recorded in `docs/STATE.md`: delete, enter, shift and
language switch still render as text glyphs because nothing resolves `data-icon`, which
P1.4 addresses; 34 of the 43 key shapes are approximated; `src/lib/names.ts` and
`test/names.test.ts` already exist and P2.2 step 9 builds its popover on them.

Nothing in this repository has ever been tested in a browser by an agent. The test suite
covers the library, not the interface. PJ tests the hosted page himself and reports back.
