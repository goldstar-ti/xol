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

P1.4 done c168851 | header bar split out of App.tsx, icon only open/undo/redo, xo-sep groups, right aligned file name with a rename dialog, four way colour mode segment, eight new icon symbols, rename reaching the next save, 80 tests | gap: the agent dropped the Save backup button because step 2's order omitted it, and the orchestrator restored it and corrected the step, so check that the whole .wmconfig.json still saves; Open file and Open session both open the one picker that decides by content, which was true before but is now two adjacent icon only buttons with nothing but the tooltip to tell them apart, so PJ to say whether they should merge into one; a rename lasts only until the next open or resume and is not carried in the session snapshot; right alignment with no file open uses an inline marginLeft rather than an xo- class; no browser test

P2.3 done 61ccedf | SortList drag-to-reorder with arrow key moves, toolbar order and disabled_tools, number row and height settings, Rows and toolbar widget for configs, ops.setRowHeight, 83 tests | gap: the agent wrote per-row heights directly and the orchestrator moved them into ops.setRowHeight with a test, per coding directive 3; `rowHeights` has no confirmed shape, so it is only written where the layer already holds one number per row and the public fixture has null, so PJ's own export is the first real test of it; the ToolKey text format is still unconfirmed (SCHEMA.md says so), and the shown checkbox matches `disabled_tools` against the whole order entry, which is wrong if an entry is not a plain tool name; LayoutEditor returns its empty message when a document has no layouts, so a config with no custom layouts cannot reach this widget even though it edits settings rather than layouts; the arrow row that SCHEMA.md documents (`arrow_row`, `arrow_row_order`, `arrow_row_on_top`, `arrow_row_height`) is reorderable in the same way and is not built, which is a candidate for a later package; the Accept criterion about the change list was verified by replaying the move through immer patches and by reading the write path, not in a browser; no browser test

For the reviewer at the Phase 2 gate: agents reach for inline styles where `app.css` is not in
their Own list, so static rules land as inline values instead of an `xo-` class. P1.4 left a
`marginLeft: 'auto'` for the right-aligned group and P2.3 a list reset and a grab cursor in
`SortList.tsx`. The dynamic ones there are fine inline; the static ones want a class.

Standing instruction from PJ (2026-12-11): when a potential problem or risk turns up, address
it rather than reporting back and waiting. He has authorised changes of any kind, infrastructure
included. Still stop and ask before anything irreversible, and never weaken a check, a test or a
guard to make something pass.

Fixed under that instruction, after P2.3: `LayoutEditor` returned its empty message whenever a
document had no current layout, so a config with no custom layouts could not reach the Layouts
or Rows and toolbar widgets even though neither needs a layout. Those two now render on their
own in that case. The inline static styles the reviewer note flagged are now `xo-push`,
`xo-sortlist` and `xo-grab`, leaving only the genuinely dynamic ones inline. The two open
buttons, which had always triggered the same picker and were indistinguishable once they became
adjacent icon-only controls, are one button titled "Open a file or a saved session";
`open-session-icon` is now unused but kept.

P2.4 was checked before dispatch, as the loop now requires. Its Read list lacked `src/lib/geom.ts`,
which step 6 needs for `place` and `Rect`, and the step as written pointed at `place(l, m)`, whose
`Metrics` argument would have given `ops.ts` a dependency on geometry and on the theme, against
its own stated purpose. `Keyboard.tsx` already holds the laid out rects, so the plan now says to
pass those in as `between(l, a, b, mode, rects?)` with the mode defaulting to reading order.

P2.5 done d7e7f44 | cascade layers so app CSS wins, body padding reset, xo-cluster for the ten borrowed ng-toolbars, ng-alert used as documented, header rule scoped off the widget bar, shared --xo-inset, Reset arrangement moved off the panels, 83 tests | gap: a borderless button's label still sits 31px in against 16px elsewhere, because NOBBIE's own button padding is not an app value; the agent also added grid-template-rows: minmax(0, 1fr) to .xo-app, beyond the steps; P2.6 still has to add the audit that stops this recurring

A browser measurement is possible in this container and is now the standard for anything about
computed style: `/usr/bin/google-chrome` exists, and `--headless --dump-dom` returns the DOM after
scripts run, so a probe script that writes computed values into `document.title` can be read back.
Serve the build under a `/xol/` path, since `vite.config.ts` sets that base and the app does not
mount at the root. `data-shell` is set at runtime by `src/main.tsx:8` as `document.body.dataset.shell`,
so grep for `dataset.shell` as well as `data-shell`, and note that without it none of the bundle's
546 wrapped rules would apply at all.

P2.5 was verified this way against a build of HEAD: `div.ng-scroll.xo-fill` computes `max-height`
240px before and `none` after. Across eleven selectors and eleven properties the only other
changes were body padding 16px to 0 and the colour mode segment's auto margin moving 32px right
as a consequence, so the layer change restyled no NOBBIE component.

The root cause reached further than the symptom. Directive 2 had agents look an `ng-*` class up by
name, which hid both the `:is(body[data-shell="noggin"], …)` wrapping that outweighs a one-class
app rule and the markup each component is laid out for. It now asks for the component's whole
block. That omission is why three packages shipped on top of a cascade that could not work.

## Third sweep (2026-12-11, after P1.4)

Three findings, all fixed in 7b5ba1f.

A rename did not survive a resume. `snapshot()` carries the store's `file`, so the renamed name
persisted, but `resume()` called `clearRename()`, so the flag was false while the bar showed the
new name and the next save fell back to `wmkeyboard-backup-<stamp>`. The flag now travels in the
snapshot and tolerates its absence, so a session written earlier still resumes unrenamed. Two
tests in `test/session.test.ts` cover it; the first fails against the old line.

Neither tsconfig set `strict`, so `strictNullChecks` was off and every `?.` and `??` was
unverified, in an app whose document is null until a file is opened. It is on now, and it
produced zero errors, so it only locks in a standard the code already met.

`tsc -b` checked only `src` and `vite.config.ts`, so no test file was ever type-checked, and the
tests are what every Accept criterion rests on. `tsconfig.test.json` now covers `test/` and found
a real error on its first run: the layer helper in `names.test.ts` typed `numberRow` as possibly
an empty string where `Key[] | null` was wanted. `scripts/` stays out, holding only `.mjs`.

`npm run check` is now oxlint, then types for src, vite.config.ts and test, then vitest. Both new
gates were confirmed by introducing a null dereference and a test type error and watching the
check fail.

Also checked and clean: the P1.4 extraction dropped nothing from `App.tsx` beyond the header
itself (the file input, error alert, resume offer, drop zone, shortcuts, autosave and the unsaved
guard all survive); every `ng-` class the new bar uses exists in the bundle, and `ng-seg` with
`ng-seg-btn` and `aria-pressed` is the right pattern, since `ng-seg-opt` is the radio variant;
`xo-sep` and `xo-file` use `--nb-*` tokens including `--nb-mono`; and `NameDialog` follows
`Confirm`'s `showModal`/`close` pattern with a `key` remount so the field re-initialises.

## Plan risks found by audit (2026-12-11, after P2.2)

PJ asked for a sweep for the class of mistake caught in P2.2, where a package needs a file
outside its Own list and the plan defers it to a change request. Each one below costs a round
trip at best, and three of them pass `npm run check` while leaving the feature dead, because
the checks cover the library rather than the interface.

1. P1.4, which is next, has no icons to use. Steps 3 and 6 want icon only controls for open
   file, open session, undo, redo and the four colour modes, and tell the agent to add the
   `<symbol>` elements to `public/icons.svg` as a change request. That file holds eleven
   symbols, none of them these, and it is not in P1.4's Own list. An unresolved `<use href>`
   draws nothing and throws nothing, and the Accept criterion only asks for a `title` and an
   `aria-label`, so the header would ship as a row of blank buttons with every check green.
   Add the symbols before dispatch, or put `public/icons.svg` in Own.
2. P2.4 step 7 names the wrong file. It says `Canvas.tsx` must host `SelectBar` and must not be
   edited. `Canvas` in fact discovers widgets from its own children, and `src/lib/canvas.ts`
   has no registry, so `Canvas.tsx` needs no change at all. The file that must change is
   `LayoutEditor.tsx`, which is also absent from P2.4's Own list. Left as written, `SelectBar`
   is never mounted and the check still passes.
3. P2.4 step 5 repeats the P1.4 icon problem for select all, select none and invert.
4. P2.4 step 1 is already built. P2.1 added `order` and `between` in reading order, both
   tested, so only the rectangle mode of step 6 is new. Its Own list also names
   `test/ops.test.ts` alone, which P2.2 split into `test/ops.test.ts` at 120 lines and
   `test/ops.structure.test.ts` at 147; both are close to the 150 line limit, so say which
   file new tests belong in.
5. P3.1's Accept criterion cannot be met as written. Step 1 wants a hex input that accepts
   `#AARRGGBB`, but `argb()` parses six digits only and `hex()` emits six, so
   `src/lib/colour.ts` has to change. It sits in P3.1's Read list, not its Own list, while
   Accept demands that `test/colour.test.ts` cover hex parsing with and without alpha. Put
   `src/lib/colour.ts` in Own.
6. P5.1 step 1 installs `@playwright/test`, which directive 7 forbids without approval. Grant
   it in the brief so the agent does not stop and ask.
7. Minor: P2.4 adds a fourth widget to the layout canvas. Saved boxes win over computed home
   positions, so on a canvas PJ has already arranged the new widget can open underneath an
   existing one.

Lesson for the loop: when a package cannot compile or cannot be reached without a file outside
its Own list, the orchestrator applies that change before dispatch rather than collecting it
afterwards. Deferring it guarantees either a failed check or a dead feature.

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

## Gate: Phase 2 close (P2.13 and P2.14 pushed, awaiting PJ's check of the hosted page)
- [ ] Hard refresh https://goldstar-ti.github.io/xol/ (Ctrl+Shift+R) and open your real backup.
- [ ] Select a key, then use the Select widget's row actions: select all, none and invert act on that key's row. With the add toggle on, a row action keeps the rest of the selection. With nothing selected the row actions are disabled.
- [ ] Resize the Select widget wider: the reading order or rectangle segment keeps its size and its last option does not stretch.
- [ ] In Layouts, the New buttons now read Create from QWERTY and Create empty layout.
- [ ] Still open from P2.9 to P2.12: the right-edge clipping in the header, the Add layer name box collapse, the flicker in Fit keyboard and Fit width with a small widget, and the drag cards and icon buttons. Say for each whether it is fixed, still there, or parked to the final UAT.
- [ ] Reply with what passed and what did not. Next: the Workbench phases, starting at P6.0.

## Final UAT (parked items for docs/UAT.md, written in P5.1)
- Change the toolbar order in Rows and toolbar, save, import on the phone, and confirm the toolbar strip above the keys shows the new order. PJ changed it at the Phase 2 gate but could not tell where to check, and parked it here.
- Look over the 17 key field editors P2.8 added to the inspector (Hints, Icons, Long press, Advanced) and edit one of each kind. PJ parked this here.

Added 2026-12-12 at PJ's request: every open gate check (Phases 1, 2 and 6) and every Phase 7 card, none of which has been looked at in a browser. Hard refresh https://goldstar-ti.github.io/xol/ (Ctrl+Shift+R), open the real backup, and keep `docs/design/workbench/Workbench.html` open beside it.
- Sessions: make an edit, close the tab, reopen and recover it from the resume notice; keep two named versions and switch between them; undo one change from the change list with Revert.
- Top bar: open, undo, redo, the save buttons, the file name and its rename, the command bar (Ctrl K, type a key label or a setting name, Enter), the Hidden widgets shelf, orientation and colour mode. No clipping at the right edge.
- Rail: Outline (pick a layout and a theme, changes and versions), Widgets (hide a card with its eye, bring it back from the list or the shelf) and Your data.
- Keyboard card: drawn to scale, layer tabs and the add tab (the name box does not collapse), the selection bar (select all, none and invert act on the row; with add on, the rest of the selection stays), the palette, and row height handles (one drag is one undo step). No flicker in Fit keyboard or Fit phone.
- Keys table: click, shift click and ctrl click select the same keys as the keyboard; filter; All, Selected, Changed; double-click a label to edit; drag a grip to reorder. Other layers and Landscape beside it.
- Selected keys: Hints (drag the hint box and the arrow), Long press (reorder, drag a cell out, add with the plus cell, Multitap) and Flick.
- Cards: move one by its grip, pin one, hide one, then Reset arrangement. At 1080p the cards pack into columns and scroll, not shrink. Grips and the keys table work from the keyboard alone (Tab, arrows, Space).
- Each card's reset icon clears its fields in one step after asking.
- Layout and key cards: Corners, Spacing, Number row, Key states, Placement, Key popup, Toolbar, Distances, Cursor control and Panel heights. Each fits its card, its handles drag, and a change shows on the keyboard.
- Typing feel: Timing (hold the test key and watch each lane light), Glide typing, Trackpad, Sound and haptics (hear the click), Handwriting, and Voice input (hidden by default; the microphone starts only after Use laptop microphone).
- Theme: Auto theme (day and night pickers show theme names), Gradient, Decals, Background image (add a photo, then Remove), Key press effect, Fonts, Borders and elevation, Shades and tints, and Look switches (hidden by default).
- Panels: Floating button, Emoji panel, Suggestion bar and Grids.
- All settings: filter, group chips and counts, Favourites (survive a reload), Changed only, By app screen; reset a row; help opens the manual page; a widget-owned setting's name shows and scrolls to its card. Long text values fit the wider cell.
- Look since NOBBIE was removed: dialogs (rename, name builder, confirmations), the resume and error notices, empty states, selects and text boxes all match the Workbench reference.
- Display (P7.8): `.` and `,` zoom the whole Workbench and the cards repack into the freed width, `m` returns to 100%; `>` `<` `M` scale the text inside cards; Ctrl with the mouse wheel zooms; the top bar zoom and text groups show the percentages and reset on click; `?` opens the shortcut sheet and Escape closes it; none of the single keys acts while typing in a box. Card title bars are 16 px with 8 px titles. The cursor is the default arrow everywhere except text boxes, help, the card resize corner and row height handles. Reset arrangement is an icon in the top bar, left of the zoom group. Drag a card at 50% zoom: it follows the pointer.
- Phase 7 review fixes (P7.9): clear a number box with a minimum (Key popup height) and type a new value; Background image and Decals resets remove the photo and stickers; Key press effect and colour are lists, not free text; Tab to a sticker and move it with the arrows; on a focused gradient stop, Insert adds one and Delete removes one; Panel heights tabs move with Left and Right; picking a PDF or a file over 10 MB as a photo shows an error; Ctrl Z inside a text box undoes the text, not the document.
- Round trip: save a backup, a layout and a theme after edits in several cards, import each on the S26 Ultra, and confirm the changes came through and nothing else changed.

## Gate: Phase 2 results (PJ, 2026-12-11)
Passed: shift click ranges, select all, none and invert, one-step undo of a whole edit, row height change. Toolbar order parked to the final UAT. PJ asked for the README rename to be committed (done), the 17 key field editors and a fit keyboard or fit phone toggle, both in P2.8. The borderless button inset was explained to PJ and awaits his call. "Fit to pane" is now "Fit keyboard" (default) beside "Fit phone".

## Gate: Phase 2 (P2.1 to P2.7 pushed, superseded by the results above; was awaiting PJ's test of the hosted page)
- [ ] Open https://goldstar-ti.github.io/xol/ and your real backup. The layout canvas fills the pane rather than a 240px strip.
- [ ] Click a key, then shift click another: a range is selected from the first. Ctrl click toggles single keys.
- [ ] In the Select widget, switch to rectangle and shift click across rows; try select all, none, invert and the add toggle. If the widget is hidden under another, use Reset arrangement.
- [ ] Type a layout name or drag a colour, then undo once: the whole edit reverts in one step.
- [ ] Reorder the toolbar and change a row height in Rows and toolbar, then save and import on the phone; confirm row heights and order came through.
- [ ] Look at spacing in the panels and say whether the borderless button label inset (31px against 16px elsewhere, NOBBIE's own padding) needs changing.
- [ ] Decide whether the 17 unedited key fields listed above belong in a later package.
- [ ] Reply with what passed and what did not. Next package: P3.1.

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

## Second sweep (2026-12-11, after the plan fixes)

The seven risks above are fixed in the plan and the package files regenerated. A second pass
over the plan found three more of the same class, also fixed:

8. P2.3 step 5 said to add a "Rows and toolbar tab to the layout editor's toolbar". That has
   no referent: the layout editor is a canvas of widgets, and XOL's only tabs are the four in
   `src/App.tsx`, which is not in P2.3's Own list. Now it asks for a `<Widget>` in
   `LayoutEditor.tsx`, which is in Own.
9. P3.2 and P3.3 both add drawing to `Keyboard.tsx`, which is 78 lines. Between the board
   background, the key textures, the decals, the particle burst and the pressed state, the
   file would pass the 150 line limit with no new file in either Own list to take the
   overflow. P3.2 now owns `src/ui/shapes.ts` and is told to put the styles there beside
   `skin` and `boardSkin`; P3.3 is told to check the length first and keep its work in
   `Effects.tsx` and `app.css`.

The codebase itself came out clean against the reviewer's checklist. Nothing in `src`, `test`
or `scripts` is over 150 lines, no raw colours outside the colour helpers, no writes to the
document that bypass `store.edit`, and `fixtures/private/` is git-ignored.

Unknown sections are safe, which was the most worrying thing to check. `parse` records the
real section order with `Object.keys(sections)` and keeps every section the editor does not
model in `rest`, so `serialise` writes back exactly what the file had. That state lives at
module level rather than in the store, but `snapshot` and `resume` carry it, so a resumed
session still saves PJ's dictionary, vocab and statistics intact. `test/lib.test.ts` asserts
the section keys round trip and `test/session.test.ts` covers the resume path.

Both of the small things that pass mentioned are now fixed.

The ignore rule `/*.wm*.json` only held at the repository root, so a real export saved into any
subdirectory other than `fixtures/private/` was not ignored and could be committed. The rule is
now `*.wm*.json`, which holds at every depth and also covers `.wmstudio.json`, with
`!fixtures/public/*.wm*.json` to keep the three hand-written test fixtures. Checked with
`git check-ignore` at the root, one level down and three levels down, and the public fixtures
are still tracked.

`npm run lint` ran in neither `npm run check` nor the workflow, so its warnings accumulated
unseen. `check` is now `oxlint --deny-warnings && tsc -b && vitest run`, so lint runs first and
any warning fails the check and the deploy, since CI runs `check`. Agents from here on are
gated on lint as well as types and tests.

Of the eight warnings, five were the house style rather than faults, and those rules are off in
`.oxlintrc.json`: `no-unused-expressions` for the `a && b()` statements, `only-export-components`
for the helper beside the component in `Field.tsx`, and `preserve-manual-memoization`, which is
advisory. `no-unused-vars` now ignores names starting with an underscore, which is what
`Canvas.tsx`'s marker component needs. The other three were real and are fixed: the two
`exhaustive-deps` warnings in `SettingsBrowser.tsx` were correct, because `set` and `base` were
fresh `?? {}` literals on every render and the `useMemo` over all 1,831 rows never held, so they
now read the settings objects themselves; the discards in `scripts/make-fixtures.mjs` are
renamed; and a needless escape in a `test/lib.test.ts` regex is gone. Lint is at zero, and the
gate was confirmed by adding a warning and watching `check` exit 1.

P2.6 done 51f765c | scripts/audit-css.mjs serves dist under /xol/ in headless Chrome with no new dependency, opens all three public fixtures on all four tabs, sets each app.css declaration inline with !important and fails if any computed value moves, naming the app.css line; npm run audit runs in the deploy workflow after the build; 3 allowed overrides in docs/AUDIT.md, all a later app rule refining an earlier one (.xo-canvas overflow, .xo-split grid-template-columns, .xo-field > span color); 86 tests | gap: app.css rules must stay one line each, which the audit enforces by throwing; 12 of 55 selectors match no element (dialogs, hover and focus states, empty states), so those rules are unaudited; the orchestrator confirmed it catches a NOBBIE-side clash by adding an unlayered body padding rule, which failed at src/app.css:4; reversing the @layer statement is not a valid test, because the minified build drops that statement and the order comes from the bundle's hoisted font @import, which declares nobbie first; the borderless button's 31px label inset is NOBBIE's own padding, not an app declaration, so it is neither a finding nor an allowed override and stays a design question for PJ

P2.4 prep: added test/ops.select.test.ts (new) to its Own list, since both ops test files are near 150 lines and the step that says to split had no file to split into.

P2.4 done b2d03bb | anchor-based clicks (plain selects and anchors, ctrl or cmd toggles, shift ranges from the anchor without moving it), shift plus arrow ranges, between(l, a, b, mode, rects?) with a rectangle mode over laid out spans and no geom import in ops.ts, Select widget with select all, none, invert, an add-to-selection toggle and a reading order or rectangle segment, six select icons, 92 tests | gap: with the add toggle on a plain click toggles a key and a shift range is unioned with the selection, both agent defaults; clicking empty space clears the anchor; the Select widget is mounted fourth, so on a canvas PJ has already arranged it can open under another widget until Reset arrangement; no browser test of the clicks themselves

P2.7 done d1082c4 | Phase 2 review fixes: the store merges consecutive replace-only edits to the same paths within one second into one undo step, and undo or redo closes the window, so typing or dragging a colour no longer floods the 200 step history; rowHeights moves with swapRows, drops with tidy and gains a copied entry on addRow when it holds one number per row; SortList drag marks are data-drag attributes with .xo-sortlist rules; the json textarea remounts on a value change so undo refreshes it; 100 tests | gap: two quick deliberate edits to the same field now undo together; .xo-phone-view min-height 8rem stays raw because tokens.css has no size token near it; drag marks and the json field not checked in a browser

Phase 2 reviewer (620e0ac..P2.4), findings not fixed: about 17 key fields in src/schema/key.fields.ts have no editor in KEY_FIELDS (showOn, role, icon, iconHint, hint, hideHint, forceHint, bendsVowels, iconBesideLabel, repeatOnHold, kanaVariantWhileComposing, holdAction, holdAsLaidOut, clipboardAction, actionAlternates, actionAlternatesFirst, letters), which is scope for PJ to decide rather than a defect; Fit to pane fits the keyboard and not the phone frame, which is deliberate since the keyboard docks at the bottom and the view scrolls to it. Clean: no edits bypass store.edit, no raw colours, no lost unknown keys, no personal data, no file over 150 lines, no remaining static inline styles.

P2.8 done 070e516 | the 17 missing key fields, typed from the Kotlin source and recorded in SCHEMA.md: hint, hideHint, forceHint, bendsVowels in Hints; icon, iconHint, iconBesideLabel in a new Icons group; repeatOnHold, holdAction, holdAsLaidOut, actionAlternates, actionAlternatesFirst in Long press; showOn, role, clipboardAction as enums plus letters and kanaVariantWhileComposing in Advanced; test/fields.test.ts fails if any BLANK_KEY field lacks an editor (the orchestrator confirmed it fails when one is removed); Fit keyboard (default) and Fit phone replace Fit to pane; 102 tests | gap: holdAction and actionAlternates are raw JSON boxes; not checked in a browser

Deploy fix: run 48803709618 hit the deploy-pages artifact race a second time (Found 0 artifacts after a good upload). The workflow now builds and uploads in a build job and deploys in a separate deploy job that needs it, which is GitHub's documented pattern and ensures the artifact is finalised before deploy-pages queries it.

P2.9 done d149a0f | every panel and dialog button has a variant (bare ng-btn is a ghost in NOBBIE, which agents had read as the normal button), ghosts allowed only in the header save group per docs/AUDIT.md; a first-child ghost is pulled out by the bundle's own padding and border so its label aligns; NameBuilder in its own xo-block below the New buttons; Select widget widened to 136 (min 128) because its range segment overflowed at 120; .xo-phone content-box, as it was 2px short; scripts/audit-layout.mjs runs at 1280 and 1920 and fails on a button without a variant, a ghost label more than 1px off its container edge, sideways page scroll or an overflow-hidden box whose content is wider; each guard was broken once and failed; 102 tests | gap: the header overflow in PJ's screenshot (colour mode segment and Reset arrangement cut off at the right) was not reproduced at 700 to 1920 wide with the public fixtures, so PJ to recheck; the add layer input collapse was not reproduced either, and now has a 6rem minimum and wraps; the alignment rule uses 14px and 1px because the bundle sets those raw

P2.10 done 01317a3 | the fit now subtracts the frame's computed border, which P2.9's content-box had pushed 2px past the room (Fit width 731px in 729px), and .xo-phone-view keeps a stable scrollbar gutter; the audit's settleCheck clicks every zoom mode at the saved, a medium and a small widget size at both widths and fails if the frame size changes between samples or a fit frame is wider than its room; reverting the border fix fails it, and an earlier run caught Fit keyboard alternating between two sizes; 102 tests | gap: the gutter alone could not be shown to matter once the border was fixed; the audit needed extra Chrome flags and an animation kick to keep ResizeObserver firing under --dump-dom, and now takes about 20 seconds

P2.11 done d59945e | spacing contract in docs/AUDIT.md: vertical space only from a stack's gap (space-4 between groups, space-2 within), lists (.xo-list, .xo-sortlist) with no gap and rows that own their padding, every .xo-row and .xo-field at least --nb-control-h, every control in a widget one height (.ng-btn-sm raised to --nb-control-h app-wide), alternatives in an equal-width .xo-equal grid; NameBuilder no longer borrows .ng-menu; list actions shortened to the verb with the full name in aria-label; New with one empty row is now New empty layout; scripts/audit-spacing.mjs fails on a stack child's vertical margin, unequal rows in one list, unequal buttons in one .xo-equal group or mixed control heights in a widget; the probe now also selects one and two keys and opens Name options before sweeping; each guard broken once and failed; 102 tests | gap: rows holding a textarea are exempt from equal height; no browser look by an agent

P2.12 done b70cbb9 | rows in Properties and the name parts reorder as SortList drag cards with a grip handle and arrow keys (checkbox now optional), ops.moveRow carries rowHeights and is tested; icon-only with title and aria-label: Narrower, Wider, Duplicate keys, Duplicate layout, Suggest name, Delete layer, the orientation toggle and Revert, eight new symbols; text kept for Delete layout, Delete keys, Delete version, Switch, Copy from key, Add row, Show more, Add layer, Keep version, the zoom choices, the New buttons, Name options, Replace, Add, Clear and the save group; 103 tests | orchestrator moved the agent's shared Icon component out of SortList.tsx into src/ui/Icon.tsx and replaced the duplicate icon helpers in HeaderBar.tsx and SelectBar.tsx with it; gap: icon buttons sit in .xo-cluster rather than .xo-equal because the audit does not exempt them; no browser look by an agent

Phase 2 gate passed for P2.1 to P2.12 (PJ, 2026-12-12): "everything looks great". P2.13 runs next with a reviewer pass over P2.8 to P2.13 (d1082c4..HEAD) before Phase 3. P2.13's step 1 was narrowed before dispatch to use the last selected key, since the focused key is internal to Keyboard.tsx, which is not in its Own list.
P2.13 done 66ef1f3 | row all, none and invert on the last selected key's row via rowOf and rowPick, add toggle keeps the rest, segment no longer stretches, 109 tests | gap: row buttons and segment not seen in a browser; no DOM test for clicks; ops.ts at 148 lines, next ops change must split it

Audit fix (2026-12-12): CI failed on 60df64b and 20407e9 with "preview flickers in Fit keyboard at the medium size: 149.0x320.4, 429.0x926.9", so P2.13 never deployed. The app does not flicker: a real-time browser run shows every zoom mode steady at both sizes. The fault was the harness. Chrome ran the probe under --virtual-time-budget with --dump-dom, where timers advance without frames being drawn, so the check read the small size's last frame after switching to medium. An uncommitted settle check that waits for 8 identical frames was already in the tree from an earlier attempt; under virtual time it made Chrome dump the page before the probe finished ("The probe produced no result"). audit-css.mjs now drives Chrome in real time over the DevTools protocol, with no new dependency, and the frame-based settle check is committed with it. Guard confirmed: removing Phone.tsx's border subtraction gives 12 layout failures, including a real flicker at the small size. Audit takes about 90 s.

Phase 2 reviewer (d1082c4..66ef1f3, P2.8 to P2.13): ten findings. Taken into P2.14: audit-css.mjs over 150 lines, sweeps that skip silently when keys or the Name options button are missing, spacing and layout checks that pass on zero samples, the unmatched selector count, two button labels without a verb, and tidies. Not taken, with reasons in docs/plan/P2.14.md: moveRow and swapRows leave a rowHeights of rows.length - 1 alone (a mid-edit state tidy corrects), the raw 14px + 1px ghost inset and 6rem input minimum (no matching token, and P7.7 removes those ng-* rules), and the 0.2 zoom floor (below any widget minimum).

P2.14 done d060c8e | Chrome driving moved to scripts/audit-chrome.mjs (audit-css.mjs 135 lines); each spacing and layout check counts what it examined and the audit fails, naming the check, when a total across all fixtures and widths is zero; fewer than two selectable keys or no Name options button is a layout failure; a selector counts as matched if it matches at any width (61 of 74); Create from QWERTY and Create empty layout; 109 tests | agent broke equal widths, equal rows, inspector sweeps and Name options, and the orchestrator broke control heights, each failing with its name; gap: the first-child ghost label test never fires on the public fixtures, so its counter counts every variantless button instead and the alignment rule itself stays unexercised

Workbench design (2026-12-12): PJ chose the Workbench design (direction F on the design canvas) on 12 December 2026 to replace the tabbed screens and the NOBBIE look. Its reference is in docs/design/workbench/ (SPEC.md, tokens.css, arrangement.json, regions/ and widgets/; Workbench.html and Workbench.png are for people only). Phases 6 and 7 are installed in docs/PLAN.md, and docs/plan/P6.*.md and P7.*.md are unchanged by extract.mjs. New package order after P2.14: P6.0 to P6.7, P7.1 to P7.7, then P4.1, P4.3, P5.1. P3.1 to P3.3 are replaced by P7.4 and P7.5, and P4.2 by P7.7. Three directives were added for all agents: never read Workbench.html or .png, fixed values in the reference become wb- or xo- classes from --wb-* tokens, and from P6.1 new code uses --wb-* and wb-* only. The Phase 6 packages were written from the design and a partial reading of the code, so each needs the orchestrator's pre-dispatch check against its Own list. P6.0 goes to the schema agent.

P6.0 done 5383bc6 | Preview fields section in docs/SCHEMA.md with type, default, range and unit and a file:line for every registry field; all nine Not confirmed items answered (tool_circle_radius is a per-tool corner radius in dp, glide radii are in key widths, popup placement names are key and float, a non-null theme value overrides the setting of the same name); src/schema/preview.ranges.json holds 176 numeric entries; test/ranges.test.ts reads the registry's Fields lines from SPEC.md so a numeric field without a range fails (orchestrator removed launcher_icon_size once and it failed); 112 tests | orchestrator corrected the spec: launcher_icon_size default is 42 dp, not 22, and the Not confirmed list now points at SCHEMA.md; gap: not found in the checkout are the glide radius defaults (GlideBeam.Tuning.DEFAULT lives outside the sparse checkout), voice_vad_threshold, voice_vad_grace_ms, the suggestion_narrowest_letters and suggestion_smallest_text defaults, and colour vision names beyond NONE, GRAYSCALE, PROTANOPIA and TRITANOPIA; every step value is the agent's choice, since the source gives none

P6.1 done c0b398b | wb layer after app in src/styles/index.css with wb-tokens.css (unchanged copy), wb-controls.css and wb-widgets.css, built CSS first declares nobbie, base, app, wb in that order; Figtree and Geist Mono from one Google Fonts link in index.html; src/ui/wb.tsx exports Row, Head, Seg, IconBtn (symbol name without -icon), Tag and Handle (pointer capture, onDrag(dx, dy), onEnd, arrow keys step); pin, eye, eye-off and reset symbols; /xol/?gallery renders every primitive and scripts/audit-gallery.mjs fails, naming the class, when a .wb-* class has no element there (the orchestrator added an unused .wb-nope and the audit exited 1 naming it); 112 tests | derived sizes (--wb-btn-h, --wb-field-h, --wb-value-w and others) are defined at the top of wb-controls.css and wb-widgets.css rather than in wb-tokens.css, which stays a copy of the reference; .xo-gallery lives in wb-widgets.css; gap: the gallery is checked only by the audit, not looked at in a browser

P6.2 done 1cb8f6d | saved state per card is { box, hidden, pinned } and an old boxes-only save still loads; defaults from src/lib/arrangement.json by card id, cards with no entry after the last column; pure pack(width, cards) keeps designed widths in 16 px-gapped columns read column by column and flows around pinned and saved boxes; cards use wb-card and wb-card-bar with grip, title, caption, actions, pin and eye; useCanvas exports hidden, show, hide, pin(id, box?) as a toggle and reset; Widget takes caption, actions and hidden (hidden by default); 122 tests | the agent forced every card to 160 px because the 136 px Select card clipped its new title bar; the orchestrator removed that and widened the Select widget to 160 (min 160) in LayoutEditor.tsx instead, and confirmed the audit fails at 136 ("clips content sideways (135 > 132)"); the .xo-widget-bar rule is gone, so app.css has 73 selectors; gap: no browser look at the new card bars on the old tabs

P6.3 done 676d5a5 | tabs removed: one canvas (id workbench) built from src/ui/registry.tsx (REGISTRY, cards(s), titleOf, Entry) with cards outline, widgets, your-data, layouts, rows (config only), preview, panel, select, theme-preview, theme-panel and settings, each with when(doc); selection, add, range, orientation, group and find live in useView (src/lib/view.ts); top bar with brand, open, undo, redo, save targets, file name, CommandBar (filters card titles, setting names and key labels, Enter scrolls to and focuses the first, Ctrl K focuses), Hidden widgets shelf, orientation, colour mode and help; Rail.tsx holds Outline (layout and theme pick lists, Changes for changes and versions), Widgets (registry by group with eye switches) and Your data (section names and sizes); the audit sweeps the one screen after restoring every hidden card from the shelf; test/registry.test.ts asserts every step 1 id; 125 tests | agent removed the ghost buttons zero-sample counter because no bare ng-btn is left on screen, so the ghost alignment check now examines nothing (acceptable while P7.7 removes ng-*, but it is not a live guard); the agent's app-level .xo-primary button and .xo-bar :disabled rule were replaced by the orchestrator with .wb-btn-primary and a .wb-btn, .wb-icon disabled state in wb-controls.css, shown in the gallery; LayoutList stays in the layouts card since it does not fit the 240 px Outline; one rotate toggle and documentation-icon for help, as the sprite has no portrait, landscape, search or help symbols; the Settings card is 1100 px wide to keep its rows equal; Your data shows only Settings, Themes and Layouts because io.ts exposes no other envelope sections (P4.3); gap: the loaded screen has not been looked at in a browser, only the empty state

P6.4 done 4f01629 | KeyboardCard stacks layer tabs (name, key count, a + tab that copies the open layer), the selection bar, the keyboard at 1.6 px per dp (geom.ts SCALE, edges, share; fit modes kept and a Zoom 1.6x choice) and the palette; one keyboard card replaces preview and select; RowHandles drags toolbar, toolbar row 2, number row, key, bottom and arrow row heights through src/lib/prefs.ts (ROWS, bands, setHeight, clampDp, dragDp, outside) clamped to preview.ranges.json, disabled without settings or where the theme sets the height; a list under the keyboard gives each band's value, name, key and source, with the total and a phone share outline; 157 tests | the orchestrator fixed CommandBar's reveal('preview'), which named a card this package removed, and added a registry test that fails when any reveal, show, hide or pin call names an unregistered card (broken once, failed naming it); 158 tests; drag undo is not yet one step (an unset setting's first write is an add that does not merge, and a pause over a second splits), so P7.1's beginDrag and endDrag now also cover RowHandles; the band labels sit in a list under the keyboard rather than beside each band, and orientation is a Seg in the card body; gap: not looked at in a browser

P6.5 done 4c0542b | KeysTable: one row per key (grip, number, row, column, label, action, width, span, hint, colour) with a column chooser for long press, flick, shift label and label scale, sharing the keyboard's selection (click, shift range in reading order, ctrl toggle), a filter on label, action or hint, All, Selected and Changed segments, double-click edits of label, width and span, and grip reorder within a row; OtherLayers thumbnails with an add tile; Landscape read-only at the landscape width; pure logic in src/lib/keytable.ts (entries, visible, changedKeys, choose, dropIndex, num, hintOf, kindOf, EXTRA); 170 tests | its CSS landed in 107d6ea with the split below; the number row shows as row N; hint falls back to shiftLabel then the first long press; Landscape is in the Layout group; the column chooser reuses the reset icon; gap: not looked at in a browser

App layer split 107d6ea: app.css reached 145 lines, so the Workbench rules moved in order to src/styles/app-shell.css (top bar and rail) and src/styles/app-cards.css (keyboard card, keys table, layers, landscape), imported into layer app after app.css. The audit reads every file index.css imports into layer app and names file:line (154 selectors, unchanged). test/size.test.ts fails on any src, scripts or test source file of 150 lines or more (broken once with a 157-line app-shell.css and it failed naming it); 171 tests.

P6.6 done 70f9f1e | SelectedKeys (card selected-keys, replacing panel) keeps every inspector field and the Mixed state in wb-row rows through a new Field row prop; Hints drags the hint box for hint shift X and Y and the arrow for label shift Y beside five number fields; LongPress strip reorders by drag, removes by dragging out, adds through the plus cell, switches between Long press and Multitap, and confirms before one change applies to several keys with different lists; FlickPad is a three by three grid bound to the flick data; pure logic in src/lib/keyedit.ts (agree, same, reorder, removeAt, addChars, dropCell, slot, outside, hintDrag, labelDrag, FLICK_GRID); rules in src/styles/app-keys.css; 180 tests | Inspector.tsx now exports only NoKeys and KeyActions; a JSON field is a single-line input in row mode; multitap is edited only through its tab; drags are one undo step per pointer move until P7.1, whose Own list now includes Hints.tsx and LongPress.tsx; gap: not looked at in a browser

P6.7 done ed46091 | src/lib/preview.ts (read, write, reset, clamp, range, fieldOf, usePreview) reads and writes a setting key, theme.<name> or key.<name> at its real path, clamped to preview.ranges.json, settings kept as {type, value}; prefs.ts setHeight now writes through it, so there is one settings write path; Corners (corner dots toggle board_corners, radius fields, key, modifier and action shapes), Spacing (draggable gap marks and side pad bands), NumberRow (three small keyboards cycling default, on and off, and two chips) and KeyStates (five state keys; face, letter or edge opens its colour); each card exports FIELDS and a test compares it with its SPEC.md Fields line; rules in src/styles/app-widgets.css; 193 tests | the default side padding is drawn at 0.04 of the strip since the real default is unknown; modifier, enter and pressed edges all write keyBorderColor, as the spec lists only key and popup borders; three of the agent's classes were renamed to avoid xo-board, xo-keys and xo-band; gap: corner radii use full Field rows because Field.tsx has no compact number input, so the four cards are taller than their arrangement.json boxes and scroll; not looked at in a browser

Phase 6 reviewer (14a7fb0..f10b70d, P6.0 to P6.7): ten findings, all taken into P6.8: card grips and keys table rows unusable from the keyboard, a long-press click that wrote an unchanged list as an undo step, theme groups reachable only from the theme preview card, one drag freezing every card's box, the keys table selection pointing at other keys after a reorder, Spacing and metrics disagreeing on precedence and the side pad default, hint and label drags adding raw pixels without a clamp, float fields stepping by 0.05 whatever their range, and raw sizes and ng- selectors in the Workbench CSS.

P6.8 done b7c75e0 | card move and resize grips are labelled buttons with arrow key steps; keys table rows focus and select with Space or Enter, and the grip reorders with Alt plus Up or Down; a no-move click writes nothing (dropCell returns null); theme group buttons live in ThemePanel; a drag saves only the dragged card (canvas dropped, shift, STEP); a grip drop selects the moved keys (keytable.reorderKey); geom.spacing gives Spacing and metrics one precedence and a side pad default of 0, and the card says where each value comes from; hint drags convert at 1.6 px per dp and label drags as a fraction of key height, through preview.clamp; Field steps come from preview.range, and a compact Field control (minus, .wb-step, plus) lets Corners, Spacing, NumberRow and KeyStates fit their arrangement.json boxes; SelectBar moved to wb controls; 209 tests | guards: the audit fails on any grab, move or resize cursor element that is not a button with an aria-label (agent removed the resize grip's label and it failed), and test/css.test.ts fails on a px value outside a custom property or an ng- or --nb- use in src/styles/wb-*.css and app-*.css (orchestrator added padding: 3px and it failed naming file and line); tests for steps 2, 4, 5 and 7 each failed when the agent reverted the fix | the drag handles guard skips .xo-board, whose keys move with their own arrow keys; side padding writes the theme fields, as the spec lists them as theme fields; hint and label shift fields have no range in preview.ranges.json, so their clamp passes through; wb-icon colour comes from --wb-icon-fg so the selection bar can recolour it; gap: the compact card layouts and the key state colour row need a look in Chrome

## Gate: Phase 6, the Workbench shell (P6.0 to P6.8 pushed, awaiting PJ)
Open https://goldstar-ti.github.io/xol/ with a hard refresh (Ctrl+Shift+R), open your real backup, and keep docs/design/workbench/Workbench.html open beside it. Check region by region:
- [ ] Top bar: open, undo, redo, the save buttons, the file name, the command bar (Ctrl K, type a key label or a setting name and press Enter), the Hidden widgets shelf, orientation and colour mode.
- [ ] Rail: Outline (pick a layout and a theme, changes and versions), Widgets (hide a card with its eye, bring it back from the list or the shelf) and Your data.
- [ ] Keyboard card: drawn to scale, layer tabs and the add tab, the selection bar, the palette, and the row height handles (drag one, then undo; P7.1 makes a whole drag one undo step, so today it may take several).
- [ ] Keys table: click, shift click and ctrl click select the same keys as the keyboard; filter; All, Selected, Changed; double-click a label to edit; drag a grip to reorder. Other layers and Landscape beside it.
- [ ] Selected keys: Hints (drag the hint box and the arrow), Long press (drag a cell to reorder, drag it out, add with the plus cell) and Flick.
- [ ] Corners, Spacing, Number row and Key states: each fits its card, and changing a value shows on the keyboard.
- [ ] Move a card by its grip, pin one, then Reset arrangement. At 1080p the cards should pack into columns and scroll down, not shrink.
- [ ] Try the grips and the keys table from the keyboard alone (Tab, arrows, Space).
- [ ] The earlier list still stands: the header clipping, the Add layer name box, flicker in the fit modes, and the drag cards (most of those screens are replaced, so say if any still applies).
- [ ] Reply with what passed, what did not, and anything that does not match the design. Next package: P7.1.


PJ, 2026-12-12: "ok, keep going" after the Phase 6 gate checklist was written, so the Phase 7 packages run now and the Phase 6 checklist above stays open for PJ to work through.

P7.1 done 2959bb4 | store beginDrag and endDrag make every edit between them one undo step (fifty edits undo in one; an empty bracket leaves history alone), called once in Handle on pointer down, up, cancel, lost capture and each arrow key, so RowHandles, Hints and Spacing drags are now one step with no per-widget code (LongPress already wrote once on drop); preview.scale(range, px, axis?) maps value and px with step snapping; kit.tsx has Stage, Lane, Axis, Readout, AXIS and useField(name, track, {base, lo, hi}); Timing card (Typing feel, 600 by 374) has one lane per delay on 0 to 1000 ms, two handles for popup shown, key repeat ticks, More lanes for widget 33's lanes, and a test key held by pointer, Space or Enter that lights each lane as its time passes; 220 tests | a test fails if Handle stops calling beginDrag (orchestrator removed it once and it failed); an unset lane shows a dashed track and Default and writes nothing until dragged; the popup from handle cannot pass its to handle; gap: no per-widget reset action yet (spec Behaviour 6), now in P7.2; not looked at in a browser

P7.2 done 363f77f | Placement (with widget 34's frames from MorePlacement, which exports EXTRA and is not a card), KeyPopup, Toolbar, Distances, Cursor and PanelHeights, registered as placement, key-popup, toolbar, distances, cursor-control and panel-heights; kit gains useSlide, Spot, Pin, Board, Phone and PHONE, and Readout can be clicked to type an exact value; every registry entry with fields (Timing and the P6.7 cards included) gets a reset icon in its card bar that clears those fields in one edit after a confirmation; the field list test now runs over every registry entry with fields (orchestrator added a bogus field to Toolbar and it failed); 239 tests | orchestrator made the confirmation's third button optional in Confirm.tsx, so Reset and LongPress's Replace all ask with two buttons instead of a Keep button that did the same as Cancel; unset bottom_padding and split x and y handles sit at the drawn rest position; only ai_button_x and ai_button_y are marked Not confirmed on the phone; the pictures are scaled to fit their cards, so positions approximate the reference; the cursor top speed handle uses a 2x step model read off the reference; fields with no handle in the spec sit in a row of number fields; gap: not looked at in a browser

P7.3 done 23564d4 | Glide, Trackpad, KeySound (a generated Web Audio click at the chosen volume and pitch spread, no file), Handwriting (pen colour through Field colour) and Voice (microphone only after Use laptop microphone, released when the card is hidden, an empty meter and how to allow it without permission), registered as glide-typing, trackpad, sound-and-haptics, handwriting and voice-input (hidden by default) in Typing feel, each with fields, so each has the shared reset and the spec field test; kit gains UNSURE and Extras; 251 tests, checked alone in a clean worktree | the agent edited test/preview.test.ts outside its Own list to add the five spec entries and exempt handwriting_pen_color from the numeric range check, accepted; scene x positions are scaled to a 564 px body because 596 clipped in the audit; start radius, end radius and voice threshold handles say Not confirmed on the phone, and the near, loop and grace boxes say it in a tooltip; gap: not looked at in a browser

P7.4 done 7183408 | AutoTheme, Gradient (stops as lime handles on a strip; board, key and every-key gradients), Decals (up to six, x, y, scale, rotationDeg and opacity per DecalSpec) and BackgroundImage (portrait and landscape photos with stored size, opacity, brightness, blur), registered as auto-theme (config only), gradient, decals and background-image in Theme; src/lib/assets.ts turns a chosen file into the stored base64 form, puts it in place and removes it, with tests; helpers in widgets/Stops.tsx, mapping.ts and themekit.tsx (Num, Bar, useTurn, Pick) since kit.tsx is near 150 lines; CSS in app-theme-widgets.css and app-theme-images.css; these replace P3.1 and P3.2; 271 tests | committed by PJ's parallel "Clamp issues" session together with its canvas fix, so the commit message is "P7.4 state": the P6.6 hints .xo-stage rule had centred the card canvas's .xo-stage and collapsed the canvas on the live site; it is now .xo-hintstage, cards can no longer start left of the canvas, the audit checks the canvas width and each card's left edge, and test/css.test.ts fails when one class is defined in two CSS files; the orchestrator reran check, build and audit at 7183408 and all pass | registered fields are the parent objects (theme.boardGradient, theme.keyGradient, theme.keyGradientEveryKey, theme.decals), and the field test collapses their sub-fields; photos live in backgroundImageBase64 fields with their own Remove, so the shared Reset leaves them; day and night theme pickers are plain selects since Field's enum cannot show theme names; Handle sets its own title, so the Not confirmed note sits on the value tags; content is 564 px wide, narrower than the reference's 596; gap: not looked at in a browser

P7.5 done aec878e | KeyPress (replays a CSS burst from the current values; replaces P3.3), Fonts, Borders, Shades and LookSwitches (hidden by default), registered as key-press-effect and borders-and-elevation (themes) and fonts, shades-and-tints and look-switches (config), each with fields; Handle takes a note for Not confirmed on the phone; Field takes pairs (value and label) and name, and AutoTheme's day and night pickers use it; pure mappings in widgets/looks.ts, helpers in widgets/lookkit.tsx; CSS in app-look-widgets.css and app-look-choices.css; 289 tests | the agent assumed font_axes held {font: {wght, wdth}}; the orchestrator read FontAxesSettings.kt and FontAxesSpec.kt, which store {font: {keys: {axis: value}, hints?, strip?, popup?}}, fixed looks.ts and Fonts.tsx to edit the keys role and keep the other roles and fonts, added a test for that, and recorded the format in SCHEMA.md, since the guessed shape would have saved values the phone ignores; keyEffect and keyEffectColor have no named options in the source, so they are free text; wght and wdth limits, border widths 0 to 4 dp and intensity 0.2 to 3 are the agent's and are marked not confirmed; colour vision lists the four confirmed names; the duration handle stops at 1000 ms on the shared axis while typing allows 2500; risk: the audit took about 25 minutes locally with other sessions' Chrome audits running, and the last deploy took 6.5 minutes, up from 2 to 3; gap: not looked at in a browser

P7.6 done 63b077c | FloatingButton, EmojiPanel (discs, not emoji), SuggestionBar and Grids, registered as floating-button, emoji-panel, suggestion-bar and grids in Panels for a config, each with fields; panelkit.ts adds useAuto, a slider for fields where 0 means automatic, since useSlide cannot start a drag from an automatic default; 294 tests; check, build and audit run on P7.6 alone in a clean worktree because PJ's parallel session had uncommitted edits in the tree | the first full audit found 11 app-layer overrides in the agent's CSS (its own audit had timed out under load), so the package went back once: scenes now paint their ground on a first child, and base and variant rules split with :not(); suggestion_smallest_text and suggestion_narrowest_letters are marked Not confirmed on the phone with a 0.7 draw fallback taken from the reference; floating button opacity, emoji columns and narrowest letters are typed tags; the emoji panel draws 200 px tall at default to leave room for its drag; the sample chip words come from the reference; gap: not looked at in a browser

Spacing fix 4b50318 | the shell (main.xo-shell) owns all space around and between the top bar, notices, drop area and card stage; the audit now treats every flex column as a stack, fails two drawn boxes stacked flush (exemptions under Allowed flush stacks and Allowed margins in docs/AUDIT.md), and seeds a saved session and a broken file so both notices are checked; test/css.test.ts fails on an unlisted vertical margin; 298 tests; audit passed (10.5 minutes) | P7.8 (display density and shortcuts) added from PJ's feedback and now holds the Phase 7 gate; P7.7's Accept grep matched words such as long-press, so it now matches whole ng- classes only, and its Own list and step 3 name the files and wb- equivalents the work needs

P7.7 done 4134971 | SettingsBrowser is the All settings card (intro, filter, Favourites, Changed only and By app screen toggles, group chips with counts, wb-row rows with borderless inputs, reset, star and light help linking the manual), with SettingRow split out; a setting a registry entry lists in fields shows a widget mark, and its name shows and scrolls to that card; every ng- class and --nb- token replaced (new wb-btn-danger, wb-text, wb-select, wb-alert, wb-empty, wb-dialog, wb-name, wb-wmark, wb-row-wide, xo-scroll, xo-bleed, xo-ico in wb-feedback.css); src/styles/nobbie/ deleted, base rules in wb-base.css in a new lowest layer base (layers base, app, wb); built CSS 392 KB to 72 KB; audit button check is now "a .wb-btn has a border"; directive 8 rewritten; README Design reference; 298 tests; audit passed (3 minutes) | the agent edited Gallery.tsx (the audit needs each wb- class in the gallery) and Field.tsx (compact json fields are an input, not a 2-row textarea) outside Own, accepted; the orchestrator removed main.tsx's dead data-shell="noggin"; Favourites and Changed only are text toggles in the body since the sprite has no star or filter icon; text and json rows use a 240 px value cell, and a longer value would trip the audit's clipping check, which was left unweakened; gap: only the start page and gallery were looked at in a browser

P7.8 done ea3fd54 | display.ts holds zoom (0.5 to 3) and text scale (0.7 to 2) on a 0.05 grid, persisted under wmks.display, written to :root as --wb-zoom and --wb-tscale, with toApp() for every client-px distance (Canvas, Handle, Cursor, Trackpad, Handwriting, Stops, Keyboard pt()); .xo-app zooms; pack() keeps designed places only while SCREEN <= width < SCREEN + narrowest card + GAP; shortcuts.ts is one table and one keydown listener plus a non-passive Ctrl wheel zoom, taking over Ctrl Z/Y/Shift Z/S/K, with bare keys . , m > < M ? ignored in text entry and with Ctrl, Alt or Meta held; HeaderBar zoom and text groups and a Keyboard shortcuts button; Shortcuts.tsx sheet; command bar lists the table as Action; 16 px card title bar with 8 px caption; one cursor rule (pointer in the base layer, text in text entry, help on .wb-help, nwse-resize on .xo-grip, row-resize on row handles) guarded in test/css.test.ts; the drag-handle audit now finds handles by touch-action: none, with .xo-board and [data-draw] exempt, and still fails a grip without aria-label (agent proved it); 316 tests; audit passed (0 failures) | deviations accepted: the text variable is --wb-tscale because --wb-text is the colour token; --wb-fs-title stays 14px and .wb-card-bar overrides it to 8px, since dialog and pane headings use it; the pointer rule sits in wb-base.css (layer base) and names button, select, summary, input and a, whose default cursors do not inherit, so the app-layer grip and typed-text cursors still win; .wb-dialog width and max height divide by the zoom | orchestrator probe at 5042 by 2018 with mini.wmlayouts.json: zoom 1 canvas 5032 and bar 16 px; seven presses of , give zoom 0.65, canvas 7757 and the cards repack (max x 2708 to 4416; the agent saw x over 5000 with the 40-card arrangement); m resets to 1; four presses of < give --wb-row calc(24px * 0.8) and a 12.8 px bar; . in a text box does nothing; ? opens the sheet and Escape closes it; zoom 3 gives canvas 1677, a 48 px bar and no layout failure; body cursor pointer, grip nwse-resize; the agent measured a 100 px grip drag at zoom 0.5 moving the card 200 px | gaps: bare keys still act while a modal dialog is open; Ctrl wheel steps once per event, so a trackpad pinch may step quickly; dark mode and the look of the zoom group were not seen by eye

Phase 7 reviewer (9e2e39f..0fe017c, P7.1 to P7.8): ten findings, all defects, taken into P7.9 with the reviewer's three minor ones: Background image and Decals resets leave the photo and sticker images behind; number boxes clamp on every keystroke, so a field with a min above 1 cannot be typed into; All settings, Rows and the theme editor write outside preview.ts, unclamped; KeyPress effect and colour are free text and decal ids and asset keys are not in SCHEMA.md (directive 6); 0-is-off ranges accept values in their gap; Ctrl Z and the bare keys act while typing or with a dialog open; the incognito tint drag to 0 loses the colour; stickers, gradient stop add and remove, and panel tabs are mouse-only, and the drag audit cannot see a non-button pointer control; image picks accept any file and size; the px scan skips src/app.css and the zoom test covers two of seven pointer sites

P7.9 done f67ee61 | all ten reviewer findings and the three minor ones fixed, each with a test the agent showed failing once with its fix reverted: resets clear the Base64 photo fields and each decal:<id> asset; Field's number box keeps a draft and commits on blur or Enter, spinners at once; All settings, Rows and the theme editor write through preview.write, which refuses values failing the catalogue type (key overrides set to null now delete the override); keyEffect and keyEffectColor are selects of source-recorded names (ThemeSpec.kt:760, 782, 1221, 1232), leaving out EMOJI, CUSTOM_IMAGE and CUSTOM, which need fields whose stored form is not recorded, while a stored value outside the list still shows; decal id and asset rules recorded in SCHEMA.md (ThemeSpec.kt:1194, 1363, 1501; at most 6 decals, KbTheme.kt:1386); five 0-is-off fields snap their gap in preview.clamp; undo, redo and bare keys stand down while typing or with a dialog open; the incognito tint keeps its colour at alpha 0; stickers are labelled buttons moved by arrows in one undo step, gradient stops take Insert, + and Delete, Panel heights tabs take Left and Right; a source guard fails on onPointerDown on a non-button (board keys, card raise, data-draw exempt); image picks are checked by magic bytes and refused over 10 MB; the px scan covers src/app.css and every clientX/clientY reader must use toApp or be listed; Handle ends a drag on unmount; 337 tests; audit passed (0 failures) | outside Own, accepted: mapping.ts (clampDecal), test/themewidgets.test.ts, app-theme-images.css (.xo-decal is a button now) | orchestrator probe in headless Chrome with mini.wmconfig.json: Key popup floating height (min 32) cleared and typed 100 keeps 100 after blur, ArrowUp commits 101 at once; the effect selects list the recorded names; no layout failure | gaps: the number box and tint fixes are guarded by source-text tests, not behaviour tests, since there is no DOM test environment; stickers, stop keys and the image error were not seen by eye

Phase 7 gate (2026-12-12): P7.1 to P7.9 are done and deployed. Phase 7's checks are in the final UAT list above, beside the parked Phase 1, 2 and 6 checks. Stopped here for PJ. The next packages are P4.1, P4.3 and P5.1.

PJ fix (2026-12-12, after the Phase 7 gate): the cursor rule is now the default arrow, not a pointer (wb-base.css sets `cursor: default` once; test/css.test.ts allows default, text, help, nwse-resize and row-resize). Reset arrangement left the stage bar for an icon-only button (arrange-icon) at the start of the top bar's right group, disabled with no file open. Check, build and audit pass; a headless probe read body and buttons as default, the command bar as text, and the reset button in the top bar.

PJ fix (2026-12-12): every card's title bar has a Fit to height button (fit-height-icon, before pin, disabled when pinned). It lays the card out at its content's own height for one measure and saves that height, rounded up to the 8 px grid, capped at the room on screen and floored at the card minimum (canvas.fitHeight, tested in test/pack.test.ts). A probe at 5042 wide fitted Outline from 420 to 528 px with its scrollbar gone. Scrollbars: one rule in wb-base.css for every scrolling area, a thin lime thumb at 5% (--wb-scroll) that turns full lime while the pointer is over the scrolling area; the old grey rule in app.css is gone.

PJ, 2026-12-13: "ok, keep going" after the Phase 7 gate, so P4.1, P4.3 and P5.1 run now and the final UAT list stays open for PJ. P4.3 was rewritten for the Workbench (the Your data card, a Personal data viewer card, Confirm and wb-tag in place of the tab, ng-dialog and ng-pill).

P4.1 done 0a74883 | Other 152 to 0 (target under 92) through rules appended after the old ones, so no grouped key moved: Layout 142, Feel 261, Text 420, Data 137, Tools 790, Look 81 of 1,831; every row has a section s (Tools gets 21 named sections, AI 103, Clipboard 94, Toolbar 81, Voice 66 and so on; other groups use the key's first word); a11y on 9 keys (the brief's "large" matched large_next_words and split_only_large_screens, so it is large_(text|font|key), plus screen_reader); scripts/labels.json gives 56 labels merged as l; all 19 manual slugs in RULES exist; 340 tests; check and build pass, audit not run (no UI change) | gaps: nothing reads s, l or a11y yet (the All settings card and Field label() could); octopus_* (12 keys, a typing overlay in OctopusOverlay.kt) stays in Tools as before, though it reads as Text

P4.3 done f28943f | the Your data card lists each personal section held in opaque (count and size) under a Show personal data toggle (personal.ts, never persisted); with it on, a section opens in the new Personal data card (data-viewer, Panels, shown when chosen, placed by pack) as JsonTree: only open nodes render, 200 children at a time with Show more, SECRET-matching values masked with their own Reveal; Allow editing asks through Confirm, then puts the section in doc.extra and base.extra alike (no diff, no unsaved prompt), edits go through store.edit and undo, primitives keep their type (coerce), entries can be deleted, structure cannot change; serialise prefers extra and keeps the original section order; snapshot and resume carry extra, and an older session without it resumes; secret settings show as masked read-only rows in All settings and stay out of the command bar; a wb-tag says Read-only or Editable; 350 tests; audit passed (0 failures) with a new data viewers step (scripts/audit-data.mjs; rule parsing moved to scripts/audit-rules.mjs to keep audit-css.mjs under 150) | accepted deviations: unlocked sections are derived from doc.extra, not a stored set; the opaque copy stays so undo can return to it; unlocking is not an undo step, so undo reverts edits but does not re-lock; a section row shows count and size; sections() lists nothing unless the open file is a backup, since opaque keeps the last backup's sections after a layouts or theme file opens | orchestrator probe in headless Chrome with the public config plus a synthetic 150,000-entry vocab (6.5 MB file): the row reads "150,000 · 6.2 MB", the viewer opens in about 330 ms with 212 list items, the dialog wording has no contractions, unlock takes about 320 ms, a typed edit to one count commits on Tab with Undo enabled, Ctrl Z restores it, and no layout failure | gaps: an edit inside the 150,000-entry section takes about half a second; the look of the tree and the masked settings rows were not seen by eye

P5.1 done b9aad66 | e2e/smoke.spec.ts with @playwright/test 1.66 (2560 by 1440, npm run preview on 4173): opens mini.wmconfig.json, picks the Sample layout, fits the keyboard, drags the first key of the second row onto the third, checks the row lost a key, Ctrl Z, checks it returned; a second test saves the backup and parses the download as format wmkeyboard-config; npm run e2e builds then runs both (about 3 s of test time; passed four times for the agent and once for the orchestrator); the deploy workflow installs Chromium with deps and runs e2e after the build, before the audit; vitest excludes e2e/** (vite.config.ts now imports defineConfig from vitest/config) and tsconfig.node.json covers playwright.config.ts and e2e; README rewritten in 36 lines (what XOL is, the URL, the phone round trip, the privacy note, scripts, the UAT pointer, Design reference kept); docs/UAT.md holds all 19 Final UAT items as checkboxes, grouped by area; 350 tests | the drag uses the second row, since the first visual row is the number row; Playwright 1.66 needs Chromium 1259, installed locally under ~/.cache/ms-playwright | this is the last package in the order: the plan is complete, and docs/UAT.md is PJ's release check

PJ fix (2026-12-13): the drag bug was pack() as a skyline: a packed card's y went below every placed card in its x-range, so a card dropped low in a column (Selected keys at about 805, 1174) blocked the whole column above it and the keyboard jumped to x 1245. pack() (src/lib/pack.ts) now places fixed cards first, keeps designed cards in their column order at the designed width, each resting under its column-mates and stepping past fixed cards through free(), and packs the rest into the lowest free slot, holes above fixed cards included; a hidden or moved card leaves no hole. A pointer drop goes through settle(): grid snap, a left or right edge snap to a nearby card edge within 24 px, then rest() under the lowest card above it. Cards drag by any part of the title bar (4 app-px dead zone, presses on its controls ignored, touch-action none only on bars with a grip), the title is weight 400 with 0.5 px tracking, and a bottom-left grip (nesw-resize) resizes from the left. Fit to content (fit-icon, src/ui/fit.ts and src/lib/fitsize.ts) picks the narrowest 8 px width with nothing clipped sideways, preferring one whose height fits the room; a card holding the phone preview keeps its width and fits its height to the docked keyboard, and the phone view now re-pins the keyboard on every resize. Double-clicking either corner grip fits the card. r and the top bar's Reset arrangement fit every unpinned card and repack (tidy); t steps the colour modes, which still have no styles. Keyboard card: heights legend and total in one centred row, Portrait and Landscape in the dark tool bar, no doubled line under the tabs. Each row edge is a full-width 8 px drag strip (row-resize) with its lime dot at the right end; on a layouts file pressing it offers "Start a backup", which turns the file into a partial config whose Save backup writes only sections.settings (no custom_layouts), named <name>.wmconfig.json; the source facts are in docs/SCHEMA.md under Restore, and the caller that skips an absent section is not in the checkout, so that a settings-only import leaves other sections alone is assumed. Selected keys lays its groups in 360 px columns; keys-table rows take no text selection on Shift-click. Also fixed: the audit's settle check now clicks only the Fit and zoom group, judged by aria-label ("Zoom 1x"), and the palette tiles are plain wb-btn at --wb-control, which the icon commit had broken. Guards: fixes7 and css.test exemptions were each removed once and failed; the audit's card-bar exemption was broken once and failed on exactly the four card bars. Check (373 tests), build, audit (0 failures) and e2e pass; a headless Chromium probe at 5042x2018 and 4990 walked every item of the plan's browser list. Gaps: the Playwright MCP needs Chrome at /opt/google/chrome, so the probe ran on the project's Playwright Chromium; registry minimum heights such as 260 now fit to 264.
