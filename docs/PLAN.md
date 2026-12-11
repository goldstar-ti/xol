# WM Keyboard Studio build plan

Dec 10, 2026 · @Prasenajit Gunasekera

## Summary

XOL is a static web app that opens WM Keyboard's JSON exports on a laptop, edits layouts, themes and settings on a wide screen, and downloads files the phone can import. It is built in the `goldstar-ti/xol` repository by one Opus (medium effort) orchestrator directing Sonnet coding agents, one work package at a time.

This plan carries a working baseline as code. The 21 code blocks under **Baseline code** were built and tested against PJ's three real exports: 9 unit tests pass, the TypeScript build is clean, and a headless Chrome run opened the 5.9 MB backup, dragged a key to another row and listed the change. Phase 0 extracts those blocks to files with a script, so no agent retypes them. Every later package extends the baseline.

| Decision | Choice |
| --- | --- |
| Repository | `goldstar-ti/xol` (public, holds only a README today) |
| Hosting | GitHub Pages at `https://goldstar-ti.github.io/xol/`, deployed by a workflow on every push to `main` |
| Runs on | Any computer with a current Chrome or Edge. No install, no server, no sign-in |
| Stack | Vite, React, TypeScript, Zustand, Immer, Vitest. No drag-and-drop library |
| Styling | NOBBIE `tokens.css` and `bundle.css`, `--nb-*` tokens and `ng-*` classes only |
| Files read | `.wmconfig.json`, `.wmlayouts.json`, `.wmtheme.json` |
| Saving | Browser download. PJ moves the file to the phone or Drive by hand |
| Test phone | Samsung Galaxy S26 Ultra, SM-S948 |
| Later | ADB over WebUSB from the same page |

## What the exports contain

These facts were read from PJ's exports (app version 0.6.8, build 490) and from the fork's source. Agents treat them as settled and do not re-derive them.

### Config backup, `.wmconfig.json`

- The envelope is `{format: "wmkeyboard-config", version, appVersion, appVersionName, sections}`.
- PJ's backup has nine sections: `settings`, `themes`, `dictionary`, `snippets`, `wordlists`, `addons`, `statistics`, `vocab`, `swipe`. `vocab` alone is 5.6 MB of the 5.9 MB file.
- The editor edits `settings` and `themes` only. Every other section is passed through untouched and kept outside the undo store.
- `sections.settings` maps a key to `{type, value}`. The types are `boolean`, `int`, `long`, `float`, `string` and `stringSet`. The backup holds only keys that have been set (95 here). A key that is absent uses the app default.
- `sections.settings.custom_layouts.value` is a JSON string that holds the array of custom layouts. The editor parses it on open and writes it back on save.
- `sections.themes` is an array of theme objects. `settings.keyboard_theme_id` names the active one.
- The backup holds personal data: learned words, typing statistics, a location for weather, and tokens in `addons` and in settings keys that end in `_key` or `token`. It is never committed. The editor shows it read-only and hidden by default, with a switch to show it and a switch to allow editing (P4.3).

### Layouts bundle, `.wmlayouts.json`

- The envelope is `{format: "wmkeyboard-layouts", version, appVersion, appVersionName, layouts, icons}`.
- A layout has `id`, `name`, `langId` and `layers`. Layer names are `letters`, `symbols`, `symbols2`, `number`, `phone`, `date`, `time`, `datetime` and `fn`. There is no shift layer: a key carries `shiftLabel` and `shiftText`.
- A layer has `rows` (an array of rows, each an array of keys) and an optional `numberRow` (one array of keys).
- A key writes out all 40 fields. The ones the editor uses first are `label`, `width`, `rowSpan`, `action`, `longPress`, `flick`, `hint` and `labelScale`.
- `width` is a relative weight. 1.0 is a letter key, 1.5 is shift or delete, and a space bar is 4.0 to 5.0.
- `action.type` values seen: `text`, `delete`, `enter`, `space`, `shift`, `symbols`, `letters`, `language_switch`.
- Custom layout ids are `custom_<epoch milliseconds>`.

### Theme, `.wmtheme.json`

- The file is the bare theme object with every field written out. There is no envelope.
- Colours are unsigned 32-bit ARGB integers: `4279704615` is `0xFF171C27`. `null` means "use the default".
- `keyOverrides` maps a key label such as `"m"` to per-key colours and effects.
- Images are base64 strings in `assets`, keyed by slot: `keyTexture`, `popupTexture`, `decal:<id>`, `effectImage:<n>`. `decals` is a list of `{id, x, y, scale, rotationDeg, opacity}`.
- `boardGradient` and `keyGradient` are `{colors, type, angleDeg}` with type `LINEAR`, `RADIAL` or `SWEEP`.

### Keyboard source

| Fact | Where in `goldstar-ti/wmkeyboard` |
| --- | --- |
| All 1,831 settings keys with their types | `preferencesKey("...")` calls under `core/settings/src/main` |
| All 143 editable theme fields with exact types, and the 43 key shapes | `core/theme/.../ThemeSpec.kt`, the `data class ThemeSpec` constructor |
| Layout and layer model | `core/language/.../layout/LayoutSpec.kt` |
| Backup envelope and sections | `core/settings/.../ConfigBackup.kt` |
| Manual pages per settings screen | `docs/src/content/docs/reference/settings/*.mdx` |

The repository has 14,939 files. Only `scripts/gen-schema.mjs` and the schema agent in P0.2 read it, through a sparse checkout.

## Architecture

The app has no server. Files are parsed, edited and serialised in the browser, and a backup never leaves the laptop.

- **One document model.** `parse()` turns any of the three file types into one `Doc` with `settings`, `themes` and `layouts`. Every editor works on that.
- **Every edit is one undoable step.** Components call `store.edit(draft => ...)`. Immer records patches, which gives undo, redo and cheap named versions.
- **Lossless round trip.** `serialise()` writes sections and keys back in their original order, including keys the editor does not know. A test proves it on the real backup.
- **One keyboard renderer.** `Keyboard.tsx` draws the layout canvas, the theme preview and the phone-size preview.
- **Editors are data-driven.** Theme fields and settings render from two generated JSON catalogues through one `Field` control. Adding a field is a data change.
- **Opaque sections stay out of React.** The 5.6 MB of sections the editor does not edit live in a module variable in `io.ts`.

### Repository layout

| Path | Holds |
| --- | --- |
| `docs/PLAN.md` | This plan, exported as Markdown. The single source for baseline code |
| `docs/plan/<ID>.md` | One file per work package, cut from the plan by `scripts/extract.mjs` |
| `docs/STATE.md` | The orchestrator's ledger: packages done, decisions, gaps |
| `docs/SCHEMA.md` | Facts the schema agent confirmed from source, 150 lines at most |
| `src/lib/` | `types`, `io`, `store`, `ops`, `geom`, `colour`. No React |
| `src/ui/` | `Keyboard`, `Field`, `LayoutEditor`, `ThemeEditor`, `SettingsBrowser` and later panels |
| `src/schema/` | `settings.catalog.json` and `theme.fields.json`. Generated, never hand-edited |
| `src/styles/nobbie/` | `tokens.css` and `bundle.css` from the NOBBIE design system |
| `scripts/` | `extract.mjs`, `gen-schema.mjs`, `make-fixtures.mjs` |
| `fixtures/public/` | Small synthetic files, safe to commit |
| `fixtures/private/` | PJ's real exports. Git-ignored. Never committed, never pasted into a brief |
| `test/` | Vitest unit tests |

## Directives for every agent

The goal is the lowest token spend, not the fastest build. Each directive below removes a known cost: repeated reads, long contexts, retyped code or rework. The orchestrator pastes **All agents** and the role block into every brief.

### All agents

1. Read only the files your brief lists. If you need another file, say why in your report.
2. Never open `docs/PLAN.md`, `src/styles/nobbie/bundle.css` (350 KB), `src/schema/*.json` (120 KB) or anything in `fixtures/private/`. To learn a NOBBIE class's markup, run `grep -n '\.ng-<name>' src/styles/nobbie/bundle.css | head`. To see a catalogue's shape, run `head -c 300` on it.
3. Never print, log, commit or quote the contents of a real export. It holds tokens, a location and learned words.
4. Write only the files your brief lists under **Own**. Report a needed change elsewhere. Do not make it.
5. Edit files in place with targeted edits. Do not rewrite a file to change a few lines.
6. Keep every source file under 150 lines. Split by responsibility before a file passes that.
7. Code is concise: no comments that restate code, no wrapper functions used once, no speculative options, no new dependency without approval.
8. Every colour, size and space is a `--nb-*` token. Controls use `ng-*` classes. New layout classes start with `xo-`.
9. Interface text follows NOBBIE's voice: sentence case, full sentences, Australian English, no em dashes, button labels start with a verb, an empty or error state ends with the next step.
10. Run `npm run check` before reporting. After two failed attempts, stop and report the last 30 lines of output.

### Orchestrator (Opus, medium effort)

1. Read `docs/STATE.md` and one `docs/plan/<ID>.md` at a time. Do not read source files unless an agent has failed the same check twice.
2. Run packages in ID order, one at a time. Parallel agents save time, not tokens, and cause merge rework.
3. Start a fresh agent for every package. Never continue an agent into the next package.
4. Verify with `npm run check 2>&1 | tail -40`. Read the tail, not the full log.
5. After a pass, commit as `<ID> <title>` and append one line to `docs/STATE.md`.
6. Collect requests to change files outside a package's **Own** list in `STATE.md`. Apply them yourself between packages.
7. End your session at every phase gate. Push, write the gate checklist for PJ into `STATE.md`, and stop. The next session starts from `STATE.md` alone.
8. Do not do an agent's work yourself, except P0.1, which is shell commands only.

### Coding agents (Sonnet)

1. Start by reading your `docs/plan/<ID>.md` and the files under **Read**. Nothing else.
2. Build on the baseline. Do not restructure or restyle code your package does not need to change.
3. All document changes go through `useStore().edit()`. Layout changes go through functions in `src/lib/ops.ts`, each with a unit test.
4. A new control type goes into `Field.tsx`. Do not build one-off inputs in a panel.
5. Report in 120 words at most: files changed, check result, change requests, open questions. No code and no diffs.

### Schema agent (Sonnet, P0.2 only)

1. You are the only agent that reads the keyboard source. Use the sparse checkout at `../wmkeyboard-src`. Never check out more of it.
2. Use `grep -n` with a pattern and `sed -n 'a,bp'` for ranges. Never read a whole Kotlin file: `SettingsRepository.kt` is 31,105 lines.
3. Record each confirmed fact in `docs/SCHEMA.md` as one line with its `file:line`. Do not copy source code.

### Reviewer (Sonnet, once per phase)

1. Read `git diff <phase start>..HEAD -- src test scripts` only.
2. Report at most ten findings, most severe first, each with file, line and a one-line fix. Check for: edits that bypass `store.edit`, raw colours, lost unknown keys on save, personal data in fixtures, files over 150 lines.
3. Do not change files. The orchestrator turns findings into one fix package.

## Orchestrator loop

The orchestrator repeats these steps for each work package.

1. Read `docs/STATE.md`. The next package is the first ID in the order below that has no `done` line.
2. Read `docs/plan/<ID>.md`. It holds the goal, the read list, the owned files, the steps and the acceptance check.
3. Start one Sonnet agent with the brief template below.
4. Read the agent's report. Run `npm run check 2>&1 | tail -40`.
5. On a pass: `git add -A && git commit -m "<ID> <title>"`, then append a line to `docs/STATE.md`.
6. On a fail: send the tail to the same agent once. On a second fail, start a fresh agent with the tail and the one or two files involved.
7. After the last package of a phase: run the reviewer, apply its findings as one fix package, push, write the gate checklist into `STATE.md`, and stop.

Package order: P0.1, P0.2, P1.1, P2.1, P2.2, P2.3, P3.1, P3.2, P3.3, P4.1, P4.2, P4.3, P5.1.

### Brief template

```markdown
You are a coding agent on the XOL project (a web editor for WM Keyboard exports).

<paste "All agents" and your role block from the Directives section>

Your work package is docs/plan/<ID>.md. Read it first, then the files it lists
under Read. Do every step in order. Stop when its Accept check passes.
```

### STATE.md line format

```text
P2.2 done 4f1c2ab | inspector fields, add key, layout management | gap: flick editor covers 4 directions only
```

### Models

| Role | Model | Used for |
| --- | --- | --- |
| Orchestrator | Opus, medium effort | Briefs, checks, commits, gates, change requests |
| Coding agent | Sonnet | Every package from P1.1 on |
| Schema agent | Sonnet | P0.2 |
| Reviewer | Sonnet | One pass at the end of Phases 2, 3 and 4 |

## Phase 0: baseline

Gate for PJ: open `https://goldstar-ti.github.io/xol/`, open the real backup, drag a key to another row, select **Save layout**, and import the downloaded file on the S26 Ultra. This proves the round trip on the phone before any feature work.

### P0.1 Bootstrap and deploy

Run by the orchestrator. Shell commands only, no coding agent.

Goal: the baseline builds, passes its tests and is live on GitHub Pages.

Before starting, check that PJ has placed `docs/PLAN.md`, `src/styles/nobbie/tokens.css` and `src/styles/nobbie/bundle.css`. If `fixtures/private/` is empty, stop and ask PJ for the three exports.

Steps:

1. Scaffold without overwriting existing files, then add the three runtime and test packages.

```bash
npm create vite@latest tmp -- --template react-ts
cp -rn tmp/. . && rm -rf tmp src/App.css src/index.css src/assets
npm install && npm install zustand immer && npm install -D vitest
sed -i 's|<title>.*</title>|<title>XOL</title>|' index.html
```

2. Extract the baseline code and the per-package plan files.

```bash
node scripts/extract.mjs --force
npm pkg set scripts.check="tsc -b && vitest run" scripts.gen="node scripts/gen-schema.mjs ../wmkeyboard-src" scripts.fixtures="node scripts/make-fixtures.mjs"
```

3. Make a sparse checkout of the keyboard source beside the repository. It must stay outside `xol`.

```bash
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/goldstar-ti/wmkeyboard ../wmkeyboard-src
git -C ../wmkeyboard-src sparse-checkout set --no-cone '/core/settings/src/main/' '/core/theme/src/main/' '/core/language/src/main/' '/feature/ime/src/main/' '/docs/src/content/docs/reference/'
git -C ../wmkeyboard-src checkout
```

4. Generate the catalogues and the public fixtures, then check and build.

```bash
npm run gen && npm run fixtures && npm run check && npm run build
```

5. Confirm that `git status --short` lists nothing under `fixtures/private/`. Then commit and push.

```bash
git add -A && git commit -m "P0.1 Bootstrap and deploy" && git push origin main
gh run watch --exit-status
```

Accept:

- `npm run gen` prints `settings: 1831` and `theme fields: 143`. A small drift in either number is fine if the keyboard source has moved on. Record the numbers in `STATE.md`.
- `npm run check` passes 9 tests: three public round trips, three private round trips and three editing tests.
- The deploy workflow run succeeds. If it fails at the Pages step, PJ has not yet set the Pages source to GitHub Actions. Stop and ask.

### P0.2 Confirm schema facts

Run by the schema agent.

Goal: replace the four assumptions in `src/lib/geom.ts` with facts from the keyboard source, and record what later packages need.

Read: `src/lib/geom.ts`, `src/lib/types.ts`. In `../wmkeyboard-src`: grep only.

Own: `docs/SCHEMA.md`, `src/lib/geom.ts`, `test/geom.test.ts`.

Steps:

1. Geometry. Find where a key's `width` weight becomes pixels: `grep -rn 'rowSpan\|\.width' ../wmkeyboard-src/feature/ime/src/main --include=*.kt | head -40`. Confirm or correct A4 (the widest row sets the unit and narrower rows are centred), A2 (base gap in dp) and A3 (side padding in dp).
2. Defaults. In `SettingsRepository.kt`, find the defaults for `key_height`, `number_row_height`, `toolbar_height` and `key_gap_scale` with `grep -n 'keyHeightDp\|numberRowHeight\|toolbarHeight\|keyGapScale'`.
3. Update `metrics()` and `place()` in `geom.ts` to match. Remove each `ASSUMPTION` comment you settle. Add `test/geom.test.ts` with one case per rule.
4. Key model. In `core/language/.../layout/`, find the key class and list which numeric fields are `Int` and which are `Float`. List every `action.type` value and the extra fields each one takes.
5. Restore semantics. In `ConfigBackup.kt` and `SettingsBackup.kt`, find what a restore does with a settings key that is absent from the file: left as it is, or reset to default.
6. Toolbar. Confirm the format of `toolbox_order` and `disabled_tools`, and list the settings keys that control the number row and row order.
7. Manual pages. Run `ls ../wmkeyboard-src/docs/src/content/docs/reference/settings/` and record the slugs.
8. Write `docs/SCHEMA.md`: one line per fact with its `file:line`, grouped as Geometry, Keys, Actions, Restore, Toolbar, Manual pages. 150 lines at most.

Accept: `npm run check` passes, and `grep -c ASSUMPTION src/lib/geom.ts` prints 0.

## Phase 1: shell

Gate for PJ: edit, close the tab by accident, reopen and recover the work. Keep two named versions and switch between them. Read the change list and undo one change from it.

### P1.1 Sessions, changes and dialogs

Goal: work survives a closed tab and moves between computers, and the change list is readable.

Read: `src/App.tsx`, `src/lib/store.ts`, `src/lib/io.ts`.

Own: `src/App.tsx`, `src/ui/Changes.tsx` (new), `src/lib/session.ts` (new), `src/lib/io.ts`, `test/session.test.ts` (new).

Steps:

1. Move the `Changes` component out of `App.tsx` into `src/ui/Changes.tsx`.
2. In `session.ts`, write `snapshot()` and `resume(s)`. A session is `{format: "xol-session", version: 1, file, doc, base, versions, opaque: opaque.get()}`. `resume` calls `opaque.set` and then `useStore.setState`.
3. Autosave: subscribe to the store and write `snapshot()` to IndexedDB under one key, at most once every two seconds. Use the raw `indexedDB` API in about 15 lines. Do not add a dependency. `localStorage` is too small for a 6 MB backup.
4. On load, if a saved session exists, show an `ng-alert` with **Resume** and **Discard**.
5. Add **Save session** and **Open session** to the toolbar. A session downloads as `xol-<stamp>.wmstudio.json`. `open()` in `App.tsx` routes a file with `format: "xol-session"` to `resume`.
6. Change list: group changes by their first three path segments and show one line per group with a count. A key move must read as one line for its layer, not 54. Add a **Revert** button per group that restores those paths from `base` through `store.edit`.
7. Replace `prompt()` with a `dialog.ng-dialog` that has one field, **Keep version** and **Cancel**. Show each version's name and time. Add **Delete** per version.
8. Warn before unload when `past.length > 0` and no save has happened since the last edit.
9. Add a colour mode menu that sets `data-theme` on `html` to `light`, `dark`, `colourful-light` or `colourful-dark`, remembered in `localStorage`.

Accept: `test/session.test.ts` proves that `resume(snapshot())` restores `doc`, `base`, `versions` and the opaque sections, and that a config saved after a resume is value-equal to one saved before. `npm run check` passes.

## Phase 2: layout editor

Gate for PJ: build a custom layout from an existing one, with resized keys, a new row, changed long-press characters and a reordered toolbar. Import it on the phone and compare the preview with the phone side by side.

### P2.1 Keyboard fidelity and canvas keys

Goal: the preview matches the phone closely, and the canvas is fully usable from the keyboard.

Read: `src/ui/Keyboard.tsx`, `src/lib/geom.ts`, `docs/SCHEMA.md` (Geometry and Keys).

Own: `src/ui/Keyboard.tsx`, `src/ui/shapes.ts` (new), `src/ui/Phone.tsx` (new), `src/lib/geom.ts`, `src/app.css`.

Steps:

1. Shapes: in `shapes.ts`, map each of the 43 `keyShape` values to a CSS `border-radius` or `clip-path`. Cover `ROUNDED`, `SHARP`, `PILL`, `CUT`, `SQUIRCLE`, `CIRCLE`, `HEXAGON`, `DIAMOND` and `OVAL` exactly. Map the rest to their nearest of those and list them in your report.
2. Honour per-kind radii: `modifierKeyCornerRadiusDp` and `actionKeyCornerRadiusDp` override `keyCornerRadiusDp`.
3. Draw `keyGradient` and `boardGradient` as CSS gradients. `LINEAR` uses `angleDeg`, `RADIAL` is `radial-gradient`, `SWEEP` is `conic-gradient`.
4. Replace the text glyphs for delete, enter, shift and language switch with Phosphor icons through `<span class="ng-ico" data-icon="...">`. Check the markup with grep first.
5. Show `shiftLabel` and the first `longPress` character as hints, sized by `hintFontScale`. Respect `hideHint` and `forceHint`.
6. `Phone.tsx`: a frame at the device size from `DEVICES` with the keyboard docked at the bottom and a toggle for portrait and landscape. The layout and theme editors show the keyboard inside it.
7. Canvas keys, handled on the board element with `tabIndex=0`: arrow keys move the selection focus, Shift with arrows extends it, Ctrl+A selects the layer, Escape clears, Delete removes, Alt with Left or Right moves the selection one place in its row.
8. Add a zoom control (1x, 1.5x, 2x, fit width).

Accept: `npm run check` passes. Your report lists the shapes that are approximated.

### P2.2 Inspector, keys and layouts

Goal: every useful key field is editable for one key or many, and layouts can be created and managed.

Read: `src/ui/LayoutEditor.tsx`, `src/lib/ops.ts`, `src/ui/Field.tsx`, `docs/SCHEMA.md` (Keys and Actions).

Own: `src/ui/LayoutEditor.tsx`, `src/ui/Inspector.tsx` (new), `src/ui/LayoutList.tsx` (new), `src/lib/ops.ts`, `src/schema/key.fields.ts` (new), `test/ops.test.ts` (new).

Steps:

1. Move the inspector markup out of `LayoutEditor.tsx` into `Inspector.tsx`.
2. In `key.fields.ts`, export a `Field[]` for the key fields in `SCHEMA.md`, with `int` or `float` set from the Kotlin types. Group them as Basics, Hints, Long press, Flick and Advanced.
3. Render those fields with `Field`. For a multi-selection, show a value only when every selected key agrees. Otherwise show the placeholder **Mixed**. A change applies to the whole selection through `ops.patch`.
4. Action editor: a select for `action.type`, plus the extra fields `SCHEMA.md` lists for that type.
5. Flick editor: one text field per direction found in `SCHEMA.md`, applied to the selection.
6. Add to `ops.ts`, each with a test: `insertKey(l, r, i)` which clones a neighbour and clears its label, `addRow(l)`, `swapRows(l, a, b)` and `setNumberRow(l, on)`.
7. `LayoutList.tsx`: duplicate a layout with the id `custom_<Date.now()>`, rename, delete, add a layer by copying another, delete a layer. Built-in and `asset_` layouts are read-only until duplicated.
8. Bulk long press: keep the three buttons. Add **Copy from key**, which copies the first selected key's list to the rest.

Layout creator additions, in the same package:

- Key palette: add `src/ui/Palette.tsx` to **Own**. It shows template keys (letter, space, shift, delete, enter, tab, emoji, arrows, spacer). Dragging one onto the canvas inserts a new key at the drop marker. Reuse `dropAt` from `geom.ts`, and give `Keyboard.tsx` one new prop, `onDropNew(r, i)`, as a change request to the orchestrator.
- `insertKey(l, r, i, template)` builds the key from the template with all 40 fields present, copied from a neighbour and then overridden.
- **New layout** in `LayoutList.tsx` starts from a copy of QWERTY or from one empty row.
- A dashed drop zone under the last row adds a row, using the `toR === rows.length` case that `ops.move` already handles.

Accept: `test/ops.test.ts` covers every function in `ops.ts`. `npm run check` passes.

### P2.3 Rows and toolbar

Goal: the rows above the letters and the toolbar order are editable by drag.

Read: `src/ui/LayoutEditor.tsx`, `docs/SCHEMA.md` (Toolbar).

Own: `src/ui/RowsEditor.tsx` (new), `src/ui/SortList.tsx` (new), `src/ui/LayoutEditor.tsx` (one tab added).

Steps:

1. `SortList.tsx`: a generic drag-to-reorder list on pointer events, in the same style as `Keyboard.tsx`, with a checkbox per item. No library.
2. Toolbar: parse `settings.toolbox_order.value` (comma separated) into a `SortList`. The checkbox reflects `disabled_tools`. Write both back through `store.edit`.
3. Number row: controls for the settings keys `SCHEMA.md` lists, using `Field`.
4. Row heights: edit a layer's `rowHeights` when present, and `number_row_height` and `toolbar_height`.
5. Add a **Rows and toolbar** tab to the layout editor's toolbar. It shows only when the document is a config.

Accept: reordering two tools changes only `toolbox_order` in the change list. `npm run check` passes.

## Phase 3: theme editor

Gate for PJ: restyle a theme with a gradient, per-key colours, a photo background and a decal. Save it, import it on the phone and compare.

### P3.1 Theme controls

Goal: every theme field has a fitting control, and themes can be managed.

Read: `src/ui/ThemeEditor.tsx`, `src/ui/Field.tsx`, `src/lib/colour.ts`.

Own: `src/ui/ThemeEditor.tsx`, `src/ui/Field.tsx`, `src/ui/Gradient.tsx` (new), `src/ui/ThemeList.tsx` (new), `test/colour.test.ts` (new).

Steps:

1. Colour control in `Field.tsx`: add a hex text input beside the swatch that accepts `#RRGGBB` and `#AARRGGBB`, and show the opacity as a percentage.
2. Add a `gradient` field type. `Gradient.tsx` edits `{colors, type, angleDeg}`: a list of colour stops with add and remove, a type select and an angle slider. In `ThemeEditor.tsx`, map `boardGradient` and `keyGradient` to it instead of `json`.
3. Per-key styles: replace the three fixed override fields with every field a `keyOverrides` entry holds. Read the field names from an existing entry in `fixtures/public/mini.wmtheme.json`, or from `KeyOverride` in `SCHEMA.md`. Add **Clear overrides** for the selection.
4. `ThemeList.tsx`: duplicate a theme with the id `custom_<Date.now()>`, rename, delete, and **Use on phone**, which sets `settings.keyboard_theme_id` when the document is a config.
5. Add a search box that filters fields across all groups by name.
6. Mark a field whose value differs from `base` with the `data-set` attribute, as the settings rows do.

Accept: `test/colour.test.ts` covers hex parsing with and without alpha. `npm run check` passes.

### P3.2 Images and decals

Goal: backgrounds, textures and decals can be added, replaced and removed, and the preview shows them.

Read: `src/ui/ThemeEditor.tsx`, `src/ui/Keyboard.tsx`.

Own: `src/ui/ThemeImages.tsx` (new), `src/ui/Keyboard.tsx`, `src/ui/ThemeEditor.tsx` (one group added), `src/lib/image.ts` (new).

Steps:

1. `image.ts`: `toBase64(file)` returns base64 with no `data:` prefix, and `toUrl(b64)` returns a `data:image/png;base64,` URL. Add `shrink(file, maxPx)`, which redraws through a canvas when either side exceeds `maxPx`.
2. Slots: the board background (`backgroundImageBase64`, `backgroundImageLandscapeBase64`) and the `assets` map (`keyTexture`, `keyTextureModifier`, `keyTextureEnter`, `keyTextureSpace`, `keyTexturePressed`, `popupTexture`). Each slot shows a thumbnail, **Replace** and **Remove**.
3. Decals: list `theme.decals`. Each has a thumbnail from `assets["decal:<id>"]` and fields for `x`, `y`, `scale`, `rotationDeg` and `opacity`. **Add decal** creates the list entry and the asset together. **Remove** deletes both.
4. Warn when one image is over 500 KB of base64 and when the theme is over 2 MB in total. Offer **Shrink** at 1,024 px.
5. `Keyboard.tsx`: draw the board background with `backgroundImageOpacity`, `backgroundImageBlur` and `backgroundImageBrightness`. Draw key textures as `background-image`. Draw decals as absolutely positioned images, with `x` and `y` as fractions of the board.

Accept: adding and then removing a decal leaves the change list empty. `npm run check` passes.

### P3.3 Effects

Goal: key press effects and animations are editable with an honest preview.

Read: `src/ui/ThemeEditor.tsx`, `src/ui/Keyboard.tsx`, `src/app.css`.

Own: `src/ui/Effects.tsx` (new), `src/ui/Keyboard.tsx`, `src/app.css`.

Steps:

1. The catalogue already renders `keyEffect`, `keyEffectColor` and `keyTextureScale` as selects. In `Effects.tsx`, show the effect fields in this order: kind, colour, size, speed, spread, gravity, duration.
2. `Effects.tsx`: clicking a key in the preview while the Effects group is open plays a CSS particle burst that uses `keyEffectSize`, `keyEffectSpeed`, `keyEffectSpread`, `keyEffectGravity` and `keyEffectDurationMs`. Animate `transform` and `opacity` only.
3. Show pressed-state colours while a key is held: `pressedKeyBackground` and `pressedKeyText`.
4. Label the preview **Approximate. Check effects on the phone.**
5. Respect `prefers-reduced-motion`: show a still frame.

Accept: `npm run check` passes.

## Phase 4: settings

Gate for PJ: find any setting by typing part of its name, switch between the regrouped view and the app's own screens, filter to changed settings, and open the manual page for a setting.

### P4.1 Catalogue quality

Goal: fewer than 5% of settings fall in the Other group, and every manual link resolves.

Read: `scripts/gen-schema.mjs`, `docs/SCHEMA.md` (Manual pages).

Own: `scripts/gen-schema.mjs`, `scripts/labels.json` (new).

Steps:

1. Run `npm run gen` and note the Other count. The baseline leaves 152 of 1,831.
2. List the unmatched keys by prefix: `node -e "const c=require('./src/schema/settings.catalog.json');const m={};for(const r of c)if(r.g=='Other'){const p=r.k.split('_')[0];m[p]=(m[p]||0)+1}console.log(m)"`.
3. Extend `RULES` until Other is under 92. Keep the six groups: Look, Layout, Feel, Text, Tools, Data. Order matters: the first matching rule wins.
4. The Tools group holds 762 keys. Add a second-level field `s` (section) to each catalogue row from the key's first word, so the browser can show Tools as collapsible sections such as Clipboard, Voice and AI.
5. Check every page slug in `RULES` against the slugs in `SCHEMA.md`. Fix any that do not exist.
6. Add an `a11y: true` flag for keys that match `contrast|color_vision|reduce|large|magnifier|braille|talkback`.
7. `labels.json`: a map from key to a better label, for at most 60 keys whose generated label is unclear. The generator merges it into the catalogue as `l`.

Accept: `npm run gen` prints Other under 92. `npm run check` passes.

### P4.2 Settings browser

Goal: the settings browser is fast to scan and safe to edit.

Read: `src/ui/SettingsBrowser.tsx`, `src/ui/Field.tsx`, `docs/SCHEMA.md` (Restore).

Own: `src/ui/SettingsBrowser.tsx`, `src/ui/Field.tsx`.

Steps:

1. Use the `l` label and the `s` section from the catalogue. Search matches the label, the key and the section.
2. Render a `stringSet` as removable `ng-chip` items with an add field, and a comma-separated `string` that ends in `_order` or `_ids` with the `SortList` from P2.3.
3. Add an **Accessibility** filter chip that uses the `a11y` flag.
4. A row that is absent from the backup shows **App default**. Word the reset button from the Restore fact in `SCHEMA.md`: **Reset to default** only if a restore resets absent keys. Otherwise label it **Leave unchanged on phone**.
5. Add a star per row. Starred keys show in a **Favourites** group first, remembered in `localStorage`.
6. Keep hiding keys that match the `SECRET` pattern. Show a count line: "12 settings that hold keys or tokens are hidden."
7. Show the first 150 matches and a **Show more** button. Do not add a virtual list.

Accept: `npm run check` passes.

### P4.3 Your data

Goal: the personal sections of a backup are visible read-only, hidden by default, and editable only after an explicit unlock.

Read: `src/lib/io.ts`, `src/lib/types.ts`, `src/App.tsx`, `src/ui/SettingsBrowser.tsx`.

Own: `src/ui/DataBrowser.tsx` (new), `src/ui/JsonTree.tsx` (new), `src/lib/io.ts`, `src/lib/types.ts`, `src/lib/session.ts`, `src/App.tsx` (one tab added), `src/ui/SettingsBrowser.tsx`, `test/data.test.ts` (new).

Steps:

1. Add a **Your data** tab. It lists every section held in `opaque` (dictionary, snippets, wordlists, addons, statistics, vocab, swipe) with its size and entry count.
2. Add a **Show personal data** switch, off by default and never remembered. Off: section names, sizes and counts only. On: each section opens in `JsonTree`, read-only.
3. `JsonTree.tsx` renders a node's children only when it is expanded, 200 at a time with **Show more**. The `vocab` section is 5.6 MB and must not render whole.
4. Mask any value whose key matches the `SECRET` pattern even when data is shown. Each masked value has its own **Reveal** button.
5. Add an **Allow editing** switch per section, off by default. Turning it on asks for confirmation in a `dialog.ng-dialog`, with no contractions in the warning.
6. Unlocking moves that section from `opaque` into a new `doc.extra[section]`, so edits go through `store.edit` and are undoable. Add `extra: Record<string, any>` to `Doc`. `serialise` takes a section from `doc.extra` first, then from `opaque`. `snapshot` and `resume` in `session.ts` carry `extra`.
7. When unlocked, `JsonTree` edits a primitive in place and keeps its type: a number stays a number, and an integer stays an integer. It can delete an entry. It cannot change structure.
8. Settings: replace the rule that hides `SECRET` settings with masked, read-only rows that follow the same two switches.
9. A read-only section shows an `ng-pill` that says **Read-only**. An unlocked one says **Editable**.

Accept: `test/data.test.ts` proves that a config saved with every section locked is value-equal to the original, and that unlocking one section and changing one value changes only that path. `npm run check` passes.

## Phase 5: release

Gate for PJ: the hosted URL passes the full flow on a second computer.

### P5.1 Smoke test and README

Goal: one end-to-end test guards the main flow, and the repository explains itself.

Read: `src/App.tsx`, `test/lib.test.ts`.

Own: `e2e/smoke.spec.ts` (new), `playwright.config.ts` (new), `README.md`, `.github/workflows/deploy.yml`.

Steps:

1. `npm install -D @playwright/test`. The test starts `vite preview`, opens `fixtures/public/mini.wmconfig.json` through the file input, drags the first key to the second row, checks the first row lost a key, presses Ctrl+Z and checks it returned.
2. Add a second test that saves the backup and asserts the download parses as JSON with `format: "wmkeyboard-config"`.
3. Add `scripts.e2e` to `package.json` and run it in the workflow after the build, with `npx playwright install --with-deps chromium` before it.
4. `README.md`: what XOL is, the hosted URL, how to export files from the phone and import them again, the privacy note about `fixtures/private/`, and the three npm scripts. 60 lines at most.

Accept: `npm run check` and `npm run e2e` pass locally and in the workflow.

## Later

- **ADB over WebUSB.** Push a saved file to the phone and open WM Keyboard's import screen from the page. Start with a spike: restoring a full backup may still need a tap on the phone.
- **Windows wrapper.** Only if WebUSB proves unreliable on PJ's hardware.

## Baseline code

Every block below starts with a `file:` comment. `scripts/extract.mjs` writes each block to that path. Agents never copy code out of this plan by hand.

### Library

```ts
// file: src/lib/types.ts
export type Obj = Record<string, any>;
export type Pref = { type: 'boolean' | 'int' | 'long' | 'float' | 'string' | 'stringSet'; value: any };
export type Key = Obj & { label: string | null; width: number; rowSpan: number; action: Obj & { type: string }; longPress: string[]; flick: Obj };
export type Layer = Obj & { rows: Key[][]; numberRow: Key[] | null };
export type Layout = Obj & { id: string; name: string; layers: Record<string, Layer> };
export type Theme = Obj & { id: string; name: string; keyOverrides: Record<string, Obj>; assets: Record<string, string> };
export type Doc = {
  kind: 'config' | 'layouts' | 'theme';
  env: Obj;                          // envelope fields: format, version, appVersion, appVersionName, icons
  settings: Record<string, Pref>;    // sections.settings of a config, else {}
  themes: Theme[];
  layouts: Layout[];                 // parsed from settings.custom_layouts.value in a config
};
export type Field = { k: string; t: 'colour' | 'float' | 'int' | 'bool' | 'enum' | 'text' | 'json'; g: string; opts?: string[]; nullable?: boolean };
```

```ts
// file: src/lib/io.ts
import type { Doc, Obj } from './types';

// Config sections the editor never edits (dictionary, vocab, statistics...). Kept out of the
// store so undo history and immer never touch several megabytes of personal data.
let rest: Obj = {};
let order: string[] = [];
export const opaque = { get: () => ({ rest, order }), set: (o: { rest: Obj; order: string[] }) => ({ rest, order } = o) };

export function parse(text: string): Doc {
  const d = JSON.parse(text);
  if (d.format === 'wmkeyboard-config') {
    const { sections, ...env } = d;
    const { settings = {}, themes = [], ...others } = sections;
    rest = others; order = Object.keys(sections);
    return { kind: 'config', env, settings, themes, layouts: JSON.parse(settings.custom_layouts?.value ?? '[]') };
  }
  if (d.format === 'wmkeyboard-layouts') { const { layouts, ...env } = d; return { kind: 'layouts', env, settings: {}, themes: [], layouts }; }
  if (d.layout?.layers) { const { layout, ...env } = d; return { kind: 'layouts', env, settings: {}, themes: [], layouts: [layout] }; }
  if ('keyBackground' in d) return { kind: 'theme', env: {}, settings: {}, themes: [d], layouts: [] };
  throw new Error('This is not a WM Keyboard config, layouts or theme file.');
}

export function serialise(doc: Doc, as: Doc['kind'], id?: string): string {
  if (as === 'theme') return JSON.stringify(doc.themes.find(t => t.id === id) ?? doc.themes[0]);
  if (as === 'layouts') {
    const { appVersion = 0, appVersionName = '', icons = [] } = doc.env;
    const layouts = id ? doc.layouts.filter(l => l.id === id) : doc.layouts;
    return JSON.stringify({ format: 'wmkeyboard-layouts', version: 1, appVersion, appVersionName, layouts, icons });
  }
  if (doc.kind !== 'config') throw new Error('Open a .wmconfig.json backup before saving one.');
  const settings = { ...doc.settings, custom_layouts: { type: 'string', value: JSON.stringify(doc.layouts) } };
  const all: Obj = { ...rest, settings, themes: doc.themes };
  return JSON.stringify({ ...doc.env, sections: Object.fromEntries(order.map(k => [k, all[k]])) });
}

export type Change = { path: string; a: unknown; b: unknown };
// Structural diff. Immer shares unchanged subtrees, so `a === b` prunes almost everything.
export function diff(a: any, b: any, path = '', out: Change[] = []): Change[] {
  if (a === b) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b))
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], path ? `${path}.${k}` : k, out);
  else out.push({ path, a, b });
  return out;
}

export function download(name: string, text: string) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
  a.click(); URL.revokeObjectURL(a.href);
}
export const stamp = (d = new Date()) => d.toISOString().slice(0, 16).replace(/[-:T]/g, '');
```

```ts
// file: src/lib/colour.ts
// WM Keyboard stores colours as unsigned 32-bit ARGB integers (4279704615 = 0xFF171C27).
export const css = (c: number | null | undefined, fallback = 'transparent') =>
  c == null ? fallback : `rgb(${(c >>> 16) & 255} ${(c >>> 8) & 255} ${c & 255} / ${((c >>> 24) / 255).toFixed(3)})`;
export const hex = (c: number) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
export const alpha = (c: number) => c >>> 24;
export const argb = (hex6: string, a = 255) => ((a << 24) | parseInt(hex6.slice(1), 16)) >>> 0;
```

```ts
// file: src/lib/ops.ts
// Pure layout operations. Call them inside store.edit() so every change is undoable.
// A key address is "row:index"; row -1 is the layer's numberRow.
import type { Key, Layer } from './types';

export const addr = (r: number, i: number) => `${r}:${i}`;
export const at = (a: string) => a.split(':').map(Number) as [number, number];
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));     // also unwraps immer drafts
const sorted = (sel: string[]) => sel.map(at).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

export function row(l: Layer, r: number): Key[] {
  if (r < 0) return (l.numberRow ??= []);
  if (r >= l.rows.length) l.rows.push([]);
  return l.rows[Math.min(r, l.rows.length - 1)];
}
export const pick = (l: Layer, sel: string[]) => sorted(sel).map(([r, i]) => row(l, r)[i]).filter(Boolean);
export const patch = (l: Layer, sel: string[], p: Partial<Key>) => pick(l, sel).forEach(k => Object.assign(k, clone(p)));
export const nudge = (l: Layer, sel: string[], dw: number) => pick(l, sel).forEach(k => (k.width = Math.max(0.25, +(k.width + dw).toFixed(2))));
export function even(l: Layer, sel: string[]) {              // share the selection's total width equally
  const ks = pick(l, sel), w = +(ks.reduce((s, k) => s + k.width, 0) / ks.length).toFixed(2);
  ks.forEach(k => (k.width = w));
}
export function longPress(l: Layer, sel: string[], chars: string[], mode: 'set' | 'add' | 'clear') {
  pick(l, sel).forEach(k => (k.longPress = mode === 'clear' ? [] : mode === 'set' ? [...chars] : [...new Set([...k.longPress, ...chars])]));
}
function take(l: Layer, sel: string[]): Key[] {
  const s = sorted(sel), ks = s.map(([r, i]) => row(l, r)[i]);
  s.reverse().forEach(([r, i]) => row(l, r).splice(i, 1));
  return ks;
}
const tidy = (l: Layer) => { l.rows = l.rows.filter(r => r.length); if (l.numberRow && !l.numberRow.length) l.numberRow = null; };

// Move the selection so it starts at (toR, toI). toR === rows.length makes a new row. Returns the new selection.
export function move(l: Layer, sel: string[], toR: number, toI: number): string[] {
  const target = row(l, toR);
  const i = toI - sorted(sel).filter(([r, n]) => row(l, r) === target && n < toI).length;
  target.splice(i, 0, ...take(l, sel));
  tidy(l);
  const r = toR < 0 ? -1 : l.rows.indexOf(target);
  return sel.map((_, n) => addr(r, i + n));
}
export function remove(l: Layer, sel: string[]) { take(l, sel); tidy(l); }
export function duplicate(l: Layer, sel: string[]) { sorted(sel).reverse().forEach(([r, i]) => row(l, r).splice(i + 1, 0, clone(row(l, r)[i]))); }
export function copyTo(from: Layer, sel: string[], to: Layer) { to.rows.push(clone(pick(from, sel))); }   // lands as a new bottom row
```

```ts
// file: src/lib/geom.ts
import type { Key, Layer, Obj, Pref, Theme } from './types';
import { addr } from './ops';

export type Rect = { a: string; r: number; i: number; x: number; y: number; w: number; h: number; key: Key };
export type Metrics = { W: number; keyH: number; numH: number; gap: number; pad: number };
// Galaxy S26 Ultra (SM-S948). PJ's phone reports a minimum width of 500 dp. The height assumes a 1440 x 3120 panel.
export const DEVICES: Obj = { portrait: { W: 500, H: 1083 }, landscape: { W: 1083, H: 500 } };

const num = (s: Record<string, Pref>, k: string, d: number) => (typeof s[k]?.value === 'number' ? s[k].value : d);
export const metrics = (s: Record<string, Pref>, t: Theme | undefined, W: number): Metrics => ({
  W,
  keyH: t?.keyHeightDp ?? num(s, 'key_height', 48),
  numH: t?.numberRowHeightDp ?? num(s, 'number_row_height', 40),
  gap: 6 * (t?.keyGapScale ?? num(s, 'key_gap_scale', 1)),      // ASSUMPTION A2: 6 dp base gap
  pad: 3 * (t?.sidePadScale ?? 1),                               // ASSUMPTION A3: 3 dp side pad
});

const sum = (r: Key[]) => r.reduce((s, k) => s + k.width, 0);
// ASSUMPTION A4: the widest row fills the board and sets the unit; narrower rows are centred.
export function place(l: Layer, m: Metrics): { rects: Rect[]; H: number } {
  const rows: [number, Key[]][] = [...(l.numberRow?.length ? [[-1, l.numberRow] as [number, Key[]]] : []), ...l.rows.map((r, i) => [i, r] as [number, Key[]])];
  const units = Math.max(1, ...rows.map(([, r]) => sum(r))), u = (m.W - 2 * m.pad) / units;
  const rects: Rect[] = []; let y = 0;
  for (const [r, keys] of rows) {
    const h = r < 0 ? m.numH : m.keyH; let x = m.pad + ((units - sum(keys)) * u) / 2;
    keys.forEach((key, i) => { const w = key.width * u; rects.push({ a: addr(r, i), r, i, x: x + m.gap / 2, y: y + m.gap / 2, w: w - m.gap, h: h * (key.rowSpan || 1) - m.gap, key }); x += w; });
    y += h;
  }
  return { rects, H: y };
}
// Where a drop at (x, y) lands: the row under the pointer, before the first key whose centre is right of x.
export function dropAt(rects: Rect[], H: number, x: number, y: number): [r: number, i: number] {
  if (!rects.length) return [0, 0];
  const last = rects[rects.length - 1].r;
  if (y > H) return [last + 1, 0];
  const hit = rects.reduce((b, k) => (Math.abs(k.y + k.h / 2 - y) < Math.abs(b.y + b.h / 2 - y) ? k : b));
  const inRow = rects.filter(k => k.r === hit.r), next = inRow.find(k => k.x + k.w / 2 > x);
  return [hit.r, next ? next.i : inRow.length];
}
```

```ts
// file: src/lib/store.ts
import { create } from 'zustand';
import { applyPatches, enablePatches, produceWithPatches, type Patch } from 'immer';
import type { Doc } from './types';
enablePatches();

type Step = { redo: Patch[]; undo: Patch[] };
export type Version = { name: string; at: number; doc: Doc };
type State = {
  doc: Doc | null; base: Doc | null; file: string;
  past: Step[]; future: Step[]; versions: Version[];
  layoutId: string; layer: string; themeId: string; sel: string[];
  open(doc: Doc, file: string): void;
  edit(fn: (d: Doc) => void): void;
  undo(): void; redo(): void;
  keep(name: string): void; restore(i: number): void;
  set(p: Partial<State>): void;
};

export const useStore = create<State>((set, get) => ({
  doc: null, base: null, file: '', past: [], future: [], versions: [], layoutId: '', layer: 'letters', themeId: '', sel: [],
  open: (doc, file) => set({
    doc, base: doc, file, past: [], future: [], versions: [], sel: [], layer: 'letters',
    layoutId: doc.layouts[0]?.id ?? '', themeId: doc.settings.keyboard_theme_id?.value ?? doc.themes[0]?.id ?? '',
  }),
  edit: fn => {
    const { doc, past } = get(); if (!doc) return;
    const [next, redo, undo] = produceWithPatches(doc, d => { fn(d); });
    if (redo.length) set({ doc: next, past: [...past, { redo, undo }].slice(-200), future: [] });
  },
  undo: () => { const { doc, past, future } = get(), s = past.at(-1); if (doc && s) set({ doc: applyPatches(doc, s.undo), past: past.slice(0, -1), future: [s, ...future], sel: [] }); },
  redo: () => { const { doc, past, future } = get(), s = future[0]; if (doc && s) set({ doc: applyPatches(doc, s.redo), past: [...past, s], future: future.slice(1), sel: [] }); },
  keep: name => { const { doc, versions } = get(); if (doc) set({ versions: [...versions, { name, at: Date.now(), doc }] }); },
  restore: i => { const v = get().versions[i]; if (v) set({ doc: v.doc, past: [], future: [], sel: [] }); },
  set,
}));

// Selectors for the active layout, layer and theme.
export const cur = (s: State) => {
  const layout = s.doc?.layouts.find(l => l.id === s.layoutId), theme = s.doc?.themes.find(t => t.id === s.themeId);
  return { layout, layer: layout?.layers[s.layer], theme, li: s.doc?.layouts.indexOf(layout!) ?? -1, ti: s.doc?.themes.indexOf(theme!) ?? -1 };
};
```

### Interface

```tsx
// file: src/ui/Field.tsx
// One generic control for theme fields and settings. `t` picks the input; null means "use the default".
import { alpha, argb, hex } from '../lib/colour';
import type { Field as F } from '../lib/types';

type Props = { f: F; value: any; onChange(v: any): void };
export const label = (k: string) => k.replace(/_|(?<=[a-z])(?=[A-Z])/g, ' ').replace(/ Dp$| dp$/, ' (dp)').replace(/^./, c => c.toUpperCase());

export function Field({ f, value: v, onChange }: Props) {
  const num = (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value === '' ? null : f.t === 'int' ? Math.round(+e.target.value) : +e.target.value);
  let input;
  if (f.t === 'bool') input = <input type="checkbox" checked={!!v} onChange={e => onChange(e.target.checked)} />;
  else if (f.t === 'colour') input = <>
    <input type="color" value={hex(v ?? 0)} onChange={e => onChange(argb(e.target.value, v == null ? 255 : alpha(v)))} />
    <input type="range" min={0} max={255} value={v == null ? 255 : alpha(v)} title="Opacity" onChange={e => onChange(argb(hex(v ?? 0), +e.target.value))} />
  </>;
  else if (f.t === 'enum') input = <select className="ng-select" value={v ?? ''} onChange={e => onChange(e.target.value || null)}>
    {f.nullable && <option value="">Default</option>}{f.opts!.map(o => <option key={o}>{o}</option>)}</select>;
  else if (f.t === 'int' || f.t === 'float') input = <input className="ng-input" type="number" step={f.t === 'int' ? 1 : 0.05} value={v ?? ''} placeholder="Default" onChange={num} />;
  else if (f.t === 'json') input = <textarea className="ng-input" rows={2} defaultValue={v == null ? '' : JSON.stringify(v)} placeholder="null"
    onBlur={e => { try { onChange(e.target.value.trim() ? JSON.parse(e.target.value) : null); } catch { e.target.setCustomValidity('Invalid JSON'); e.target.reportValidity(); } }} />;
  else input = <input className="ng-input" value={v ?? ''} placeholder="Default" onChange={e => onChange(e.target.value || (f.nullable ? null : ''))} />;
  return <label className="xo-field"><span title={f.k}>{label(f.k)}</span>{input}
    {f.nullable && v != null && <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => onChange(null)}>Clear</button>}</label>;
}
```

```tsx
// file: src/ui/Keyboard.tsx
// The one keyboard renderer: layout canvas, theme preview and phone-size preview all use it.
// Click selects, Shift or Ctrl click adds, dragging empty space draws a marquee, dragging a key moves the selection.
import { useMemo, useRef, useState } from 'react';
import { css } from '../lib/colour';
import { dropAt, place, type Metrics, type Rect } from '../lib/geom';
import type { Key, Layer, Theme } from '../lib/types';

const GLYPH: Record<string, string> = { delete: '⌫', enter: '↵', shift: '⇧', space: '', symbols: '?123', letters: 'ABC', language_switch: 'lang' };
const RADIUS: Record<string, string> = { NONE: '0', SHARP: '0', ROUNDED: '8px', PILL: '999px', SQUIRCLE: '30%', CUT: '8px 0' };

function skin(k: Key, t: Theme | undefined, on: boolean): React.CSSProperties {
  const o = t?.keyOverrides?.[k.label ?? ''] ?? {}, ty = k.action.type, plain = ty === 'text' || ty === 'space';
  return {
    background: css(o.background ?? (ty === 'enter' ? t?.enterKeyBackground : plain ? t?.keyBackground : t?.modifierKeyBackground), 'var(--nb-bg-surface-alt)'),
    color: css(o.text ?? (ty === 'enter' ? t?.enterKeyText : plain ? t?.keyText : t?.modifierKeyText ?? t?.keyText), 'var(--nb-text-primary)'),
    borderRadius: t?.keyCornerRadiusDp ?? RADIUS[t?.keyShape ?? 'ROUNDED'],
    border: `${t?.keyBorderWidthDp ?? 0}px solid ${css(o.border ?? t?.keyBorderColor)}`,
    outline: on ? '2px solid var(--nb-brand)' : undefined, outlineOffset: 1,
  };
}

type Props = { layer: Layer; theme?: Theme; m: Metrics; sel: string[]; zoom?: number; onSel(sel: string[]): void; onMove?(r: number, i: number): void };

export function Keyboard({ layer, theme, m, sel, zoom = 1, onSel, onMove }: Props) {
  const { rects, H } = useMemo(() => place(layer, m), [layer, m]);
  const box = useRef<HTMLDivElement>(null), start = useRef<{ x: number; y: number; key: boolean } | null>(null);
  const [drop, setDrop] = useState<[number, number] | null>(null);
  const [band, setBand] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const pt = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); return { x: (e.clientX - b.left) / zoom, y: (e.clientY - b.top) / zoom }; };

  const down = (e: React.PointerEvent, a?: string) => {
    e.stopPropagation(); box.current!.setPointerCapture(e.pointerId);
    start.current = { ...pt(e), key: !!a };
    const add = e.shiftKey || e.ctrlKey || e.metaKey;
    if (!a) { if (!add) onSel([]); }
    else onSel(add ? (sel.includes(a) ? sel.filter(s => s !== a) : [...sel, a]) : sel.includes(a) ? sel : [a]);
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current, p = pt(e);
    if (!s || Math.hypot(p.x - s.x, p.y - s.y) < 4) return;
    if (s.key) return onMove && setDrop(dropAt(rects, H, p.x, p.y));
    const b = { x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) };
    setBand(b); onSel(rects.filter(k => k.x < b.x + b.w && k.x + k.w > b.x && k.y < b.y + b.h && k.y + k.h > b.y).map(k => k.a));
  };
  const up = () => { if (drop && onMove) onMove(...drop); start.current = null; setDrop(null); setBand(null); };

  const marker = (() => {                                  // insertion bar for the pending drop
    if (!drop) return null;
    const inRow = rects.filter(k => k.r === drop[0]), k = inRow[drop[1]], last = inRow[inRow.length - 1];
    if (!last) return { left: 0, top: H, width: m.W, height: 3 };
    return { left: (k ? k.x : last.x + last.w + m.gap) - m.gap / 2 - 1, top: last.y, width: 3, height: last.h };
  })();

  return <div ref={box} className="xo-board" onPointerDown={e => down(e)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    style={{ width: m.W, height: H + (drop ? 8 : 0), zoom, background: css(theme?.boardBackground, 'var(--nb-bg-surface)') }}>
    {rects.map((k: Rect) => <div key={k.a} className="xo-key" onPointerDown={e => down(e, k.a)}
      style={{ left: k.x, top: k.y, width: k.w, height: k.h, ...skin(k.key, theme, sel.includes(k.a)) }}>
      {k.key.longPress[0] && <small style={{ color: css(theme?.hintText, 'inherit') }}>{k.key.longPress[0]}</small>}
      {k.key.label ?? GLYPH[k.key.action.type] ?? k.key.action.type}
    </div>)}
    {marker && <div className="xo-marker" style={marker} />}
    {band && <div className="xo-band" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}
  </div>;
}
```

```tsx
// file: src/ui/LayoutEditor.tsx
import { useState } from 'react';
import { DEVICES, metrics } from '../lib/geom';
import * as ops from '../lib/ops';
import { cur, useStore } from '../lib/store';
import type { Layer } from '../lib/types';
import { Keyboard } from './Keyboard';

export function LayoutEditor() {
  const s = useStore(), { layout, layer, theme, li } = cur(s);
  const [side, setSide] = useState<'portrait' | 'landscape'>('portrait'), [chars, setChars] = useState('');
  if (!s.doc || !layout || !layer) return <p className="ng-empty">Open a file that contains layouts, then pick one here.</p>;
  // Run a layout operation on the active layer as one undoable step. `fn` may return the new selection.
  const run = (fn: (l: Layer) => string[] | void) => { let next: string[] | undefined; s.edit(d => { next = fn(d.layouts[li].layers[s.layer]) ?? undefined; }); s.set({ sel: next ?? [] }); };
  const keep = (fn: (l: Layer) => void) => run(l => { fn(l); return s.sel; });
  const keys = ops.pick(layer, s.sel), one = keys.length === 1 ? keys[0] : null, list = chars.split(/\s+/).filter(Boolean);

  return <div className="xo-split">
    <section>
      <div className="ng-toolbar">
        <select className="ng-select" value={s.layoutId} onChange={e => s.set({ layoutId: e.target.value, layer: 'letters', sel: [] })}>
          {s.doc.layouts.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        {Object.keys(layout.layers).map(n => <button key={n} className={`ng-btn ng-btn-sm ${n === s.layer ? 'ng-btn-secondary' : 'ng-btn-quiet'}`} onClick={() => s.set({ layer: n, sel: [] })}>{n}</button>)}
        <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => setSide(side === 'portrait' ? 'landscape' : 'portrait')}>{side}</button>
      </div>
      <Keyboard layer={layer} theme={theme} m={metrics(s.doc.settings, theme, DEVICES[side].W)} sel={s.sel} zoom={side === 'portrait' ? 1.6 : 1}
        onSel={sel => s.set({ sel })} onMove={(r, i) => run(l => ops.move(l, s.sel, r, i))} />
    </section>
    <aside className="xo-pane">
      <h2>{keys.length ? `${keys.length} key${keys.length > 1 ? 's' : ''} selected` : 'Select keys to edit them'}</h2>
      {!!keys.length && <>
        <label className="xo-field"><span>Width</span><input className="ng-input" type="number" step={0.05} min={0.25} value={keys.every(k => k.width === keys[0].width) ? keys[0].width : ''}
          placeholder="Mixed" onChange={e => +e.target.value > 0 && keep(l => ops.patch(l, s.sel, { width: +e.target.value }))} /></label>
        <label className="xo-field"><span>Row span</span><input className="ng-input" type="number" min={1} max={4} value={keys[0].rowSpan} onChange={e => keep(l => ops.patch(l, s.sel, { rowSpan: Math.max(1, Math.round(+e.target.value)) }))} /></label>
        {one && <label className="xo-field"><span>Label</span><input className="ng-input" value={one.label ?? ''} onChange={e => keep(l => ops.patch(l, s.sel, { label: e.target.value || null }))} /></label>}
        <div className="ng-toolbar">
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.nudge(l, s.sel, -0.05))}>Narrower</button>
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.nudge(l, s.sel, 0.05))}>Wider</button>
          <button className="ng-btn ng-btn-sm" disabled={keys.length < 2} onClick={() => keep(l => ops.even(l, s.sel))}>Make equal</button>
        </div>
        <label className="xo-field"><span>Long-press characters</span><input className="ng-input" value={chars} placeholder={one ? one.longPress.join(' ') : 'Separate with spaces'} onChange={e => setChars(e.target.value)} /></label>
        <div className="ng-toolbar">
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.longPress(l, s.sel, list, 'set'))}>Replace</button>
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.longPress(l, s.sel, list, 'add'))}>Add</button>
          <button className="ng-btn ng-btn-sm" onClick={() => keep(l => ops.longPress(l, s.sel, [], 'clear'))}>Clear</button>
        </div>
        <div className="ng-toolbar">
          <button className="ng-btn ng-btn-sm" onClick={() => run(l => ops.duplicate(l, s.sel))}>Duplicate</button>
          <select className="ng-select" value="" onChange={e => e.target.value && s.edit(d => ops.copyTo(d.layouts[li].layers[s.layer], s.sel, d.layouts[li].layers[e.target.value]))}>
            <option value="">Copy to layer...</option>{Object.keys(layout.layers).filter(n => n !== s.layer).map(n => <option key={n}>{n}</option>)}</select>
          <button className="ng-btn ng-btn-danger ng-btn-sm" onClick={() => run(l => ops.remove(l, s.sel))}>Delete keys</button>
        </div>
      </>}
    </aside>
  </div>;
}
```

```tsx
// file: src/ui/ThemeEditor.tsx
import { useState } from 'react';
import fields from '../schema/theme.fields.json';
import { DEVICES, metrics } from '../lib/geom';
import { cur, useStore } from '../lib/store';
import type { Field as F } from '../lib/types';
import { Field } from './Field';
import { Keyboard } from './Keyboard';

const ALL = fields as F[], GROUPS = [...new Set(ALL.map(f => f.g))];
const OVERRIDE: F[] = ['background', 'text', 'border'].map(k => ({ k, t: 'colour', g: 'Key', nullable: true }));

export function ThemeEditor() {
  const s = useStore(), { layout, theme, ti } = cur(s), [group, setGroup] = useState('Keys');
  const layer = layout?.layers[s.layer];
  if (!s.doc || !theme) return <p className="ng-empty">Open a theme file or a backup that contains themes.</p>;
  const labels = layer ? [...new Set(s.sel.map(a => { const [r, i] = a.split(':').map(Number); return (r < 0 ? layer.numberRow! : layer.rows[r])[i]?.label; }).filter(Boolean))] as string[] : [];

  return <div className="xo-split">
    <section>
      <div className="ng-toolbar">
        <select className="ng-select" value={s.themeId} onChange={e => s.set({ themeId: e.target.value })}>{s.doc.themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        {GROUPS.map(g => <button key={g} className={`ng-btn ng-btn-sm ${g === group ? 'ng-btn-secondary' : 'ng-btn-quiet'}`} onClick={() => setGroup(g)}>{g}</button>)}
      </div>
      {layer && <Keyboard layer={layer} theme={theme} m={metrics(s.doc.settings, theme, DEVICES.portrait.W)} sel={s.sel} zoom={1.6} onSel={sel => s.set({ sel })} />}
    </section>
    <aside className="xo-pane">
      {!!labels.length && <><h2>Selected keys: {labels.join(' ')}</h2>
        {OVERRIDE.map(f => <Field key={f.k} f={f} value={theme.keyOverrides[labels[0]]?.[f.k]}
          onChange={v => s.edit(d => labels.forEach(l => ((d.themes[ti].keyOverrides[l] ??= {})[f.k] = v)))} />)}</>}
      <h2>{group}</h2>
      {ALL.filter(f => f.g === group).map(f => <Field key={f.k} f={f} value={theme[f.k]} onChange={v => s.edit(d => { d.themes[ti][f.k] = v; })} />)}
    </aside>
  </div>;
}
```

```tsx
// file: src/ui/SettingsBrowser.tsx
import { useMemo, useState } from 'react';
import catalog from '../schema/settings.catalog.json';
import { useStore } from '../lib/store';
import type { Field as F } from '../lib/types';
import { Field, label } from './Field';

type Row = { k: string; t: string; g: string; p: string };
const ROWS = catalog as Row[], HELP = 'https://wmkeyboard.pages.dev/reference/settings/';
const SECRET = /(_key|token|secret|password|passphrase)$/, HIDDEN = new Set(['custom_layouts', 'custom_themes']);
const CONTROL: Record<string, F['t']> = { boolean: 'bool', int: 'int', long: 'int', float: 'float', string: 'text', stringSet: 'json' };

export function SettingsBrowser() {
  const s = useStore(), [q, setQ] = useState(''), [by, setBy] = useState<'g' | 'p'>('g'), [open, setOpen] = useState('Look'), [changed, setChanged] = useState(false);
  const set = s.doc?.settings ?? {}, base = s.base?.settings ?? {};
  const rows = useMemo(() => ROWS.filter(r => !HIDDEN.has(r.k) && !SECRET.test(r.k)
    && (!q || r.k.includes(q.toLowerCase().replace(/ /g, '_'))) && (!changed || set[r.k] !== base[r.k])), [q, changed, set, base]);
  if (s.doc?.kind !== 'config') return <p className="ng-empty">Open a .wmconfig.json backup to browse settings.</p>;
  const groups = [...new Set(rows.map(r => r[by] || 'Other'))].sort(), shown = q || changed ? rows.slice(0, 150) : rows.filter(r => (r[by] || 'Other') === open);

  return <div className="xo-split">
    <nav className="xo-pane">
      <input className="ng-input" type="search" placeholder="Search settings" value={q} onChange={e => setQ(e.target.value)} />
      <label><input type="checkbox" checked={changed} onChange={e => setChanged(e.target.checked)} /> Changed only</label>
      <button className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => setBy(by === 'g' ? 'p' : 'g')}>{by === 'g' ? 'Show app screens' : 'Show regrouped view'}</button>
      {groups.map(g => <button key={g} className={`ng-btn ng-btn-sm ${g === open && !q ? 'ng-btn-secondary' : 'ng-btn-quiet'}`} onClick={() => { setOpen(g); setQ(''); }}>
        {label(g)} ({rows.filter(r => (r[by] || 'Other') === g).length})</button>)}
    </nav>
    <section>
      {shown.map(r => <div key={r.k} className="xo-row" data-set={r.k in set || undefined}>
        <Field f={{ k: r.k, t: CONTROL[r.t], g: r.g, nullable: true }} value={set[r.k]?.value}
          onChange={v => s.edit(d => { if (v == null) delete d.settings[r.k]; else d.settings[r.k] = { type: r.t as any, value: v }; })} />
        {r.p && <a href={`${HELP}${r.p}/`} target="_blank" rel="noreferrer">Help</a>}
      </div>)}
      {!shown.length && <p className="ng-empty">No settings match. Clear the search or turn off Changed only.</p>}
    </section>
  </div>;
}
```

```tsx
// file: src/App.tsx
import { useEffect, useRef, useState } from 'react';
import { diff, download, parse, serialise, stamp } from './lib/io';
import { useStore } from './lib/store';
import type { Doc } from './lib/types';
import { LayoutEditor } from './ui/LayoutEditor';
import { SettingsBrowser } from './ui/SettingsBrowser';
import { ThemeEditor } from './ui/ThemeEditor';

const TABS = { Layouts: LayoutEditor, Themes: ThemeEditor, Settings: SettingsBrowser, Changes } as const;
const EXT = { config: 'wmconfig', layouts: 'wmlayouts', theme: 'wmtheme' } as const;
const show = (v: unknown) => { const t = v === undefined ? 'not set' : JSON.stringify(v); return t.length > 60 ? t.slice(0, 60) + '...' : t; };

function Changes() {
  const s = useStore(), list = diff(s.base, s.doc);
  return <div className="xo-split">
    <section><h2>{list.length.toLocaleString()} changes since you opened {s.file}</h2>
      {list.slice(0, 300).map(c => <div key={c.path} className="xo-row"><code>{c.path}</code><span>{show(c.a)}</span><strong>{show(c.b)}</strong></div>)}</section>
    <aside className="xo-pane"><h2>Versions</h2>
      <button className="ng-btn ng-btn-sm" onClick={() => { const n = prompt('Name this version'); if (n) s.keep(n); }}>Keep version</button>
      {s.versions.map((v, i) => <button key={v.at} className="ng-btn ng-btn-quiet ng-btn-sm" onClick={() => s.restore(i)}>{v.name}</button>)}</aside>
  </div>;
}

export default function App() {
  const s = useStore(), [tab, setTab] = useState<keyof typeof TABS>('Layouts'), [err, setErr] = useState(''), input = useRef<HTMLInputElement>(null);
  const Tab = TABS[tab];
  const open = async (f?: File) => { if (!f) return; try { s.open(parse(await f.text()), f.name); setErr(''); } catch (e) { setErr(`${(e as Error).message} Choose a file exported by WM Keyboard.`); } };
  const save = (as: Doc['kind']) => s.doc && download(`xol-${stamp()}.${EXT[as]}.json`, serialise(s.doc, as, as === 'theme' ? s.themeId : as === 'layouts' && s.doc.kind !== 'layouts' ? s.layoutId : undefined));
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); e.shiftKey ? s.redo() : s.undo(); }
      if (k === 'y') { e.preventDefault(); s.redo(); }
      if (k === 's' && s.doc) { e.preventDefault(); save(s.doc.kind); }
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  });

  return <div className="xo-app" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
    <nav className="xo-rail">
      <strong>XOL</strong>
      {(Object.keys(TABS) as (keyof typeof TABS)[]).map(t => <button key={t} className={`ng-btn ${t === tab ? 'ng-btn-secondary' : 'ng-btn-quiet'}`} onClick={() => setTab(t)}>{t}</button>)}
    </nav>
    <main>
      <header className="ng-toolbar">
        <input ref={input} type="file" accept=".json" hidden onChange={e => open(e.target.files?.[0])} />
        <button className="ng-btn ng-btn-primary" onClick={() => input.current!.click()}>Open file</button>
        <button className="ng-btn" disabled={!s.past.length} onClick={s.undo}>Undo</button>
        <button className="ng-btn" disabled={!s.future.length} onClick={s.redo}>Redo</button>
        <button className="ng-btn" disabled={s.doc?.kind !== 'config'} onClick={() => save('config')}>Save backup</button>
        <button className="ng-btn" disabled={!s.doc?.layouts.length} onClick={() => save('layouts')}>Save layout</button>
        <button className="ng-btn" disabled={!s.doc?.themes.length} onClick={() => save('theme')}>Save theme</button>
        <span>{s.file}</span>
      </header>
      {err && <p className="ng-alert" role="alert">{err}</p>}
      {s.doc ? <Tab /> : <p className="ng-empty">Drop a .wmconfig.json, .wmlayouts.json or .wmtheme.json file here, or select Open file.</p>}
    </main>
  </div>;
}
```

```tsx
// file: src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/nobbie/tokens.css';
import './styles/nobbie/bundle.css';
import './app.css';
import App from './App';

document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
document.body.dataset.shell = 'noggin';
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
```

```css
/* file: src/app.css */
/* Layout only. Every colour, size and space comes from a NOBBIE --nb-* token. */
html, body, #root { height: 100%; margin: 0; }
.xo-app { display: grid; grid-template-columns: 9rem 1fr; height: 100%; background: var(--nb-bg-page); color: var(--nb-text-primary); font-family: var(--nb-font); }
.xo-rail { display: flex; flex-direction: column; gap: var(--nb-space-2); padding: var(--nb-space-4); border-right: 1px solid var(--nb-border-divider); }
.xo-app main { display: flex; flex-direction: column; min-width: 0; overflow: hidden; }
.xo-app header { padding: var(--nb-space-3) var(--nb-space-4); border-bottom: 1px solid var(--nb-border-divider); }
.xo-split { display: grid; grid-template-columns: 1fr 22rem; gap: var(--nb-space-5); padding: var(--nb-space-4); overflow: auto; flex: 1; }
.xo-split:has(> nav) { grid-template-columns: 16rem 1fr; }
.xo-pane { display: flex; flex-direction: column; gap: var(--nb-space-3); align-items: stretch; }
.xo-pane h2 { font-size: 1rem; margin: 0; }
.xo-field, .xo-row { display: flex; align-items: center; gap: var(--nb-space-2); }
.xo-field > span { flex: 1; min-width: 8rem; color: var(--nb-content-label); }
.xo-row { padding: var(--nb-space-1) 0; border-bottom: 1px solid var(--nb-border-row); }
.xo-row > :first-child { flex: 1; }
.xo-row[data-set] .xo-field > span { color: var(--nb-text-brand); }
.xo-board { position: relative; margin-top: var(--nb-space-4); touch-action: none; user-select: none; }
.xo-key { position: absolute; display: grid; place-items: center; box-sizing: border-box; font-size: 16px; cursor: grab; }
.xo-key small { position: absolute; top: 1px; right: 4px; font-size: 9px; opacity: 0.7; }
.xo-marker { position: absolute; background: var(--nb-brand); pointer-events: none; }
.xo-band { position: absolute; border: 1px solid var(--nb-brand); background: var(--nb-brand-tint); pointer-events: none; opacity: 0.5; }
```

### Scripts, tests and config

```js
// file: scripts/extract.mjs
// Turns docs/PLAN.md into files, so no agent retypes code or reads the whole plan.
//   1. Every fenced block whose first line is a "file: <path>" comment is written to <path>.
//   2. Every "### P<n>.<n>" section is written to docs/plan/<ID>.md with those blocks replaced by a pointer.
// Usage: node scripts/extract.mjs [--force]   (without --force, existing files are left alone)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const plan = readFileSync('docs/PLAN.md', 'utf8').replace(/\r\n/g, '\n'), force = process.argv.includes('--force');
const put = (p, text, always) => { if (!always && !force && existsSync(p)) return console.log('kept   ', p); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); console.log('wrote  ', p); };
const F = '`'.repeat(3);                                    // a code fence, spelt so this file can sit inside one
const BLOCK = new RegExp(`${F}[\\w-]*\\n((?:\\/\\/|#|\\/\\*) file: (\\S+)[^\\n]*\\n[\\s\\S]*?)${F}\\n`, 'g');
for (const [, body, path] of plan.matchAll(BLOCK)) put(path, body);
for (const part of plan.split(/^(?=### P\d+\.\d+ )/m).slice(1)) {
  const id = part.match(/^### (P\d+\.\d+)/)[1], end = part.search(/^##? /m);
  put(`docs/plan/${id}.md`, (end < 0 ? part : part.slice(0, end)).replace(BLOCK, (_, __, path) => `(code: ${path})\n`), true);
}
```

```js
// file: scripts/gen-schema.mjs
// Builds src/schema/settings.catalog.json and src/schema/theme.fields.json from the keyboard source.
// Usage: node scripts/gen-schema.mjs <path to a sparse checkout of goldstar-ti/wmkeyboard>
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2], pkg = 'java/com/wasimaster/wmkeyboard/core';
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.kt') ? [join(d, e.name)] : []));

// ---- settings: every DataStore key and its type; group and manual page come from ordered prefix rules
const RULES = [ // [key pattern, group, manual page under /reference/settings/]
  [/^(keyboard_theme|theme|themes|auto_theme|follow_wallpaper)/, 'Look', 'themes'],
  [/^(font|emoji_font|bold|label|hint|shift_hints)/, 'Look', 'fonts'],
  [/^(icon|key_popup|popup|board|color|colored|high_contrast|reduce|large|magnifier|braille)/, 'Look', 'appearance'],
  [/^(key_height|key_gap|number_row|keyboard_(width|scale|alignment)|split|one_hand|side|landscape|portrait|full_height|extend_edge|bottom)/, 'Layout', 'layout'],
  [/^(active_layout|enabled_layout|recent_layout|custom_layout|layout|language|languages|subtype|script|hw|hardware)/, 'Layout', 'languages'],
  [/^(rows|symbol|symbols|arrow|numpad|toolbar_height|strip|persistent|mode|modes|per_app)/, 'Layout', 'rows'],
  [/^(haptic|key_sound|feedback|key_repeat|long|hold|double|multitap|timing)/, 'Feel', 'keypress'],
  [/^(gesture|flick|swipe|space|spacebar|backspace|delete|cursor|trackpad|volume|glide|shift|enter|globe|comma)/, 'Feel', 'typing'],
  [/^(auto|autocorrect|suggestion|suggestions|smart|next|word|learn|learned|punctuation|capital|capitals|recase|spell|spelling|mistype|typed|undo|redo|revert|curly|compound)/, 'Text', 'typing'],
  [/^(dictionary|lexicon|vocab|imported|custom_dict|pinyin|phonetic|cjk|kana|mozc|rime|chewing|jyutping|hanja|bengali|burmese|vi|tt|khipro|transliteration|conjunct|numeral)/, 'Text', 'dictionaries'],
  [/^(emoji|kaomoji|sticker|dynsticker|gif|giphy|klipy|snippet|snippets|text|fancy)/, 'Text', 'emoji'],
  [/^(floating|summon)/, 'Tools', 'floating-button'],
  [/^selection/, 'Tools', 'selection-actions'],
  [/^(share|send)/, 'Tools', 'share-sheet'],
  [/^(extensions|addon)/, 'Tools', 'extensions'],
  [/^(clipboard|clip|voice|whisper|ai|translate|deepl|toolbar|toolbox|tool|tools|disabled_tools|notes|todo|calendar|calc|currency|weather|gallery|photo|camera|qr|ocr|doc|handwriting|launcher|music|media|lookup|wiki|search|kde|ha|octopus|paperless|files|contact|compass|moon|crypto|otp|pw|password)/, 'Tools', 'tools'],
  [/^data_saver/, 'Data', 'data-saver'],
  [/^(privacy|incognito|secure|location|permission)/, 'Data', 'privacy'],
  [/^(backup|export|cloud|sync)/, 'Data', 'backup'],
  [/^(stats|statistics|status|power|network|offline|download|provider|settings|onboarding|advanced|app|invite|self|new)/, 'Data', 'about'],
];
const seen = new Map();
for (const f of walk(join(src, 'core/settings/src/main')))
  for (const [, t, k] of readFileSync(f, 'utf8').matchAll(/\b(boolean|int|long|float|string|stringSet)PreferencesKey\("([a-z0-9_]+)"\)/g)) seen.set(k, t);
const catalog = [...seen].sort().map(([k, t]) => { const r = RULES.find(([re]) => re.test(k)); return { k, t, g: r?.[1] ?? 'Other', p: r?.[2] ?? '' }; });

// ---- theme fields: the constructor of `data class ThemeSpec` gives every field's exact Kotlin type
const kt = readFileSync(join(src, `core/theme/src/main/${pkg}/theme/ThemeSpec.kt`), 'utf8');
const enums = Object.fromEntries([...kt.matchAll(/enum class (\w+)[^{]*\{([^}]*)\}/g)].map(([, n, b]) => [n, b.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').split(';')[0].match(/\b[A-Z][A-Z0-9_]+\b/g) ?? []]));
const body = kt.slice(kt.indexOf('data class ThemeSpec('));
const GROUPS = [[/^(board|background|navigationBar|followWallpaper|wallpaper|frost|decals)/, 'Board'], [/^(popup|menu)/, 'Popups'], [/^(tool|oneHanded)/, 'Toolbar'], [/^(chip|card|suggestion|secondary|primary|divider|emoji|clipboard)/, 'Suggestions'], [/^(keyEffect|animation|touchBloom|glideTrail|gestureTrail|sound)/, 'Effects'], [/^(font|scriptFont|bold|hintFont)/, 'Fonts'], [/^(key|modifier|enter|pressed|action|hint|honeycomb|accent|side|numberRow|textureSlices)/, 'Keys']];
const AS = { keyEffect: 'KeyEffectKind', keyEffectColor: 'KeyEffectColorMode', keyTextureScale: 'KeyTextureScale' };   // strings that hold an enum name
const fields = [];
for (const [, k, type, opt] of body.slice(0, body.search(/\n\)/)).matchAll(/^\s+(?:@\w+(?:\([^)]*\))?\s+)*val (\w+): ([\w<>, ]+?)(\?)?(?: =|,)/gm)) {
  const opts = enums[AS[k] ?? type];
  const t = opts ? 'enum' : { Long: 'colour', Float: 'float', Int: 'int', Boolean: 'bool', String: 'text' }[type] ?? 'json';
  if (['id', 'variants', 'assets', 'keyOverrides'].includes(k) || /Base64$/.test(k)) continue;      // edited by dedicated panels
  fields.push({ k, t, g: GROUPS.find(([re]) => re.test(k))?.[1] ?? 'Other', ...(opts && { opts }), ...(opt && { nullable: true }) });
}

mkdirSync('src/schema', { recursive: true });
writeFileSync('src/schema/settings.catalog.json', JSON.stringify(catalog));
writeFileSync('src/schema/theme.fields.json', JSON.stringify(fields));
const tally = a => Object.entries(a.reduce((m, x) => ((m[x.g] = (m[x.g] ?? 0) + 1), m), {})).map(([g, n]) => `${g} ${n}`).join(', ');
console.log(`settings: ${catalog.length} (${tally(catalog)})\ntheme fields: ${fields.length} (${tally(fields)})`);
```

```js
// file: scripts/make-fixtures.mjs
// Builds small, non-personal fixtures in fixtures/public from the real exports in fixtures/private.
// Only layout structure, one theme without images and a short allowlist of settings are copied.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const dir = 'fixtures/private', find = ext => { const f = readdirSync(dir).find(n => n.endsWith(ext)); if (!f) throw new Error(`Put a ${ext} export in ${dir}`); return JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')); };
const cfg = find('.wmconfig.json'), bundle = find('.wmlayouts.json');
const SAFE = ['key_gap_scale', 'number_row_height', 'toolbar_height', 'theme_mode', 'haptic_style', 'board_corners', 'modes_enabled'];

const layout = bundle.layouts.find(l => l.id === 'builtin_qwerty') ?? bundle.layouts[0];
const mini = { ...layout, id: 'custom_1', name: 'Sample', basedOn: null, layers: { letters: layout.layers.letters, symbols: layout.layers.symbols } };
const src = cfg.sections.themes[0], theme = { ...src, id: 'custom_2', name: 'Sample theme', assets: {}, decals: [], variants: [], basedOn: null, keyEffectImages: [] };
for (const k in theme) if (/Base64$|^backgroundImage(Landscape)?$|^backgroundPhoto/.test(k)) theme[k] = null;
const settings = Object.fromEntries(SAFE.filter(k => cfg.sections.settings[k]).map(k => [k, cfg.sections.settings[k]]));
settings.keyboard_theme_id = { type: 'string', value: theme.id };
settings.custom_layouts = { type: 'string', value: JSON.stringify([mini]) };
const { sections, ...env } = cfg, { layouts, icons, ...benv } = bundle;

mkdirSync('fixtures/public', { recursive: true });
const out = (name, v) => { writeFileSync(`fixtures/public/${name}`, JSON.stringify(v)); console.log(name, JSON.stringify(v).length, 'bytes'); };
out('mini.wmconfig.json', { ...env, sections: { settings, themes: [theme], statistics: { totalChars: 0, big: 1.5 } } });   // statistics stands in for opaque sections
out('mini.wmlayouts.json', { ...benv, layouts: [mini], icons });
out('mini.wmtheme.json', theme);
```

```ts
// file: test/lib.test.ts
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diff, parse, serialise } from '../src/lib/io';
import { argb, css, hex } from '../src/lib/colour';
import { place, dropAt } from '../src/lib/geom';
import { duplicate, even, move, patch, remove } from '../src/lib/ops';
import { useStore } from '../src/lib/store';

// Real exports live in fixtures/private (git-ignored). Public fixtures always run.
const files = ['fixtures/public', 'fixtures/private'].filter(existsSync).flatMap(d => readdirSync(d).filter(f => f.endsWith('.json')).map(f => `${d}/${f}`));
const same = (a: string, b: string) => {
  const A = JSON.parse(a), B = JSON.parse(b);
  for (const x of [A, B]) { const c = x.sections?.settings?.custom_layouts; if (c) c.value = JSON.parse(c.value); }
  expect(B).toEqual(A);
  expect(Object.keys(B.sections ?? B)).toEqual(Object.keys(A.sections ?? A));
};

describe('round trip', () => {
  it.each(files)('%s re-saves with no value changes', f => {
    const text = readFileSync(f, 'utf8'), doc = parse(text);
    expect(text).not.toMatch(/[:\[,]\s*-?\d{17,}[,\]}]/);          // no integers beyond JS precision
    same(text, serialise(doc, doc.kind));
  });
});

describe('editing', () => {
  const f = files.find(x => x.includes('wmconfig')) ?? files.find(x => x.includes('wmlayouts'))!;
  it('moves, resizes, undoes and diffs', () => {
    const s = useStore.getState; s().open(parse(readFileSync(f, 'utf8')), f);
    const L = () => s().doc!.layouts[0].layers.letters, labels = () => L().rows.map(r => r.map(k => k.label).join(''));
    const before = labels(); let sel: string[] = [];
    s().edit(d => { sel = move(d.layouts[0].layers.letters, ['0:0', '0:1'], 1, 2); });
    expect(sel).toEqual(['1:2', '1:3']);
    expect(labels()[0]).toBe(before[0].slice(2));
    expect(labels()[1]).toBe(before[1].slice(0, 2) + before[0].slice(0, 2) + before[1].slice(2));
    s().edit(d => { const l = d.layouts[0].layers.letters; patch(l, sel, { width: 2 }); even(l, ['1:0', '1:2']); duplicate(l, ['1:0']); remove(l, ['2:0']); });
    expect(L().rows[1][0].width).toBe(1.5);
    expect(diff(s().base, s().doc).length).toBeGreaterThan(0);
    s().undo(); s().undo();
    expect(labels()).toEqual(before);
    expect(diff(s().base, s().doc)).toEqual([]);
    s().redo(); expect(labels()[0]).toBe(before[0].slice(2));
  });
  it('lays out and hit-tests', () => {
    const l = useStore.getState().doc!.layouts[0].layers.letters;
    const { rects, H } = place(l, { W: 412, keyH: 48, numH: 40, gap: 6, pad: 3 });
    expect(Math.max(...rects.map(k => k.x + k.w))).toBeLessThanOrEqual(412);
    expect(dropAt(rects, H, 0, 10)[1]).toBe(0);
    expect(dropAt(rects, H, 200, H + 20)[1]).toBe(0);
  });
  it('converts colours', () => {
    expect(hex(4279704615)).toBe('#171c27');
    expect(argb('#171c27')).toBe(4279704615);
    expect(css(4279704615)).toBe('rgb(23 28 39 / 1.000)');
  });
});
```

```ts
// file: vite.config.ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base must match the GitHub Pages path: https://goldstar-ti.github.io/xol/
export default defineConfig({ base: '/xol/', plugins: [react()] });
```

```text
# file: .gitignore
node_modules
dist
# Real exports hold personal data (learned words, tokens, location). Never commit them.
fixtures/private/
/*.wm*.json
*.wmstudio.json
```

```yaml
# file: .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency: pages
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run check
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
      - id: deploy
        uses: actions/deploy-pages@v4
```

## Assumptions and risks

| Item | Effect if wrong | Handling |
| --- | --- | --- |
| The S26 Ultra's height in dp is derived from its 500 dp width, not measured | The phone frame is slightly too tall or short. Key sizes are unaffected | PJ compares the frame with the phone at the Phase 2 gate and the orchestrator adjusts `DEVICES` |
| A2 to A4: key gap, side padding and the row width rule | Keys sit a few pixels off the phone | P0.2 replaces them with facts from the source |
| A single-layout `.wmlayout.json` has an unknown envelope | Opening one may fail | `parse()` accepts `{layout: {...}}`. PJ adds one real export and the round-trip test covers it |
| A restore may ignore or reset settings keys that are absent | **Clear** in the settings browser could mislead | P0.2 confirms the behaviour and P4.2 words the button to match |
| A value that should be an `Int` is saved as a decimal | The phone may reject the file | Settings carry their type. Theme fields carry `int` or `float` from the source. P2.2 does the same for key fields |
| The preview cannot match textures, particles and fonts exactly | PJ tunes against a wrong picture | Effects are labelled approximate. The phone is the final check at every gate |
| Personal data reaches the public repository | Tokens and learned words are published | `fixtures/private/` is git-ignored, P0.1 checks `git status` before the first commit, and directive 3 forbids quoting exports |
| The keyboard's formats change in a later version | Saved files stop importing | Unknown keys pass through untouched. `npm run gen` rebuilds both catalogues from a fresh checkout |

## What PJ does by hand

1. Clone `goldstar-ti/xol`. Save this plan, exported as Markdown, to `docs/PLAN.md`.
2. Copy the two NOBBIE stylesheets to `src/styles/nobbie/tokens.css` and `src/styles/nobbie/bundle.css`.
3. Copy the three exports into `fixtures/private/`. Any file names work if the endings stay `.wmconfig.json`, `.wmlayouts.json` and `.wmtheme.json`.
4. **Done: the repository's Pages source is set** to **GitHub Actions**.
5. **Done: the phone reports a minimum width of 500 dp, and the baseline code uses it**.
6. Optional: export one layout on its own from the layout editor and add it to `fixtures/private/`.
7. Paste the kickoff prompt into Claude Code in the repository folder, with Opus at medium effort.
8. After P0.1, look over `fixtures/public/` before the first push. It holds a QWERTY layout and the colours of one theme, with no images and no personal sections.
9. At each phase gate, run the gate check on the phone and reply with what passed and what did not.

## Kickoff prompt

Paste this into Claude Code, opened in the `xol` folder, with the model set to Opus at medium effort.

```text
You are the orchestrator for XOL, a static web editor for WM Keyboard exports.
You direct Sonnet subagents, one work package at a time. Optimise for the lowest
token spend, not speed.

The plan is docs/PLAN.md. It is long. Never read it whole.

1. Run this in bash to create the extract script from the plan, then run it:

   node -e 'const fs=require("fs"),F=String.fromCharCode(96).repeat(3),m=fs.readFileSync("docs/PLAN.md","utf8").replace(/\r\n/g,"\n").match(new RegExp(F+"js\\n(// file: scripts/extract.mjs[^]*?)"+F));fs.mkdirSync("scripts",{recursive:true});fs.writeFileSync("scripts/extract.mjs",m[1])'
   node scripts/extract.mjs

   This writes the baseline code and one file per work package to docs/plan/<ID>.md.

2. Run: grep -n '^## ' docs/PLAN.md
   Read only the two sections "Directives for every agent" and "Orchestrator
   loop", by line range. They are your rules. Follow every directive.

3. If docs/STATE.md does not exist, create it with one line: "XOL state ledger".
   Otherwise read it and resume at the first package that has no "done" line.

4. Work through the packages in the order the loop gives, starting with
   docs/plan/P0.1.md, which you run yourself with shell commands. Before P0.1,
   check that src/styles/nobbie/tokens.css, src/styles/nobbie/bundle.css and at
   least three files in fixtures/private/ exist. If any is missing, stop and ask
   me for it.

5. For every other package, start one fresh subagent with model "sonnet", using
   the brief template from the loop section. Do not paste plan text into the
   brief beyond the directives. The agent reads docs/plan/<ID>.md itself.

6. Never read, print or commit anything in fixtures/private/. Never read
   src/styles/nobbie/bundle.css or src/schema/*.json whole.

7. Stop at every phase gate. Push, write the gate checklist for me into
   docs/STATE.md, tell me what to test on the phone, and wait for my reply.

Start now with step 1.
```

## Sources

- [WM Keyboard fork](https://github.com/goldstar-ti/wmkeyboard)
- [XOL repository](https://github.com/goldstar-ti/xol)
- [File formats](https://wmkeyboard.pages.dev/reference/file-formats/)
- [Settings reference](https://wmkeyboard.pages.dev/reference/settings/)
- [NOBBIE design system](https://claude.ai/artifact/JHkSsW3R3TVGJSuKwvd7aU)
