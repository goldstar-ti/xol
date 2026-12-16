# Release checklist

Run this on the hosted page before a release. Hard refresh https://goldstar-ti.github.io/xol/ (Ctrl+Shift+R), open the real backup, and keep `docs/design/workbench/Workbench.html` open beside it. Tick each box when it passes, and note what failed beside it.

## Files and sessions

- [ ] Sessions: make an edit, close the tab, reopen and recover it from the resume notice; keep two named versions and switch between them; undo one change from the change list with Revert.
- [ ] Top bar: open, undo, redo, the save buttons, the file name and its rename, the command bar (Ctrl K, type a key label or a setting name, Enter), the Hidden widgets shelf, orientation and colour mode. No clipping at the right edge.
- [ ] Round trip: save a backup, a layout and a theme after edits in several cards, import each on the S26 Ultra, and confirm the changes came through and nothing else changed.

## Workbench

- [ ] Rail: Outline (pick a layout and a theme, changes and versions), Widgets (hide a card with its eye, bring it back from the list or the shelf) and Your data.
- [ ] Cards: move one by its grip, pin one, hide one, then Reset arrangement. At 1080p the cards pack into columns and scroll, not shrink. Grips and the keys table work from the keyboard alone (Tab, arrows, Space).
- [ ] Each card's reset icon clears its fields in one step after asking.
- [ ] Display (P7.8): `.` and `,` zoom the whole Workbench and the cards repack into the freed width, `m` returns to 100%; `>` `<` `M` scale the text inside cards; Ctrl with the mouse wheel zooms; the top bar zoom and text groups show the percentages and reset on click; `?` opens the shortcut sheet and Escape closes it; none of the single keys acts while typing in a box. Card title bars are 16 px with 8 px titles. The cursor is the default arrow everywhere except text boxes, help, the card resize corner and row height handles. Reset arrangement is an icon in the top bar, left of the zoom group. Drag a card at 50% zoom: it follows the pointer.
- [ ] Look since NOBBIE was removed: dialogs (rename, name builder, confirmations), the resume and error notices, empty states, selects and text boxes all match the Workbench reference.
- [ ] Phase 7 review fixes (P7.9): clear a number box with a minimum (Key popup height) and type a new value; Background image and Decals resets remove the photo and stickers; Key press effect and colour are lists, not free text; Tab to a sticker and move it with the arrows; on a focused gradient stop, Insert adds one and Delete removes one; Panel heights tabs move with Left and Right; picking a PDF or a file over 10 MB as a photo shows an error; Ctrl Z inside a text box undoes the text, not the document.

## Keyboard and keys

- [ ] Keyboard card: drawn to scale, layer tabs and the add tab (the name box does not collapse), the selection bar (select all, none and invert act on the row; with add on, the rest of the selection stays), the palette, and row height handles (one drag is one undo step). No flicker in Fit keyboard or Fit phone.
- [ ] Keys table: click, shift click and ctrl click select the same keys as the keyboard; filter; All, Selected, Changed; double-click a label to edit; drag a grip to reorder. Other layers and Landscape beside it.
- [ ] Selected keys: Hints (drag the hint box and the arrow), Long press (reorder, drag a cell out, add with the plus cell, Multitap) and Flick.
- [ ] Look over the 17 key field editors P2.8 added to the inspector (Hints, Icons, Long press, Advanced) and edit one of each kind.

## Layout and settings

- [ ] Change the toolbar order in Rows and toolbar, save, import on the phone, and confirm the toolbar strip above the keys shows the new order. (Parked at the Phase 2 gate: PJ could not tell where to check.)
- [ ] Layout and key cards: Corners, Spacing, Number row, Key states, Placement, Key popup, Toolbar, Distances, Cursor control and Panel heights. Each fits its card, its handles drag, and a change shows on the keyboard.
- [ ] Typing feel: Timing (hold the test key and watch each lane light), Glide typing, Trackpad, Sound and haptics (hear the click), Handwriting, and Voice input (hidden by default; the microphone starts only after Use laptop microphone).
- [ ] Panels: Floating button, Emoji panel, Suggestion bar and Grids.
- [ ] All settings: filter, group chips and counts, Favourites (survive a reload), Changed only, By app screen; reset a row; help opens the manual page; a widget-owned setting's name shows and scrolls to its card. Long text values fit the wider cell.

## Theme

- [ ] Theme: Auto theme (day and night pickers show theme names), Gradient, Decals, Background image (add a photo, then Remove), Key press effect, Fonts, Borders and elevation, Shades and tints, and Look switches (hidden by default).

## Phase 8 Group A gate

Use your own backup on the hosted page. Each wizard opens from the Wizards icon in the top bar (or `w`) or from Set up this key on Selected keys.

- [ ] Set up a key: pick a key on your own layout, run Add a long press or flicks and Make a key do an action to the end, and check the review lists exactly what you changed. Save, import on the phone, and confirm the key behaves as the review said.
- [ ] Set up several keys: select three or more keys, run Give several keys the same thing, then Give each key its own version of one thing with a pattern; fill the grid with Tab and Enter. Keys that already had a long-press list keep it.
- [ ] Try the key: pick three keys (one with a long press, one with flicks, Shift) and press each in Try this key with the mouse and the keyboard. Compare what it types, the popup and the flick arms with the same key on your phone, and note any rule marked Not confirmed on the phone that you can confirm or correct.
- [ ] Cancel: start either wizard, change several things, press Cancel, and confirm the file, the change list and the selection are as they were.
- [ ] Undo: finish a wizard, then press Ctrl Z once per step it took; each press undoes one step, in order, until the file is back where it started.
- [ ] Closing tour: after Finish, Show me where these live? spotlights each card the wizard used; Esc or Done ends it and nothing changes.
- [ ] Help review (only if the 45 key entries were generated): open the Help review card from Hidden widgets, read each entry against the manual excerpt beside it, and approve, edit or reject it.

## Phase 8 Group B gate (hover help)

The content runs (P8.18 part 2) still need you: see `docs/STATE.md`. These checks need none of them.

- [ ] Hover a slider: the one-line label shows after about half a second and rich help after two. Change both delays in Help settings (0 to 5 s) and confirm they apply; `h` turns hover help off and on.
- [ ] F1 over a control, Alt + click and middle click each open help at once; Esc closes the newest unpinned help.
- [ ] Pin a help window, drag it, resize it, dock it to each edge; a docked panel takes room from the canvas and never covers a card. Try Follow and Stay.
- [ ] Reading controls: change size, line length, weight and the font, try each of the three bar layouts, save a reading preset.
- [ ] Number boxes show the thin scale (floor, default, ceiling, your dot). Show me on a slider spotlights the preview; lowest, default and highest change only the preview; closing restores your value unless you choose Keep.
- [ ] Right click a control: XOL's menu with help beside it; right click in a text box gives the browser's menu.
- [ ] Advice lines: hide one card's line, then all of them, then bring them back from Help settings.
- [ ] Alt + click a card's title: card help with the card tag.

## Phase 8 Group C gate (the manual)

- [ ] Press `g` with your file open: the Manual card shows. With no file open, `g` opens a help panel on its Manual tab.
- [ ] Search for three things you know are in the manual (for example "glide", "clipboard", "number row"); Enter opens the first result at its heading, arrow keys move through results.
- [ ] Follow an internal link, then Back and Forward.
- [ ] A page with screenshots: each sits beside its text when the card is wide, and under it when narrow. Switch to a dark colour mode: the dark screenshots show.
- [ ] Pin a help window, choose its Manual tab, reload: it is still on the Manual tab at the same page.
- [ ] Concepts and Glossary say they are not written yet (they come from the survey run).

## Phase 8 Group D (the other five wizards)

Open each from the Wizards icon (or `w`) with your own backup. For each, note the goals and steps you would change; the orchestrator chose them.

- [ ] Size and position: Keep it clear of the gesture bar, choose Large, finish; check on the phone. Drag a dot on the Placement stage: it follows the pointer exactly, on the PC and on the Boox.
- [ ] Typing feel: Fewer accidental long presses with Patient; Sound and vibration with Quiet. Check both on the phone.
- [ ] Toolbars: Choose and order the toolbar's tools, drag one tool to a new place, finish; the toolbar on the phone shows the new order (your backup is the first real test of this).
- [ ] Build a theme (open a theme or a backup with one): Start from a colour, choose High contrast, read the Contrast list, change a key colour and watch its row update.
- [ ] Tools: Set up clipboard history and Choose an AI provider and model; no key or token appears anywhere in the wizard.
- [ ] In each: Hold to compare, Cancel puts everything back, and undo after Finish steps back one wizard step at a time.

## Phase 8 Group E (Ask)

- [ ] In the Console, make a key only for XOL in its own workspace with a spend limit. Press `a`, paste the key, Save key.
- [ ] Ask three questions about your own file (for example "Why does my long press feel slow?"). Each answer shows its cost; the week's total and the cap are under Settings and spend.
- [ ] Open What was sent on one answer: it shows your question, the tools' results and no key or token.
- [ ] Follow a manual link in an answer: the panel switches to the Manual tab at that page.
- [ ] Ask for a change ("make long press a bit slower"): the list previews on the cards without changing the file; Apply makes one undo step; Ctrl Z puts it back.
- [ ] Turn Show personal data off on the Your data card and ask about learned words: the answer says it cannot see them.
- [ ] Forget key: the key form comes back and the threads stay.

## Phase 8 gate

- [ ] Review and release the help areas in order, starting with keys (docs/HELP-RUN.md has the steps). Every hover, F1 and card title shows the written entries; flagged ones say why.
- [ ] Work through the Group B to E lists above on your own backup, on the PC and on the Boox.
- [ ] When ready, create the weekly task from docs/WEEKLY.md (key made only for it, spend limit, $10 per run).
