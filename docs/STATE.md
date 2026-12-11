XOL state ledger
P0.1 done 38216b3 | bootstrap, schema gen, fixtures, deploy | settings: 1831, theme fields: 143, 9 tests
P0.2 done 8a34352 | schema facts, geom rules from source, 18 tests | gap: ToolKey format not in checkout; number row grid width unconfirmed; rowHeights and keyboard_width_percent not modelled
P0.3 done cd9f833 | canvas widgets, layout rename, save picker, WMKS wordmark, 42 tests | gap: keyboard zoom assumes 48 px padding; at 1280 wide the canvas scrolls sideways

P1.1 done f5239f1 | session autosave and resume, grouped change list with revert, version dialog, colour mode menu, 41 tests | gap: change list groups by three path segments so one layout's layers share a line (four would split them, PJ to decide); opening a file before resuming overwrites the saved session on the next autosave

P1.2 done 9232b16 | expandable change list, resume bar dismissal, usable versions, icon rail, styled scrollbars, long-press field reset, 41 tests | gap: switching to a version replaces the document and clears undo with no warning about unkept changes; no browser test was run

P1.3 done bc0b185 | save, continue or cancel before opening a file or switching version; saveFile now reports a cancelled picker (d093b85) | note: guards use hasUnsaved() rather than the plan's past.length > 0, so a just-saved document does not prompt; no browser test, no new tests

Guard fix 56052fa | a resumed session now counts as unsaved, so opening a file over one asks
first. PJ hit this: resume() cleared the undo history and marked the work saved, and
hasUnsaved() required past.length > 0, which is empty after a resume or a version switch.
Covered by a test that fails against the old logic. 42 tests.

P2.1 done 59454ae | 43 key shapes, gradients, hints, phone frame with fit on open, canvas keys, order/between helpers for P2.4, 51 tests | gap: 34 shapes are approximated to the nine exact ones; SQUIRCLE needs corner-shape so it is newer Chrome only; the linear gradient angle is mapped as angleDeg + 90 and its direction is unconfirmed; delete, enter, shift and language switch still show text glyphs because no icon system resolves data-icon, which P1.4 addresses; hideHint and forceHint are assumed to be theme fields; fit can cut off the frame's empty top

P2.2 done 4a52bcc | inspector fields with Mixed for multi-selection, action and flick editors, key palette with drag to insert, layout and layer management, name builder, 80 tests | gap: `editable` is `id.startsWith('custom_')` rather than the plan's "built-in and asset_ are read-only", which matches WM Keyboard's own ids (the public fixture uses custom_1) and the fact that XOL only loads settings.custom_layouts, but a custom layout with any other id prefix goes silently read-only, so PJ to confirm against his real export; the tab and arrow templates use Android key codes 61 and 19 to 22 chosen by the agent, not confirmed in SCHEMA.md; the rename field's name suggestion is a labelled button rather than the planned dice icon, pending P1.4's icon system; the flick editor builds its own inputs instead of going through Field, against coding directive 4; no browser test

Orchestrator changes outside the package's Own list: 1ec481d added the onDropNew prop to
Keyboard.tsx before the package ran, since the palette could not compile without it; Field.tsx
gained a `mixed` prop and app.css an `.xo-droprow` class, both in 4a52bcc.

Deploy note: run 48757056164 for a62f5c5 failed in actions/deploy-pages after npm ci, the
check, the build and the artifact upload had all passed. It found 0 artifacts named
github-pages, then 2 on a `--rerun --failed`, which proves the first upload had in fact
landed and the deploy step had queried before it was visible. A `--failed` re-run cannot
fix such a run, because the retry uploads a second artifact under the same name and the
step then refuses the ambiguity. The workflow has no workflow_dispatch trigger, so the only
way to get a clean run is a fresh push to main. Adding workflow_dispatch to deploy.yml
would make this recoverable without an empty commit, which is PJ's call.

## Requests for later packages
- P2.1: on opening a layout, measure the keyboard and fit it to the pane automatically. PJ's
  pjRow1 layout opens taller than the pane and is cut off. This joins the zoom control that
  P2.1 already plans, and the P0.3 gap about zoom assuming 48 px of padding.
- P2.2: closed. PJ typed the label `p 1` himself, so the label field is not at fault.

Packages added from PJ's feedback, outside the plan's own order:
- P1.3 unsaved work guards, done.
- P1.4 header bar, ready to run: grouped icon only tools, separators, a right aligned file
  name in a monospace font that opens a rename dialog, and a four way colour mode segment.
- P2.4 selection, which depends on P2.1. PJ settled the range question: reading order is the
  default, with rectangle as a mode in a selection widget.

## Gate: Phase 1 (P1.2 fixes pushed, awaiting PJ's retest)
- [ ] Open the hosted page, open a file and make an edit.
- [ ] Close the tab, reopen the page and recover the work from the resume prompt.
- [ ] Keep two named versions and switch between them.
- [ ] Read the change list and undo one change from it with Revert.
- [ ] Reply with what passed and what did not. Next package: P2.1.

## Gate: Phase 0 (passed: PJ imported a saved layout through Layout & size → Import a layout)
- [x] Open https://goldstar-ti.github.io/xol/ on the computer.
- [x] Open the real backup.
- [x] Drag a key to another row.
- [x] Select **Save layout** and download the file.
- [x] Import the downloaded file on the S26 Ultra and confirm the moved key shows and nothing else changed.
- [x] Reply with what passed and what did not. Next package: P1.1.

## Later
- Customise the UI (PJ, 2026-12-11)
