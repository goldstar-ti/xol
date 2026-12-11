XOL state ledger
P0.1 done 38216b3 | bootstrap, schema gen, fixtures, deploy | settings: 1831, theme fields: 143, 9 tests
P0.2 done 8a34352 | schema facts, geom rules from source, 18 tests | gap: ToolKey format not in checkout; number row grid width unconfirmed; rowHeights and keyboard_width_percent not modelled
P0.3 done cd9f833 | canvas widgets, layout rename, save picker, WMKS wordmark, 42 tests | gap: keyboard zoom assumes 48 px padding; at 1280 wide the canvas scrolls sideways

P1.1 done f5239f1 | session autosave and resume, grouped change list with revert, version dialog, colour mode menu, 41 tests | gap: change list groups by three path segments so one layout's layers share a line (four would split them, PJ to decide); opening a file before resuming overwrites the saved session on the next autosave

P1.2 done 9232b16 | expandable change list, resume bar dismissal, usable versions, icon rail, styled scrollbars, long-press field reset, 41 tests | gap: switching to a version replaces the document and clears undo with no warning about unkept changes; no browser test was run

P1.3 done bc0b185 | save, continue or cancel before opening a file or switching version; saveFile now reports a cancelled picker (d093b85) | note: guards use hasUnsaved() rather than the plan's past.length > 0, so a just-saved document does not prompt; no browser test, no new tests

## Requests for later packages
- P2.1: on opening a layout, measure the keyboard and fit it to the pane automatically. PJ's
  pjRow1 layout opens taller than the pane and is cut off. This joins the zoom control that
  P2.1 already plans, and the P0.3 gap about zoom assuming 48 px of padding.
- P2.1: PJ also wants space to toggle the focused key, alongside the arrow keys and shift
  with arrows that the package already plans. Put the shared selection helpers in ops.ts so
  P2.4 reuses them rather than building the same range logic twice.
- P2.2: closed. PJ typed the label `p 1` himself, so the label field is not at fault.

Packages added from PJ's Phase 1 feedback, outside the plan's own order:
- P1.3 unsaved work guards, ready to run.
- P2.4 selection, which depends on P2.1 and carries one open question for PJ about how a
  range reads across rows.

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
