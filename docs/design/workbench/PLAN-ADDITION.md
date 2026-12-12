## Phase 6: Workbench shell

Added on 12 December 2026. PJ chose the Workbench design (direction F on the design canvas) to replace the tabbed screens and the NOBBIE look. The exact reference and its specification are in `docs/design/workbench/`. Phase 6 builds the one-screen shell: styles, canvas, top bar, rail, the to-scale keyboard, the keys table and the cards for the selected keys. Phase 7 adds the preview widgets.

Gate: PJ opens the deployed app beside `docs/design/workbench/Workbench.html` and checks the shell against it region by region.

### P6.0 Preview field facts

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: every field a Workbench widget reads or writes has a confirmed type, default, range and unit, and the open questions in the spec are answered.

This package is for the schema agent. It is the only package that reads the keyboard source.

Read: `docs/design/workbench/SPEC.md` lines 65 to the end (the "Not confirmed" list and the widget registry), and the headings of `docs/SCHEMA.md` (`grep -n '^#' docs/SCHEMA.md`).

Own: `docs/SCHEMA.md`, `src/schema/preview.ranges.json` (new), `test/ranges.test.ts` (new).

Steps:

1. For each settings key in the registry, find its preference key and its default in the sparse checkout at `../wmkeyboard-src` with `grep -n`. Record one line in `docs/SCHEMA.md` under a new "Preview fields" heading: key, type, default, minimum, maximum, unit, `file:line`. Where the source clamps a value (`coerceIn`, `coerceAtLeast`), that is the range.
2. Do the same for each `theme:` and `key:` field, with its real field name from `ThemeSpec.kt` or `LayoutSpec.kt`.
3. Answer each item in the spec's "Not confirmed" list in one line with a `file:line`, or write "not found in the checkout" if it is not there. Do not guess.
4. Write `src/schema/preview.ranges.json`: one entry per numeric field, `{"min": n, "max": n, "step": n, "unit": "dp" | "ms" | "x" | "%" | "", "def": n | null}`. Use `null` where the source gives no value. Where no range is found, leave `min` and `max` as `null` rather than inventing one.
5. Add a test that every numeric settings key named in the registry has an entry, and that `min <= def <= max` wherever all three are numbers.

Accept: `npm run check` passes, and `docs/SCHEMA.md` has a line for every registry field and every "Not confirmed" item.

### P6.1 Workbench styles and primitives

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the Workbench look exists as tokens, classes and a few small components, alongside NOBBIE, so later packages can build with it without touching the existing screens.

Read: `docs/design/workbench/tokens.css`, `docs/design/workbench/SPEC.md` lines 23 to 34 ("Look"), `docs/design/workbench/regions/selected-keys.html` lines 1 to 140, `docs/design/workbench/widgets/08-timing.html`, `src/styles/index.css`, `src/ui/Field.tsx`, `src/ui/Icon.tsx`, and the "Spacing contract" section of `docs/AUDIT.md`.

Own: `src/styles/wb-tokens.css` (new), `src/styles/wb-controls.css` (new), `src/styles/wb-widgets.css` (new), `src/styles/index.css`, `index.html`, `src/ui/wb.tsx` (new), `src/ui/Gallery.tsx` (new), `src/main.tsx`, `public/icons.svg`.

Steps:

1. Copy `docs/design/workbench/tokens.css` to `src/styles/wb-tokens.css` unchanged. In `src/styles/index.css` add a `wb` layer after `app` and import the three new files into it. Load Figtree (300 to 800) and Geist Mono (400, 600, 700) with one `<link>` in `index.html`.
2. `wb-controls.css`: one class per control in the reference, each value a `--wb-*` token: `.wb-btn` and its pressed state, `.wb-icon` and `.wb-icon-bare`, `.wb-seg`, `.wb-input`, `.wb-step` (the bordered input between spinners), `.wb-toggle`, `.wb-swatch` and `.wb-swatch-unset`, `.wb-help`, `.wb-row` with `.wb-row-set`, `.wb-head`, `.wb-tag`.
3. `wb-widgets.css`: `.wb-card`, `.wb-card-bar`, `.wb-stage`, `.wb-handle`, `.wb-bar` (the aquamarine value bar), `.wb-track`, `.wb-lane`, `.wb-note`, `.wb-key`. A `.wb-key` takes its colours from custom properties set inline from the open theme.
4. `src/ui/wb.tsx`: `Row`, `Head`, `Seg`, `IconBtn`, `Tag` and `Handle`, each a few lines. `Handle` is a `<button>` with an `aria-label`; it captures the pointer and calls `onDrag(dx, dy)` and `onEnd()`. Arrow keys call `onDrag` by one step so every handle works from the keyboard.
5. Add grip, pin, eye, eye-off and reset symbols to `public/icons.svg` if they are missing.
6. `Gallery.tsx` renders one of every primitive. `main.tsx` shows it in place of the app when the address ends in `?gallery`.

The reference uses inline styles because it is a drawing. Do not copy them: a fixed value becomes a class.

Accept: `npm run check`, `npm run build` and `npm run audit` pass, the existing screens look unchanged, and `?gallery` shows every primitive.

### P6.2 Canvas: hide, pin and the default arrangement

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: every card on the canvas can be hidden, shown, pinned and moved, starts where the design puts it, and still works on a small screen.

Read: `src/lib/canvas.ts`, `src/ui/Canvas.tsx`, `docs/design/workbench/arrangement.json`, `docs/design/workbench/SPEC.md` lines 35 to 58 ("Layout" and the first behaviours), `src/ui/wb.tsx`.

Own: `src/lib/canvas.ts`, `src/lib/arrangement.json` (new, a copy of the design file), `src/ui/Canvas.tsx`, `src/app.css`, `test/canvas.test.ts`.

Steps:

1. Saved state per card becomes `{ box, hidden, pinned }`. Read an older saved arrangement (boxes only) without losing it.
2. A card's default box comes from `arrangement.json` by card id. A card with no entry goes after the last column.
3. Add `pack(width, cards)`, a pure function: when the canvas is narrower than 5000 px it keeps every card at its designed width, fills as many 16 px-gapped columns as fit in the order of `arrangement.json` read column by column, and returns the boxes. Pinned cards keep their box. The canvas then scrolls vertically. Never scale the canvas.
4. The card title bar uses `wb-card-bar`: grip (the move handle), title, caption, the card's own actions, pin, eye. The resize grip stays.
5. Export a small store, `useCanvas`, with the hidden ids and `show(id)`, `hide(id)`, `pin(id)`, so the top bar and the rail can list and restore hidden cards.
6. "Reset arrangement" restores the defaults and shows every card that is shown by default in the spec.

Accept: tests cover `pack` at 1920, 3840 and 5000 px, hide and show, pin, and reading an old saved arrangement. `npm run check`, `npm run build` and `npm run audit` pass.

### P6.3 One screen: top bar, rail and registry

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the tabs are gone. One canvas holds every card, with the new top bar and the rail.

Read: `src/App.tsx`, `src/ui/HeaderBar.tsx`, `src/ui/LayoutEditor.tsx`, `src/ui/ThemeEditor.tsx`, `src/ui/SettingsBrowser.tsx`, `src/ui/LayoutList.tsx`, `src/ui/Changes.tsx`, `src/lib/canvas.ts`, `docs/design/workbench/regions/topbar.html`, `docs/design/workbench/regions/rail.html` lines 1 to 150, `scripts/audit-css.mjs` lines 1 to 60.

Own: `src/App.tsx`, `src/ui/HeaderBar.tsx`, `src/ui/CommandBar.tsx` (new), `src/ui/Rail.tsx` (new), `src/ui/registry.tsx` (new), `src/ui/LayoutEditor.tsx`, `src/ui/ThemeEditor.tsx`, `src/ui/SettingsBrowser.tsx`, `src/app.css`, `scripts/audit-css.mjs`, `test/registry.test.ts` (new).

Steps:

1. `registry.tsx` lists every card: id, title, group (Layout, Keys, Theme, Typing feel, Panels), whether it is shown by default, and its component. Move the cards the three editors mount today into it unchanged. Later packages replace them one at a time, so nothing is lost in between.
2. `App.tsx` renders the top bar and one `Canvas` built from the registry. Remove the tab rail. Keep open, save, session, unsaved-work guards, keyboard shortcuts and the resume notice exactly as they behave now.
3. Top bar as in `regions/topbar.html`: brand, open, undo, redo, the save targets, the file name, the command bar, the Hidden widgets shelf, device and orientation, colour mode, help. Icons with tooltips, not text, except the save targets.
4. `CommandBar.tsx`: typing filters card titles, setting names and key labels. Enter shows the first match, scrolls it into view and focuses it. Ctrl K focuses the bar.
5. `Rail.tsx`: the Outline card (layouts, themes, changes, versions, reusing `LayoutList` and `Changes`), the Widgets card (every registry entry by group with an eye switch bound to `useCanvas`), and the Your data card (section names and sizes only; P4.3 adds the rest).
6. The audit visits the one screen with every card shown, in place of each tab.

Accept: a test asserts every card id that existed before this package is in the registry. `npm run check`, `npm run build` and `npm run audit` pass, and every earlier feature is reachable from the one screen.

### P6.4 Keyboard card with row heights

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the keyboard is drawn to scale in one card, with layer tabs, the selection bar, the key palette and a drag handle for every row height.

Read: `src/ui/Keyboard.tsx`, `src/ui/Phone.tsx`, `src/lib/geom.ts`, `src/ui/SelectBar.tsx`, `src/ui/Palette.tsx`, `src/ui/RowsEditor.tsx`, `src/lib/ops.ts` (`setRowHeight`), `docs/design/workbench/regions/keyboard.html`, `docs/design/workbench/SPEC.md` (the entry "21. Row heights": `grep -n '### 21' -A8`), and the "Preview fields" lines for the six height keys in `docs/SCHEMA.md`.

Own: `src/ui/KeyboardCard.tsx` (new), `src/ui/RowHandles.tsx` (new), `src/ui/Keyboard.tsx`, `src/ui/SelectBar.tsx`, `src/lib/geom.ts`, `src/lib/ops.ts`, `src/ui/registry.tsx`, `src/app.css`, `test/rowheights.test.ts` (new).

Steps:

1. `KeyboardCard` stacks, top to bottom: the layer tabs (name and key count, the open layer in aquamarine, a dashed tab to add a layer), the dark selection bar, the keyboard, the palette strip. It replaces the separate keyboard, select and palette cards in the registry.
2. Draw the keyboard at 1.6 px per dp by default. `geom.ts` takes the scale as an argument. Keep the existing fit modes in the card's menu.
3. `RowHandles`: one lime `Handle` at the right edge of each band's lower edge, for `toolbar_height`, `toolbar_second_row_height`, `number_row_height`, `key_height`, `bottom_row_height` and `arrow_row_height`. Dragging by `dy` px changes the value by `dy / scale` dp, clamped to the range in `preview.ranges.json`. A band whose value means "off" (see `docs/SCHEMA.md`) draws as a dashed slot that can be pulled open.
4. Beside each band show its value, its name, its key, and whether the value is the user's or the default. Under the keyboard show the total of all rows in dp. A small phone outline shows the share of the device height the keyboard covers.
5. Portrait and Landscape in the card bar switch the device in `geom.ts`.
6. Writes go through `ops.ts` functions with tests. One undo step per drag.

Accept: tests cover the px to dp mapping, the clamps, and each of the six writes. The card is mounted from the registry. `npm run check`, `npm run build` and `npm run audit` pass.

### P6.5 Keys table, other layers and landscape

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: every key of the open layer is a row in a table that shares its selection with the keyboard, and the other layers and the landscape view are one click away.

Read: `src/ui/Keyboard.tsx`, `src/lib/ops.ts`, `src/schema/key.fields.ts`, `src/lib/store.ts`, `docs/design/workbench/regions/keys-table.html` lines 1 to 110, `docs/design/workbench/regions/other-layers.html` lines 1 to 60.

Own: `src/ui/KeysTable.tsx` (new), `src/ui/OtherLayers.tsx` (new), `src/ui/Landscape.tsx` (new), `src/lib/ops.ts`, `src/ui/registry.tsx`, `src/app.css`, `test/keystable.test.ts` (new).

Steps:

1. `KeysTable`: one 25 px row per key with a grip, number, row, column, label, action, width, span, hint and colour, as in the reference. A column chooser adds long press, flick, shift label and label scale.
2. Selection is the keyboard's selection: click selects, shift-click selects a range in reading order, ctrl-click toggles. Selected rows have the `--wb-sel` fill and a 4 px lime bar on the left.
3. A filter box matches label, action or hint. Three segments show All, Selected or Changed keys.
4. Double-click a label, width or span cell to edit it in place through the existing `ops.ts` functions. Dragging a grip reorders a key within its row with the existing move function.
5. `OtherLayers`: a thumbnail per layer other than the open one, with its name and key count. Click to open it. A dashed tile adds a layer.
6. `Landscape`: the open layer at the landscape device width, read-only, with the selection rings.

Accept: tests cover range selection in reading order and the filter. The three cards are mounted from the registry. `npm run check`, `npm run build` and `npm run audit` pass.

### P6.6 Selected keys: hints, long press and flick

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the card for the selected keys edits them by picture where the design has one.

Read: `src/ui/Inspector.tsx`, `src/ui/Field.tsx`, `src/schema/key.fields.ts`, `src/ui/wb.tsx`, `docs/design/workbench/regions/selected-keys.html`, `docs/design/workbench/widgets/01-hints.html`, `docs/design/workbench/widgets/06-long-press.html`, `docs/design/workbench/SPEC.md` lines 83 to 89 and 118 to 124.

Own: `src/ui/SelectedKeys.tsx` (new, replacing `Inspector.tsx` in the registry), `src/ui/Inspector.tsx`, `src/ui/widgets/Hints.tsx` (new), `src/ui/widgets/LongPress.tsx` (new), `src/ui/widgets/FlickPad.tsx` (new), `src/ui/registry.tsx`, `src/app.css`, `test/selectedkeys.test.ts` (new).

Steps:

1. `SelectedKeys` keeps every field the inspector has today and the Mixed state for a multi-selection, in `wb-row` rows.
2. `Hints`: a key drawn in the theme's colours with its label and hint. Dragging the dashed hint box sets hint shift X and Y. Dragging the arrow sets label shift Y. Five numeric fields beside it hold label scale, hint scale and the three shifts.
3. `LongPress`: the key, an arrow, then the popup strip with one cell per character in order. Drag a cell to reorder, drag it out of the strip to remove it, and use the dashed plus cell to add one. A Long press and Multitap segment switches which list the strip edits. With several keys selected and different lists, show Mixed and let the first change apply to all after a confirmation.
4. `FlickPad`: a three by three grid with the key in the centre and one input per direction, bound to the existing flick editor's data.
5. All writes go through `ops.ts`. A new control type goes in `Field.tsx`.

Accept: tests cover reorder, remove and add on the long-press list, and the hint drag mapping. `npm run check`, `npm run build` and `npm run audit` pass.

### P6.7 Corners, spacing, number row and key states

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: four small cards replace runs of plain rows.

Read: `src/ui/wb.tsx`, `src/ui/Field.tsx`, `src/lib/store.ts`, `docs/design/workbench/widgets/02-corners.html`, `docs/design/workbench/widgets/04-spacing.html`, `docs/design/workbench/widgets/05-key-states.html`, `docs/design/workbench/widgets/07-number-row.html`, `docs/design/workbench/SPEC.md` lines 90 to 131, and the matching "Preview fields" lines in `docs/SCHEMA.md`.

Own: `src/ui/widgets/Corners.tsx`, `src/ui/widgets/Spacing.tsx`, `src/ui/widgets/NumberRow.tsx`, `src/ui/widgets/KeyStates.tsx` (all new), `src/lib/preview.ts` (new), `src/ui/registry.tsx`, `src/app.css`, `test/preview.test.ts` (new).

Steps:

1. `src/lib/preview.ts`: `read(doc, field)` returns the value and whether it is the user's or a default; `write(draft, field, value)` sets a settings, theme or key field at its real path, clamped to its range; `reset(draft, fields)` removes them. Settings values keep their `{type, value}` shape. Test each.
2. `Corners`: the board outline with four corner dots that toggle `board_corners`, three radius fields under it, and the key, modifier and action key shapes each with its radius field. Label which values are settings and which belong to the theme.
3. `Spacing`: a strip of the board with two rows of keys. Lime marks are the column and row gaps, hatched bands are the side padding. Each can be dragged, and its field sits under it.
4. `NumberRow`: three small keyboards (letters, symbols, keypad). Clicking the dashed strip on one cycles that layer's setting through default, on and off. Two chips do the same for hints and shift symbols.
5. `KeyStates`: the five state keys in the theme's colours. Click one to select it, then its face, letter or edge to open the colour field for background, text or border.

Accept: `preview.ts` is covered by tests and each card writes only the fields the spec lists for it. `npm run check`, `npm run build` and `npm run audit` pass. This is the last package of Phase 6: run the reviewer, then stop at the gate.


## Phase 7: Preview widgets

Each widget is a picture of the thing a setting changes, with lime handles to drag and the exact number beside it. Numbers match the design canvas and `docs/design/workbench/SPEC.md`.

Gate: PJ checks each widget against its file in `docs/design/workbench/widgets/` and confirms the saved file imports on the phone.

### P7.1 Preview kit and the Timing widget

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the shared parts every preview widget needs, proven on Timing.

Read: `src/lib/preview.ts`, `src/lib/store.ts`, `src/ui/wb.tsx`, `docs/design/workbench/widgets/08-timing.html`, `docs/design/workbench/widgets/33-more-timing-lanes.html`, `docs/design/workbench/SPEC.md` (entries 8 and 33, and "Behaviour" items 4 to 7).

Own: `src/lib/store.ts`, `src/lib/preview.ts`, `src/ui/widgets/kit.tsx` (new), `src/ui/widgets/Timing.tsx` (new), `src/ui/registry.tsx`, `src/app.css`, `test/store.drag.test.ts` (new), `test/timing.test.ts` (new).

Steps:

1. `store.ts`: `beginDrag()` and `endDrag()` so edits made between them are one undo step. Test that a drag of fifty edits undoes in one step and that an abandoned drag leaves history intact.
2. `preview.ts`: `scale(range, px)` returns two functions, value to px and px to value, with the value snapped to the field's step. A field with no known range uses the widget's own axis and shows Default until set.
3. `kit.tsx`: `Stage` (a positioned box), `Lane` (label, track, bar, one or two handles, value text), `Axis` (ticks and labels), `Readout` (value plus yours or default), and `useField(name)`, which wires a field to a handle with `beginDrag`, `write` and `endDrag`.
4. `Timing`: one lane per delay on a 0 to 1000 ms axis, as in the reference. Popup shown has two handles. Key repeat shows its start delay and then tick marks at the repeat interval. A lane with no value shows a dashed track and the text Default.
5. The extra lanes from widget 33 are part of this widget behind a "More lanes" switch. Remove widget 33 from the hidden shelf.
6. A test key: holding it runs a clock and lights each lane as its time passes, using the values on screen.

Accept: the two test files pass, the widget is mounted, and each lane writes only its own key. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.2 Layout and key widgets

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 9 Keyboard placement (with the frames from 34), 11 Key popup, 15 Toolbar, 18 Flick and swipe distances, 24 Cursor on the space bar, 29 Panel heights.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/09-keyboard-placement.html`, `docs/design/workbench/widgets/34-more-placement.html`, `docs/design/workbench/widgets/11-key-popup.html`, `docs/design/workbench/widgets/15-toolbar.html`, `docs/design/workbench/widgets/18-flick-and-swipe-distances.html`, `docs/design/workbench/widgets/24-cursor-on-the-space-bar.html`, `docs/design/workbench/widgets/29-panel-heights.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/registry.tsx`, `src/app.css`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. Widget 34's frames are extra frames in widget 9. Remove 34 from the hidden shelf.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.3 Typing feel widgets

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 10 Glide typing, 25 Trackpad, 26 Key sound and haptics, 30 Handwriting pen, 31 Voice input.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/10-glide-typing.html`, `docs/design/workbench/widgets/25-trackpad.html`, `docs/design/workbench/widgets/26-key-sound-and-haptics.html`, `docs/design/workbench/widgets/30-handwriting-pen.html`, `docs/design/workbench/widgets/31-voice-input.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/registry.tsx`, `src/app.css`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. Sound: play a short generated click with the Web Audio API at the chosen volume and pitch spread. Do not add an audio file or a dependency.
7. Voice input reads the laptop microphone only after the user presses "Use laptop microphone", and stops when the card is hidden. Without permission it shows the meter empty and says how to allow it.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.4 Theme widgets, part one

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 12 Auto theme, 13 Gradient, 14 Decals, 17 Background image.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/12-auto-theme.html`, `docs/design/workbench/widgets/13-gradient.html`, `docs/design/workbench/widgets/14-decals.html`, `docs/design/workbench/widgets/17-background-image.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/registry.tsx`, `src/app.css`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. Images are stored as the theme stores them today (base64 in `assets`). Reuse the existing image handling. A decal's `x`, `y`, `scale`, `rotationDeg` and `opacity` follow `DecalSpec`, with at most six decals.
7. These four replace the theme controls planned as P3.1 and P3.2. Note that in your report.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.5 Theme widgets, part two

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 16 Key press effect, 22 Fonts, 23 Borders and elevation, 32 Shades and tints, 35 Look switches.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/16-key-press-effect.html`, `docs/design/workbench/widgets/22-fonts.html`, `docs/design/workbench/widgets/23-borders-and-elevation.html`, `docs/design/workbench/widgets/32-shades-and-tints.html`, `docs/design/workbench/widgets/35-look-switches.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/registry.tsx`, `src/app.css`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. The key press effect replays a burst drawn with CSS or canvas from the current values. It replaces P3.3.
7. Look switches use the real option lists from `docs/SCHEMA.md`, not the placeholder names in the reference.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.6 Panel widgets

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 19 Floating button, 20 Emoji panel, 27 Suggestion bar, 28 Grids.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/19-floating-button.html`, `docs/design/workbench/widgets/20-emoji-panel.html`, `docs/design/workbench/widgets/27-suggestion-bar.html`, `docs/design/workbench/widgets/28-grids.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/registry.tsx`, `src/app.css`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. The emoji panel preview draws discs, not emoji, as the reference does.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.7 All settings, and removing NOBBIE

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the plain settings list sits in the Workbench look and links to the widgets, and the NOBBIE stylesheets are gone.

Read: `src/ui/SettingsBrowser.tsx`, `src/ui/Field.tsx`, `src/ui/registry.tsx`, `src/styles/index.css`, `docs/design/workbench/regions/all-settings.html` lines 1 to 120, `docs/design/workbench/SPEC.md` lines 23 to 34, `docs/AUDIT.md`, and the output of `grep -rn 'ng-' src --include=*.tsx -l`.

Own: every file under `src/ui/` that still uses an `ng-` class, `src/app.css`, `src/styles/index.css`, `src/styles/nobbie/` (removed), `scripts/audit-css.mjs`, `scripts/audit-spacing.mjs`, `docs/AUDIT.md`, `docs/PLAN.md` (directive 8 only), `README.md`.

Steps:

1. `SettingsBrowser` becomes the All settings card: group chips with counts, a filter, favourites and changed-only, `wb-row` rows with borderless inputs and the light help glyph. Help still opens the manual page for that setting.
2. A setting that a widget owns shows a small widget mark. Clicking its name shows that widget and scrolls to it. Build the map from the registry, not by hand.
3. Replace every remaining `ng-` class with its `wb-` equivalent, file by file, and remove any `--nb-*` token from `app.css`.
4. Delete `src/styles/nobbie/` and its imports. Delete rules in `app.css` that only existed to outweigh the bundle.
5. Update the audit so its spacing and override checks read `--wb-*` tokens and `wb-` classes.
6. Change directive 8 in `docs/PLAN.md` to: "Every colour, size and space is a `--wb-*` token. Controls use `wb-*` classes. Layout classes start with `xo-`."
7. Add a "Design reference" section to `README.md` that points at `docs/design/workbench/`.

Accept: `grep -rn 'ng-\|--nb-' src` returns nothing, the bundle size has dropped, and `npm run check`, `npm run build` and `npm run audit` pass. This is the last package of Phase 7: run the reviewer, then stop at the gate.

