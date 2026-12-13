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
| `docs/PLAN.md` | This plan. The single source for work packages |
| `docs/KICKOFF.md` | The prompt that starts a new orchestrator session |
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
2. Never open `docs/PLAN.md`, `src/styles/nobbie/bundle.css` (350 KB), `src/schema/*.json` (120 KB) or anything in `fixtures/private/`. To see a catalogue's shape, run `head -c 300` on it.
   Before using an `ng-*` class, read that component's whole block, not just the line its name is on: `grep -n '\.ng-<name>' src/styles/nobbie/bundle.css` then `sed -n '<line>,+20p'` on it. Looking up only the name hid two things that cost three packages' worth of broken layout. Every rule in the bundle is wrapped in `:is(body[data-shell="noggin"], …)`, which outweighs a one-class app rule, so an app override of a NOBBIE property silently loses unless `src/styles/index.css` puts the bundle in a lower cascade layer. And a component is laid out for the markup it documents: `.ng-alert` is a two-column grid for an icon, a title and a description, and `.ng-toolbar` is a page bar with its own padding, divider and background, not a plain row of buttons.
3. Never print, log, commit or quote the contents of a real export. It holds tokens, a location and learned words.
4. Write only the files your brief lists under **Own**. Report a needed change elsewhere. Do not make it.
5. Edit files in place with targeted edits. Do not rewrite a file to change a few lines.
6. Keep every source file under 150 lines. Split by responsibility before a file passes that.
7. Code is concise: no comments that restate code, no wrapper functions used once, no speculative options, no new dependency without approval.
8. Every colour, size and space is a `--wb-*` token. Controls use `wb-*` classes. Layout classes start with `xo-`.
9. Interface text follows NOBBIE's voice: sentence case, full sentences, Australian English, no em dashes, button labels start with a verb, an empty or error state ends with the next step.
10. Run `npm run check` before reporting. After two failed attempts, stop and report the last 30 lines of output.
11. Never read `docs/design/workbench/Workbench.html` or `Workbench.png`. Read only the reference files your package lists, and for a large region file only the lines it names.
12. The reference HTML uses inline styles because it is a drawing. A fixed value becomes a `wb-` or `xo-` class built from `--wb-*` tokens. Only a value computed at run time stays inline.
13. From P6.1 on, new code uses `--wb-*` tokens and `wb-*` classes. Do not add an `ng-*` class or a `--nb-*` token. P7.7 removes the rest.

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
6. Never guess how a value is stored. If `docs/SCHEMA.md` does not record a field's stored format (a JSON string's shape, an enum's names, a colour's encoding), do not write it: show it read-only, mark it "Not confirmed on the phone", and report it. A guessed shape saves values the phone ignores.

### Schema agent (Sonnet, P0.2 and P6.0 only)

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

Package order: P0.1, P0.2, P0.3, P1.1, P1.2, P1.3, P1.4, P2.1, P2.2, P2.3, P2.5, P2.6, P2.4, P2.7, P2.8, P2.9, P2.10, P2.11, P2.12, P2.13, P2.14,
P6.0, P6.1, P6.2, P6.3, P6.4, P6.5, P6.6, P6.7, P6.8, P7.1, P7.2, P7.3, P7.4, P7.5, P7.6, P7.7, P7.8, P7.9,
P4.1, P4.3, P5.1. Phases 6 and 7 run before Phase 4, P3.1 to P3.3 are replaced by P7.4 and P7.5, and P4.2 is replaced by P7.7. Packages whose middle number is not in the original plan were
added from PJ's feedback at a phase gate. P2.5 and P2.6 run before P2.4, out of numeric order,
because the live editor is clipped to a 240px strip and more interface built on that cascade
compounds the damage. P2.4 is still the last package of Phase 2 and still holds the gate. `docs/STATE.md` records which are done and is the
authority on the repository's state; this plan is the authority on what each package contains.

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
| Schema agent | Sonnet | P0.2, P6.0 |
| Reviewer | Sonnet | One pass at the end of Phases 2, 4, 6 and 7 (Phase 3 was replaced by P7.4 and P7.5) |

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

### P0.3 Canvas, layout name, save location

Run by a coding agent (Sonnet). The orchestrator commits.

Goal: the keyboard preview and the property panel are widgets on a canvas that PJ can drag and resize, and the arrangement is remembered per browser. A layout can be renamed. Saving asks where to put the file. The wordmark reads WMKS. The rail and the top toolbar (Open file, Undo, Redo, Save backup, Save layout, Save theme) stay where they are.

Read: `src/App.tsx`, `src/app.css`, `src/ui/LayoutEditor.tsx`, `src/ui/ThemeEditor.tsx`, `src/lib/io.ts`, `src/lib/store.ts`, `test/lib.test.ts`. In `src/ui/Keyboard.tsx` read only lines 23 to 30 (Props and the `pt` helper).

Own: `src/ui/Canvas.tsx` (new), `src/lib/canvas.ts` (new), `test/canvas.test.ts` (new), `src/app.css`, `src/App.tsx`, `src/ui/LayoutEditor.tsx`, `src/ui/ThemeEditor.tsx`, `src/lib/io.ts`, `test/lib.test.ts`, `index.html`.

Steps:

1. Tokens. Find the names you need, without opening the big files:
   `grep -oE -- '--nb-(bg|surface|border|radius|shadow|space)[a-z0-9-]*' src/styles/nobbie/tokens.css | sort -u`
   `grep -oE '\.ng-btn-[a-z]+' src/styles/nobbie/bundle.css | sort -u`
   Use only tokens that exist. Note which `ng-btn-*` variant is filled (primary or accent), for step 7.

2. Geometry helpers in `src/lib/canvas.ts` (pure, no React):
   - `type Box = { x: number; y: number; w: number; h: number }`.
   - `snap(n)` rounds to a multiple of 8.
   - `clamp(b, canvasW, min: {w, h})` keeps `w >= min.w`, `h >= min.h`, `x` in `[-(b.w - 64), canvasW - 64]` and `y >= 0`, so a title bar is always reachable.
   - `load(id)` and `store(id, boxes)` read and write `localStorage['wmks.canvas.' + id]` as JSON. `load` returns `null` on a missing or bad value, never throws.
   - `centred(canvasW, sizes: {w, h}[], gap)` returns boxes laid side by side, the group centred horizontally, top `y = gap`.
   Write `test/canvas.test.ts` with one case each: snap, clamp keeps the title bar reachable, clamp enforces the minimum, load and store round trip, load of bad JSON returns null, centred is symmetric.

3. Widgets in `src/ui/Canvas.tsx`:
   - `Canvas({ id, children })` is a `div.xo-canvas` (position relative, fills the space under the header, `overflow: auto`). It measures its own width with a `ResizeObserver`. It renders a small quiet **Reset arrangement** button in its top-right corner that clears storage and recentres.
   - `Widget({ id, title, w, h, minW, minH, children })` declares the widget's default size. The Canvas collects children's ids and default sizes. Initial boxes come from `load(id)`, else `centred(width, defaults, 24)`.
   - Each widget is `section.xo-widget` with absolute position from its box. It has a `header.xo-widget-bar` (title text, `cursor: grab`) and a `span.xo-grip` in the bottom-right corner (`cursor: nwse-resize`). Its body is `div.xo-widget-body` with `overflow: auto`.
   - Drag: `pointerdown` on the bar calls `setPointerCapture`; `pointermove` updates x and y; `pointerup` snaps, clamps and calls `store`. Resize works the same on the grip, changing w and h. A `pointerdown` anywhere on a widget raises it (z-order by last touched).
   - Pass the current box width to children through a render prop, `children: (box) => ReactNode`, or a small context. Choose one and use it for both widgets.
   - Keep the file under 150 lines. If it grows, move the pointer handlers into a `useDrag` hook in the same folder.

4. CSS in `src/app.css`:
   - `.xo-canvas` as above, with padding from a `--nb-space-*` token.
   - `.xo-widget`: surface background, 1px subtle border, `--nb-radius-card`, `--nb-shadow-raised`, `display: flex; flex-direction: column`.
   - `.xo-widget-bar`: padding, bottom divider, `user-select: none; touch-action: none`.
   - `.xo-grip`: a 12 px corner hit area, absolute bottom-right, `touch-action: none`.
   - `.xo-board`: add `outline: 1px solid var(--nb-border-strong); outline-offset: var(--nb-space-2); border-radius: var(--nb-radius-lg)`. Do not use `border`, because it would change the board's geometry.
   - Settings and Changes keep `.xo-split`: add `width: 100%; max-width: 80rem; margin-inline: auto; box-sizing: border-box` so inputs stop running the full window width. Check there is no horizontal scrollbar.

5. `LayoutEditor.tsx`: replace `div.xo-split` with `<Canvas id="layouts">` holding two widgets:
   - `preview`, titled with the layout name, default 820 × 560, minimum 360 × 260. It holds the existing toolbar (layout picker, layer buttons, orientation) and `<Keyboard>`. Set `zoom = (box.w - 2 * padding) / m.W` in place of the fixed `1.6` or `1`. `Keyboard` already divides pointer coordinates by `zoom`, so hit-testing needs no change.
   - `panel`, titled "Properties", default 340 × 560, minimum 260 × 200. It holds the existing `aside` contents.
   Do the same in `ThemeEditor.tsx` with `<Canvas id="themes">`.

6. Rename a layout. In `LayoutEditor.tsx`, when `s.sel` is empty the panel shows a "Layout" heading and a `label.xo-field` with `Name` and an `ng-input` bound to `layout.name`. On change, call `useStore().edit(d => { d.layouts.find(l => l.id === s.layoutId)!.name = v })` only when the trimmed value is not empty. If it is empty, show the input's error state and keep the old name. Then keep the existing "Select keys to edit them" hint below it. In `test/lib.test.ts` add one case: rename, check `serialise(doc, 'layouts', id)` contains the new name, undo, and the old name is back.

7. Selected state. In the rail in `App.tsx` and the layer buttons in `LayoutEditor.tsx`, the current item uses the filled variant from step 1, the rest `ng-btn-quiet`. Add `aria-current="page"` to the current tab and `aria-pressed` to the layer buttons. Today the current tab renders fainter than the others.

8. Save location. In `src/lib/io.ts`, replace `download(name, text)` with `async function saveFile(name: string, text: string)`:
   - If `'showSaveFilePicker' in window`, call it with `{ suggestedName: name, id: 'wmks', types: [{ description: 'WM Keyboard file', accept: { 'application/json': ['.json'] } }] }`, then `createWritable()`, `write(text)`, `close()`. Catch an `AbortError` (the user cancelled) and return quietly. Rethrow anything else.
   - Otherwise keep today's anchor download.
   - Declare the minimal `showSaveFilePicker` type in the same file. Add no dependency.
   - `fileName(base, ext)` replaces `[\\/:*?"<>|]` and whitespace runs with `-`.
   In `App.tsx` `save()`, suggest `<layout name>.wmlayouts.json` for Save layout, `<theme name>.wmtheme.json` for Save theme and `wmkeyboard-backup-<stamp()>.wmconfig.json` for Save backup. Await it and show any error in the existing `err` alert. The Ctrl+S shortcut uses the same path.

9. Wordmark. In `App.tsx` change the rail's `<strong>XOL</strong>` to `WMKS`, and in `index.html` change `<title>` to `WMKS`.

10. Run `npm run check`. Run `wc -l src/**/*.ts* src/*.tsx` and confirm every file is under 150 lines.

Accept:

- `npm run check` passes with the new canvas and rename tests.
- No file under `src` is over 150 lines.
- `npm run build` succeeds.

Orchestrator live check (not the agent's task): Playwright on `npm run preview` at 2560×1080 and 1280×800, with `fixtures/public/mini.wmconfig.json` only.
- The two widgets are centred on first load.
- Dragging and resizing work. After a resize the keyboard scales and a key click still selects that key.
- A reload keeps the arrangement, and Reset arrangement recentres.
- `.xo-board` has a solid outline.
- On Settings, `scrollWidth <= innerWidth`.
- The Name field renames the layout, and the change can be undone.
- With a stubbed `showSaveFilePicker`, the suggested name is `<layout>.wmlayouts.json`. Without it, the save falls back to a download.
- The rail reads WMKS, and the current tab has `aria-current`.

Bookkeeping: commit `P0.3 Canvas, layout name, save location`. Append the STATE line, mark the Phase 0 gate as passed (PJ imported a saved layout through Layout & size → Import a layout), and add `## Later` with "Customise the UI (PJ, 2026-12-11)". Push, watch the deploy, then stop for PJ's check.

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

### P1.2 Phase 1 fixes and shell polish

Added after the Phase 1 gate, from PJ's feedback on 11 December 2026. Resume, undo,
redo and revert all passed. The items below are what did not.

Goal: the change list is readable down to single changes, the resume bar goes away
when it should, versions are usable, and the shell stops showing browser defaults.

Read: `src/App.tsx`, `src/ui/Changes.tsx`, `src/lib/session.ts`, `src/ui/LayoutEditor.tsx`, `src/app.css`.

Own: `src/App.tsx`, `src/ui/Changes.tsx`, `src/lib/session.ts`, `src/ui/LayoutEditor.tsx`, `src/app.css`.

Steps:

1. Changes list, expandable groups. A group row shows its path, its count and **Revert**, as
   it does now. Selecting the row expands it to list the single changes under it, each with
   its path, its old value and its new value. PJ opened a layouts file, moved keys, and saw
   one row reading `layouts.5.layers` with 62 changes and no way to see them. Show the first
   200 of a group and a **Show more** button past that. Keep the group row's count and
   **Revert** working as they do now.
2. Resume bar. Opening a file or selecting **Discard** hides the bar for the rest of the
   session. PJ opened a file and the bar stayed. Opening a file also clears the saved session
   from IndexedDB, so the next autosave starts from the file that is now open and the stale
   session cannot come back.
3. Versions. PJ could not work out how to keep two named versions and switch between them, so
   treat this as a discoverability fault, not only a wiring one. **Keep version** is a real
   `ng-btn`. Each kept version is a row with its name, its time, a control that switches to it
   and **Delete**. The empty state says that there are no versions yet and that **Keep version**
   makes one.
4. Rail buttons. Show an icon alone, with the label as a `title` attribute and as an
   `aria-label`. Use `ng-icon-btn`, which NOBBIE already styles. There is no tooltip class in
   NOBBIE and `public/icons.svg` holds social icons only, so add the four UI icons you need to
   that file as `<symbol>` elements and reference them. Keep the WMKS wordmark above them.
5. Scrollbars. Style them from `--nb-*` tokens. NOBBIE ships `.ng-scroll` for this, at
   `src/styles/nobbie/bundle.css:4555`, so apply that class to the panes that scroll rather
   than writing new rules. Cover the canvas pane and the properties pane, both of which show a
   browser default scrollbar today.
6. Long-press characters field. The field keeps whatever was typed when the selection changes
   and after **Clear**, so it showed `##` on a key whose list had just been cleared. Hold no
   edit buffer across a change of selection: when the selection changes, or after **Replace**,
   **Add** or **Clear**, the field is empty and its placeholder shows the selected key's
   current characters. With several keys selected whose lists differ, the placeholder reads
   `Mixed`.

Accept: `npm run check` passes. Your report says which four icons you added to
`public/icons.svg`, which is a change request for a file outside **Own**.

### P1.3 Unsaved work guards

Added from PJ's feedback on 11 December 2026. Two paths discard unsaved work without asking.

Goal: work is never replaced without the chance to save it first.

Read: `src/App.tsx`, `src/ui/Changes.tsx`, `src/lib/store.ts`, `src/lib/session.ts`.

Own: `src/App.tsx`, `src/ui/Changes.tsx`, `src/lib/session.ts`, `src/ui/Confirm.tsx` (new).

Steps:

1. `Confirm.tsx`: a `dialog.ng-dialog` that takes a title, a message and the labels for its
   buttons, and reports which the person chose. It offers three ways out: save first,
   continue without saving, and cancel. Use it for both steps below rather than writing two
   dialogs.
2. Opening a file. When the document has unsaved changes, that is `past.length > 0`, opening
   a file asks first. Saving first runs the same save the toolbar runs for the document's own
   kind, then opens the new file. Cancel leaves the current document untouched and does not
   consume the chosen file.
3. Switching version. `restore` replaces the document and clears the undo history, so ask the
   same question before switching when there are changes since the last kept version. This
   closes the gap P1.2 recorded.
4. Word both prompts so the risk is plain, naming the file or version being left. Follow the
   NOBBIE voice: no contractions in a warning, and each button starts with a verb.

Accept: `npm run check` passes. Opening a file over unsaved changes, and switching version
over unsaved changes, each offer save, continue and cancel.

### P1.4 Header bar

Added from PJ's feedback on 11 December 2026, with his layout for the header.

Goal: the header reads as grouped tools rather than a row of words, and the file name is
both visible and editable.

Read: `src/App.tsx`, `src/app.css`, `src/ui/Field.tsx`, `src/ui/Confirm.tsx`, `src/lib/session.ts`, `src/lib/store.ts`.

Own: `src/App.tsx`, `src/ui/HeaderBar.tsx` (new), `src/ui/NameDialog.tsx` (new), `src/app.css`, `public/icons.svg`, `src/lib/session.ts`.

Steps:

1. Move the header out of `App.tsx` into `HeaderBar.tsx`, which takes the handlers it needs
   as props. `App.tsx` keeps the state and the file input.
2. Order, left to right: open file, open session, separator, undo, redo, separator, save
   backup, save layout, save theme, save session. Then the rest of the bar is free space, and
   right aligned at its end: the file name, a gap, the colour mode control. Save backup leads
   the save group and keeps `ng-btn-primary`: it writes the whole `.wmconfig.json`, which is
   the file PJ imports back onto the phone, so it is the most important control in the bar.
   This list first left it out, and the agent read the omission as an instruction to drop the
   button, which left the main save on Ctrl+S alone.
3. Icon only, each an `ng-icon-btn` with a `title` and an `aria-label`: open file, open
   session, undo, redo. Open file and open session take different icons. Save backup, save
   layout, save theme and save session keep their text labels. Add the icons to `public/icons.svg` as
   `<symbol>` elements, which is yours to write: that file now sits in Own, because the
   existing eleven symbols cover none of these and an unresolved `<use href>` draws nothing
   and throws nothing, so blank buttons would pass every check. Follow the shape of a symbol
   already in the file, and give each colour mode in step 6 an icon too.
4. Separators: a thin vertical rule from `--nb-border-divider`, as an `xo-sep` class, with
   `aria-hidden` since it carries no meaning for a screen reader.
5. File name: show it in the monospace family the tokens give, as an `xo-file` class. It is a
   button, not static text. Selecting it opens `NameDialog.tsx`, a `dialog.ng-dialog` with one
   field that renames the file for the next save. The rename changes the name used when
   saving, not the document, so it does not go through `store.edit` and is not undoable. The
   store already holds `file`, set by `open()`, so display it from there and have the dialog
   write it back with `s.set({ file })`; no change to `store.ts` is needed. Making the next
   save read it does need one, which is why `src/lib/session.ts` is in Own: `saveDoc` builds
   the name itself and ignores `file` today, taking the layout or theme name for those two
   kinds and a timestamp for a config. Keep those as the behaviour when the user has not
   renamed anything, since PJ relies on the current layout file names, and say in your report
   which kinds a rename now affects.
6. Colour mode: replace the combo box with a four way segmented control, icon only, for light,
   colourful light, dark and colourful dark. NOBBIE styles `ng-seg-btn` and `ng-seg-opt`, at
   `src/styles/nobbie/bundle.css:2143`, so use those rather than new classes. Each option keeps
   a `title` and an `aria-label`, and the chosen one carries `aria-pressed`. It still writes
   `data-theme` on `html` and still remembers the choice in `localStorage`.
7. At narrow widths the bar wraps rather than overflowing. Do not add a breakpoint for the
   phone, since XOL is a wide screen tool.

Accept: `npm run check` passes. Every icon only control has a `title` and an `aria-label`, and
the four colour modes still apply and persist. Every `<use href>` the bar renders names a
`<symbol>` that `public/icons.svg` actually holds: list the two sets side by side in your
report, since nothing in the check catches a missing one.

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

Own: `src/ui/LayoutEditor.tsx`, `src/ui/Inspector.tsx` (new), `src/ui/LayoutList.tsx` (new), `src/lib/ops.ts`, `src/schema/key.fields.ts` (new), `test/ops.test.ts` (new), `src/ui/NameBuilder.tsx` (new).

Steps:

1. Move the inspector markup out of `LayoutEditor.tsx` into `Inspector.tsx`.
2. In `key.fields.ts`, export a `Field[]` for the key fields in `SCHEMA.md`, with `int` or `float` set from the Kotlin types. Group them as Basics, Hints, Long press, Flick and Advanced.
3. Render those fields with `Field`. For a multi-selection, show a value only when every selected key agrees. Otherwise show the placeholder **Mixed**. A change applies to the whole selection through `ops.patch`.
4. Action editor: a select for `action.type`, plus the extra fields `SCHEMA.md` lists for that type.
5. Flick editor: one text field per direction found in `SCHEMA.md`, applied to the selection.
6. Add to `ops.ts`, each with a test: `insertKey(l, r, i)` which clones a neighbour and clears its label, `addRow(l)`, `swapRows(l, a, b)` and `setNumberRow(l, on)`.
7. `LayoutList.tsx`: duplicate a layout with the id `custom_<Date.now()>`, rename, delete, add a layer by copying another, delete a layer. Built-in and `asset_` layouts are read-only until duplicated.
8. Bulk long press: keep the three buttons. Add **Copy from key**, which copies the first selected key's list to the rest.
9. Name builder. `src/lib/names.ts` and `test/names.test.ts` already exist; use them as they are.
   - **New layout** and **Duplicate** name the layout with `buildName(layout, loadNameOpts(), doc.layouts.map(l => l.name))`.
   - The rename field has a dice button that makes a new name with the same call.
   - `NameBuilder.tsx` is a popover opened from `LayoutList.tsx`. It has a prefix input, a toggle chip for each of `PARTS` with up and down buttons to reorder the ones in use, separator and case selects, and a choice of 1 or 2 words. It shows a live preview of 3 names for the current layout. Every change is saved with `saveNameOpts`.

Layout creator additions, in the same package:

- Key palette: add `src/ui/Palette.tsx` to **Own**. It shows template keys (letter, space, shift, delete, enter, tab, emoji, arrows, spacer). Dragging one onto the canvas inserts a new key at the drop marker. Reuse `dropAt` from `geom.ts`, and give `Keyboard.tsx` one new prop, `onDropNew(r, i)`, as a change request to the orchestrator.
- `insertKey(l, r, i, template)` builds the key from the template with all 40 fields present, copied from a neighbour and then overridden.
- **New layout** in `LayoutList.tsx` starts from a copy of QWERTY or from one empty row.
- A dashed drop zone under the last row adds a row, using the `toR === rows.length` case that `ops.move` already handles.

Accept: `test/ops.test.ts` covers every function in `ops.ts`. `test/names.test.ts` passes. `npm run check` passes.

### P2.3 Rows and toolbar

Goal: the rows above the letters and the toolbar order are editable by drag.

Read: `src/ui/LayoutEditor.tsx`, `docs/SCHEMA.md` (Toolbar, and Geometry for the row heights),
`src/ui/Keyboard.tsx` for the pointer-event style step 1 follows, `src/ui/Field.tsx` and
`src/lib/types.ts` for the `Field` control step 3 uses, and `src/ui/SettingsBrowser.tsx` for how
a settings key is written through `store.edit`, which is not the same as a layout edit.

`Layer` is an `Obj` intersection, so a layer's `rowHeights` needs no change to `types.ts`.
SCHEMA.md also documents an arrow row whose order is reorderable in the same way as the toolbar.
That is deliberately not in this package: mention it in your report rather than building it.

Own: `src/ui/RowsEditor.tsx` (new), `src/ui/SortList.tsx` (new), `src/ui/LayoutEditor.tsx` (one tab added).

Steps:

1. `SortList.tsx`: a generic drag-to-reorder list on pointer events, in the same style as `Keyboard.tsx`, with a checkbox per item. No library.
2. Toolbar: parse `settings.toolbox_order.value` (comma separated) into a `SortList`. The checkbox reflects `disabled_tools`. Write both back through `store.edit`.
3. Number row: controls for the settings keys `SCHEMA.md` lists, using `Field`.
4. Row heights: edit a layer's `rowHeights` when present, and `number_row_height` and `toolbar_height`.
5. Show it as a **Rows and toolbar** `<Widget>` in `src/ui/LayoutEditor.tsx`, which is in Own,
   beside the widgets already there, and only when the document is a config. This step used to
   say "tab", which no longer has a referent: the layout editor is a canvas of widgets, and the
   only tabs in XOL are the four in `src/App.tsx`, which is not in Own.

Accept: reordering two tools changes only `toolbox_order` in the change list. `npm run check` passes.

### P2.4 Selection

Added from PJ's feedback on 11 December 2026. Today `Keyboard.tsx:35` treats shift, control
and command alike: each toggles one key. PJ wants shift to select a range and wants a
selection toolbar.

Goal: selecting many keys is quick with the mouse, the keyboard, or a toolbar, and shift
means range rather than toggle.

Read: `src/ui/Keyboard.tsx`, `src/lib/ops.ts`, `src/ui/Canvas.tsx`, `src/lib/geom.ts` for `place`
and `Rect`, which step 6 needs, and `docs/SCHEMA.md` (Keys).

Step 6 says to take the spans from `place`, but `place(l, m)` wants `Metrics`, which comes from
the settings and the theme, and `ops.ts` is pure layout operations with no geometry import. Do
not give `ops.ts` a dependency on `geom.ts` or on `Metrics`. `Keyboard.tsx` already holds the
laid out `rects` from its own `place` call, so pass those in: `between(l, a, b, mode, rects?)`,
with the mode defaulting to reading order so the one existing caller keeps working.

Own: `src/ui/Keyboard.tsx`, `src/ui/SelectBar.tsx` (new), `src/lib/ops.ts`, `test/ops.test.ts`, `test/ops.structure.test.ts`, `test/ops.select.test.ts` (new, for the rectangle and range tests if neither existing file has room), `src/ui/LayoutEditor.tsx`, `public/icons.svg`.

Depends on P2.1, which adds the canvas key handling and the focused key this package extends.

Steps:

1. Reading order, already built. P2.1 added `order(l)` and `between(l, a, b)` to `ops.ts`,
   both tested, so read them and build on them rather than writing them again: `order`
   returns every key address with the number row first when it has keys and then each row
   left to right, and `between` returns the addresses from `a` to `b` inclusive, whichever
   came first. Only the rectangle mode in step 6 is new. P2.2 split the ops tests, so row and
   key level cases live in `test/ops.test.ts` and structural ones in
   `test/ops.structure.test.ts`; both are near the 150 line limit, so put the rectangle tests
   in whichever file fits and split again if either passes the limit.
2. Anchor. `Keyboard.tsx` holds the address of the last key selected by a plain click or a
   control click. A range selection does not move the anchor, so shift clicking twice
   re-ranges from the same anchor rather than walking.
3. Click semantics. A plain click selects one key and sets the anchor. Control or command
   click toggles one key and sets the anchor, which is what shift does today. Shift click
   selects `between(anchor, clicked)` and leaves the anchor alone. With no anchor, shift
   click behaves as a plain click.
4. Keyboard. Space toggles the focused key. Shift with an arrow moves the focus and extends
   the range from the anchor, matching shift click. P2.1 adds the focus and the plain arrow
   keys, so build on what is there rather than replacing it.
5. `SelectBar.tsx`, its own widget rather than title bar icons, which PJ preferred once he saw
   how much it holds. Stack its controls vertically: icon only `ng-icon-btn` buttons for select
   all, select none and invert the selection; a toggle for whether a plain click adds to the
   selection or replaces it; and a two way choice between reading order and rectangle. Add any
   icons to `public/icons.svg` as `<symbol>` elements, which is yours to write: that file is
   in Own, and a missing symbol draws nothing and fails no check.
6. Rectangle mode. `between` takes the mode. In reading order it works as step 1 describes. As
   a rectangle it takes the keys whose horizontal span overlaps the span between the anchor and
   the clicked key, on every row between the two rows inclusive, and nothing outside those rows.
   Use the laid out rectangles from `place` in `geom.ts` for the spans, not the key indexes,
   because rows are ragged and a key's index does not say where it sits. Test both modes on a
   layer whose rows have different key counts.
7. Mount the widget yourself in `LayoutEditor.tsx`, which is in Own. `Canvas` discovers its
   widgets from its own children and keeps no registry, so it needs no change and stays out
   of Own: add a `<Widget id="select">` beside the existing three. Saved boxes beat computed
   home positions, so on a canvas PJ has already arranged the new widget can open under an
   existing one. Say in your report where it lands.

Accept: the ops tests cover `order` and `between` in both modes, including a backwards range
and a layer with a number row. `SelectBar` is mounted in `LayoutEditor.tsx` and every
`<use href>` it renders names a `<symbol>` that `public/icons.svg` holds. `npm run check`
passes.

### P2.5 Cascade and padding

Added from a review of the live site on 11 December 2026, which found the editor clipped to a
240px strip. Every rule in `bundle.css` is wrapped in `:is(body[data-shell="noggin"], …)`, so a
NOBBIE rule scores at least (0,2,1) against a one-class app rule at (0,1,0) and wins. `.ng-scroll`
sets `max-height: var(--h, 240px)`, `app.css` tries to undo it with `.xo-fill { max-height: none }`,
and loses. Verified in the checkout: `bundle.css:4556`, `app.css:37`.

Goal: an app rule beats a NOBBIE rule, one container owns padding, and components are used in the
markup they document.

Read: `src/app.css`, `src/main.tsx`, `src/App.tsx`, `src/ui/Canvas.tsx`, and for each `ng-*` class
you touch, its whole block in `bundle.css` per directive 2.

Own: `src/styles/index.css` (new), `src/app.css`, `src/main.tsx`, `src/App.tsx`,
`src/ui/Canvas.tsx`, `src/ui/HeaderBar.tsx`, `src/ui/Inspector.tsx`, `src/ui/LayoutEditor.tsx`,
`src/ui/LayoutList.tsx`, `src/ui/NameBuilder.tsx`, `src/ui/Palette.tsx`, `src/ui/Phone.tsx`,
`src/ui/RowsEditor.tsx`, `src/ui/ThemeEditor.tsx`.

Steps:

1. `src/styles/index.css` declares `@layer nobbie, app;` then imports `styles/nobbie/tokens.css`
   and `styles/nobbie/bundle.css` into `nobbie` and `app.css` into `app`. `main.tsx` imports only
   that file, in place of its three imports. An app rule then beats every NOBBIE rule whatever its
   specificity. The bundle holds only 2 `!important` declarations, so this is safe; check that
   neither is one you need to override, and report it if it is.
2. Set the bundle's showcase `body` padding to 0 from the app layer, so the app sits flush with
   the window. Do not edit `bundle.css`.
3. One padding rule: panels and cards pad themselves, layout groups do not. Add `xo-cluster`, a
   wrapping row with a gap and nothing else, and use it for the 10 places that use `ng-toolbar`
   as a plain row of buttons. `ng-toolbar` stays only on the real page bar in `HeaderBar.tsx`.
   `grep -rn 'ng-toolbar' src --include=*.tsx` lists them.
4. The resume notice in `App.tsx` uses `.ng-alert` without its slots, so the grid stretches
   Resume across the wide column and wraps Discard underneath. Put the message in a `<p>` and the
   two buttons in a group to its right, as the component documents.
5. `.xo-app header` at (0,1,1) also matches each panel's `<header className="xo-widget-bar">` at
   (0,1,0), so the widget bar's own padding never applies. Scope the header rule to the app's own
   bar so the two stop colliding.
6. Give panel titles and panel content one shared inset value rather than 12px and 24px.
7. The **Reset arrangement** button overlaps the title of the right-most panel. Keep it clear of
   the panels.

Accept: `npm run check` passes. Report, measured rather than assumed, the left edge of a panel
title, of plain panel content, of a button inside a cluster and of a borderless button's label:
they should share one inset. Say what the editor's height is against the window.

### P2.6 Override audit

Added with P2.5. Nothing in the loop checks that app CSS takes effect, so each of these bugs
passed review and the next was built on top of it.

Goal: a build fails when an app rule is overridden by another rule.

Read: `package.json`, `.github/workflows/deploy.yml`, `src/app.css`, `vite.config.ts`.

Own: `scripts/audit-css.mjs` (new), `package.json`, `.github/workflows/deploy.yml`,
`docs/AUDIT.md` (new).

Steps:

1. Try it without a new dependency first. `/usr/bin/google-chrome` exists in this container and
   on GitHub's `ubuntu-latest` runner, and `--headless --dump-dom` returns the DOM after scripts
   run, so a probe script that writes its findings into `document.title` can be read back. That is
   how P2.5 was verified, and `docs/STATE.md` records the method, including that the build must be
   served under a `/xol/` path because `vite.config.ts` sets that base. Only if Chrome turns out
   not to be on the runner, install `@playwright/test`, which is approved for that case; P5.1 needs
   it anyway for clicking and downloads, so nothing is wasted either way. Say in your report which
   route you took and why.
2. `audit-css.mjs` serves the built site, opens each of the four tabs, and reports every property
   an `app` layer rule tried to set and lost. Asking the browser which rule won needs
   `CSS.getMatchedStylesForNode` over the DevTools protocol, which `--dump-dom` cannot reach, so
   prefer the simpler equivalent: parse the declarations out of `app.css`, and for each one compare
   the element's computed value against the value the app rule asks for. A mismatch is an override.
   That needs only computed styles, and it names the `app.css` line by construction.
3. Allow deliberate overrides through a short list in `docs/AUDIT.md`, each with one line saying
   why. The audit fails on anything not in that list.
4. Add `scripts.audit` and run it in the deploy workflow after the build, installing a browser
   first only if the route you chose in step 1 needs one.
5. Open the page with a fixture from `fixtures/public/` so the audit needs no personal export.

Accept: `npm run audit` passes on the current build and names the file and line of any override
it finds. Introduce one deliberate clash, confirm the audit fails, remove it. Report the list of
allowed overrides.

### P2.7 Phase 2 review fixes

Added from the Phase 2 reviewer's findings. Each one is a defect that `npm run check` passed.

Goal: undo steps are whole edits, row heights stay with their rows, and the last static inline
styles and stale fields are gone.

Read: `src/lib/store.ts`, `src/lib/ops.ts`, `src/ui/SortList.tsx`, `src/ui/Field.tsx`,
`src/app.css`, `src/styles/nobbie/tokens.css` (grep it for size tokens, do not read it whole),
`test/session.test.ts` for how the store is driven in a test.

Own: `src/lib/store.ts`, `test/store.test.ts` (new), `src/lib/ops.ts`, `test/ops.rows.test.ts`
(new), `src/ui/SortList.tsx`, `src/ui/Field.tsx`, `src/app.css`.

Steps:

1. Coalesce undo. Every text, number and colour input calls `store.edit` on each change, so
   typing a name or dragging a colour pushes one undo entry per keystroke or per drag frame, and
   the 200 entry cap then discards real history. Fix it once in the store rather than in each
   panel: when an edit's redo patches are all `replace` operations on exactly the same paths as
   the previous entry's, and it arrives within a second of it, merge the two into one entry that
   keeps the earlier undo patches and the later redo patches. Anything else starts a new entry,
   and undo or redo in between always does. Test in `test/store.test.ts`: ten edits to one field
   undo in one step, edits to two different fields undo separately, and a pause longer than the
   window starts a new step (use fake timers).
2. Row heights follow rows. `rowHeights`, where a layer holds one number per row, must move with
   `swapRows`, lose the entry `tidy` drops with an empty row, and gain one for `addRow` copied
   from its neighbour. Leave it alone when it is not one number per row, as `setRowHeight`
   already does. Test each of the three in `test/ops.rows.test.ts`, since both existing ops test
   files are near the line limit.
3. `SortList.tsx` sets a constant outline and opacity inline through `skin()`. Mark the dragged
   and the target item with `data-drag="from"` and `data-drag="over"` and move the static values
   into `.xo-sortlist` rules in `app.css`, one line per rule, because `npm run audit` parses
   `app.css` line by line.
4. `Field.tsx` renders the `json` textarea with `defaultValue`, so after undo or redo it keeps
   showing the old text. Give it a `key` that changes with the value, or make it controlled with
   a local draft that commits on blur, whichever is shorter.
5. `.xo-phone-view` has `min-height: 8rem`. Use a `--nb-*` size token if `tokens.css` has one
   near that value; if it has none, leave it and say so.

Accept: `npm run check` passes with the new store and row tests asserting the behaviour above,
and `npm run build && npm run audit` passes.

### P2.8 Key field editors and fit modes

Added from PJ's Phase 2 gate feedback on 11 December 2026.

Goal: every one of a key's 40 fields can be edited in the inspector, and the phone preview can
fit either the keyboard or the whole phone to the pane.

Read: `src/schema/key.fields.ts`, `src/ui/Inspector.tsx`, `src/ui/Field.tsx`, `src/ui/Phone.tsx`,
`docs/SCHEMA.md` (Keys and Actions).

Own: `src/schema/key.fields.ts`, `src/ui/Inspector.tsx`, `src/ui/Phone.tsx`, `docs/SCHEMA.md`,
`test/fields.test.ts` (new).

Steps:

1. Seventeen key fields have no editor: `showOn`, `role`, `icon`, `iconHint`, `hint`, `hideHint`,
   `forceHint`, `bendsVowels`, `iconBesideLabel`, `repeatOnHold`, `kanaVariantWhileComposing`,
   `holdAction`, `holdAsLaidOut`, `clipboardAction`, `actionAlternates`, `actionAlternatesFirst`,
   `letters`. Their types are not yet in `docs/SCHEMA.md`. For these fields only, you may act as
   the schema agent: in the sparse checkout at `../wmkeyboard-src`, find each in
   `K/KeyboardLayout.kt` with `grep -n` and read only small `sed -n` ranges, never a whole file.
   Record each type, nullability, default and, for an enum, its values, as one line with its
   `file:line` under Keys in `docs/SCHEMA.md`. Do not copy source code.
2. Add each to `KEY_FIELDS` with the matching `Field` type: `bool` for flags, `enum` with its
   values for an enum, `text` or a nullable number for scalars, and `json` for actions and lists
   (`holdAction`, `clipboardAction`, `actionAlternates`, and `letters` if it is a list). Put them
   in the existing groups where they fit (hints with Hints, hold behaviour with Long press) and
   add an `Icons` group only if it holds three or more. If a type cannot be confirmed, use
   `json`, which round-trips anything, and say so in your report.
3. Guard it. `test/fields.test.ts` asserts that every key in `BLANK_KEY` is either in
   `KEY_FIELDS` or in a short list of fields the inspector edits with its own controls
   (`action`, `longPress`, `flick`), so a field can never silently lose its editor again.
4. Fit modes. `Phone.tsx` has one fit choice, "Fit to pane", which fits the keyboard's height. Make it
   two: "Fit keyboard", the current behaviour and still the default, and "Fit phone", which
   fits the whole frame, `dev.W` by `dev.H`, inside the pane. Keep the other zoom choices.

Accept: `npm run check` passes with the new guard test, every new field renders through `Field`
in the inspector, and the fit control offers both modes. `npm run build && npm run audit` passes.

### P2.9 Button variants, label alignment and overflow

Added from PJ's screenshot at the Phase 2 gate on 11 December 2026.

Root cause first. In NOBBIE a bare `.ng-btn` is a ghost: transparent border and background, so
only its label shows. The outlined button is `.ng-btn-quiet`, filled is `.ng-btn-primary`, and
`.ng-btn-danger` is the red outline. Agents read the bare class as the normal button, so most
actions in the panels (the key palette, New from QWERTY, New with one empty row, Duplicate,
Suggest name, Add layer, Add row) render as loose text beside outlined neighbours, and their
labels sit 15px in from everything else, because the ghost keeps its 14px padding and 1px border.

Goal: every button has a deliberate variant, a ghost button's label lines up with the text
around it, nothing overflows the page sideways, and the audit fails if any of these regress.

Read: `scripts/audit-css.mjs`, `docs/AUDIT.md`, `src/app.css`, `src/ui/LayoutList.tsx`,
`src/ui/NameBuilder.tsx`, `src/ui/Palette.tsx`, `src/ui/HeaderBar.tsx`, `src/ui/Canvas.tsx`,
and the `.ng-btn` block of the bundle (`grep -n '^\.ng-btn' src/styles/nobbie/bundle.css`, then
`sed -n` over the block, as directive 2 says). To find every button: `grep -rn 'ng-btn' src/ui src/App.tsx`.

Own: `src/app.css`, `docs/AUDIT.md`, `scripts/audit-css.mjs`, `scripts/audit-layout.mjs` (new,
if the audit would otherwise pass 150 lines), and every file under `src/ui/` plus `src/App.tsx`,
for `className` changes on buttons only, except the layout fixes in step 4.

Steps:

1. Variants. Every `.ng-btn` gets a variant class. Actions in panels and widgets use
   `ng-btn-quiet`, destructive ones keep `ng-btn-danger`, and the one main action keeps
   `ng-btn-primary`. A ghost (bare `ng-btn`) is allowed only in the header bar's save group,
   where it is the toolbar idiom beside the primary Save backup. Do not change labels or
   behaviour.
2. Ghost alignment. A ghost button whose box starts at its container's content edge must have
   its label at that edge instead, with its hover fill reaching into the gutter. Do it with one
   rule in `app.css` that pulls such a button out by its own inline padding plus border, using
   the values from the `.ng-btn` and `.ng-btn-sm` blocks; do not hard-code a pixel value the
   bundle does not already set.
3. Overflow. At PJ's width the header's colour mode segment and the Reset arrangement button run
   off the right edge, so something is wider than the viewport, most likely a `1fr` grid track
   whose minimum is its content. Find the widest element with the browser, fix the cause, and
   check at 1280 and 1920 wide.
4. Layouts widget. `NameBuilder` sits inside the same cluster as the two New buttons, so on a
   wide widget the buttons float beside the builder. Give it its own block below them. In the
   add layer row the name input collapses to a small square; give it the room it needs.
5. Guard all three in the audit, which already runs every fixture on every tab: fail if any
   `.ng-btn` has no variant outside the allowance in `docs/AUDIT.md`; fail if a ghost button at
   its container's content edge has its label more than 1px off that edge (measure the label
   with a `Range` over its text); and fail if `document.documentElement.scrollWidth` exceeds
   `clientWidth`. Run the probe at 1280 and at 1920 wide.

Accept: `npm run check`, `npm run build` and `npm run audit` pass. Confirm each new guard
fails by breaking it once (a bare button in a panel, the alignment rule removed, a wide element),
then restore. Report what was overflowing and why.

### P2.10 Preview flicker

Added from PJ's report on 11 December 2026: the phone preview flickers fast in Fit keyboard and
Fit width, and stops when the widget is made larger.

Cause, as the orchestrator reads it: a resize feedback loop. `Phone.tsx` sizes the frame to
exactly the room it measured, `room.w / dev.W`, but P2.9 made `.xo-phone` `content-box`, so its
1px border now makes the frame 2px wider than the room. That overflows `.xo-phone-view`, a
scrollbar appears, the ResizeObserver sees a smaller room, the zoom shrinks, the scrollbar goes,
the room grows again, and so on every frame. Fit width can loop on its own too, since a tall
keyboard needs a vertical scrollbar, which takes width, which shrinks the zoom and the height.
Confirm this in the browser before fixing it.

Goal: every zoom mode settles, and the audit fails if any mode does not.

Read: `src/ui/Phone.tsx`, `src/app.css`, `scripts/audit-css.mjs`, `scripts/audit-layout.mjs`.

Own: `src/ui/Phone.tsx`, `src/app.css`, `scripts/audit-css.mjs`, `scripts/audit-layout.mjs`.

Steps:

1. Make the fit include the frame's border, read from its computed style rather than a constant.
2. Make the room independent of scrollbars: `scrollbar-gutter: stable` on `.xo-phone-view`, so a
   scrollbar appearing cannot change the width the fit was computed from.
3. Guard it. On the Layouts tab, select each zoom mode in turn, wait, then sample the frame's
   size several times over half a second. Fail if it changes. Do it at both audit widths, and
   with the preview widget at its saved size and at its minimum size, since PJ saw it only in
   a small widget.

Accept: `npm run check`, `npm run build` and `npm run audit` pass. Revert step 1 and step 2
once each and confirm the guard fails on the loop, then restore.

### P2.11 Spacing contract and control sizes

Added from PJ's screenshots on 11 December 2026. Vertical spacing differs from panel to panel,
rows in one list are different heights, and buttons in one group are different widths.

Root cause, as the orchestrator reads `src/app.css` (confirm each in the browser):

- There is no spacing contract, so vertical space depends on which container an agent picked:
  `.xo-pane` and `.xo-widget-body` gap 12px, `.xo-block` 8px, `.xo-row` 4px padding plus a
  border, and `.ng-menu`, which `NameBuilder` borrows as an inline box, adds nothing at all,
  which is why Separator, Case and Words sit nearly touching. `.ng-menu` is a dropdown menu
  component, used here outside its documented markup, the same mistake as `.ng-alert` in P2.5.
- A row's height is its tallest child's. Inputs and selects are 36px (`--nb-control-h`), small
  buttons 32px, a checkbox or text about 20px, so one list holds rows of three heights: compare
  "Number row" with "Row 1" in Properties, or the Name options rows with Separator below them.
- Controls mix the regular and the small size inside one widget.
- Button width follows label length, so Move up and Move down, or the Delete layer buttons,
  differ.

Goal: one written spacing and sizing contract, applied everywhere, with the audit enforcing it.

Read: `src/app.css`, `docs/AUDIT.md`, `scripts/audit-css.mjs`, `scripts/audit-layout.mjs`,
`src/ui/NameBuilder.tsx`, `src/ui/Inspector.tsx`, `src/ui/LayoutList.tsx`, and the bundle's
`.ng-btn`, `.ng-input`, `.ng-select` and `.ng-menu` blocks per directive 2. To find every row
and stack: `grep -rn 'xo-row\|xo-field\|xo-block\|xo-pane\|ng-menu' src/ui src/App.tsx`.

Own: `src/app.css`, `docs/AUDIT.md`, `scripts/audit-css.mjs`, `scripts/audit-layout.mjs`, and
every file under `src/ui/` plus `src/App.tsx`, for class names, wrapper elements and button
labels only.

Steps:

1. Write the contract into `docs/AUDIT.md` in ten lines or fewer. It should say: vertical space
   comes only from a stack's `gap`, never from a child's margin; a stack spaces separate groups
   by one token and items within a group by a smaller one; a list (rows with dividers) has no
   gap and each row owns its padding; every row in a list is at least one control height plus
   its padding, so a text-only row matches a row of buttons; every control inside a widget is
   one height; and buttons that are alternatives to each other share one width.
2. Apply it in `app.css` with as few classes as possible, preferring to fix `.xo-pane`,
   `.xo-block`, `.xo-row` and `.xo-field` over adding new ones. One control height inside
   widgets: if NOBBIE has no small input or select, set the size through the token the bundle
   reads rather than a raw pixel value. Add one `xo-` class for an equal-width button group
   (a grid of equal columns) and use it for each set of alternatives: Move up with Move down,
   Replace, Add and Clear, Up with Down, and the like.
3. Replace `.ng-menu` in `NameBuilder` with the app's own stack.
4. Shorten a list's repeated action to its verb when the row already names the object, and
   keep the full name in `aria-label`: "Delete" in the Layers list, with
   `aria-label="Delete layer symbols"`.
5. Guard it in the audit, on every fixture and tab at both widths: fail if a stack's child has a
   vertical margin, if rows that share a list differ in height, if buttons in one equal-width
   group differ in width, or if a widget holds controls of more than one height.

Accept: `npm run check`, `npm run build` and `npm run audit` pass. Break each guard once and
confirm it fails, then restore. Report the contract as written and any place that could not
meet it.

### P2.12 Icons and drag cards

Added from PJ's request on 11 December 2026: use icons where text buttons are not needed, and
drag cards instead of Move up and Move down. Runs after P2.11, so every change meets its
contract.

Goal: reordering is by dragging a card by its handle, with the keyboard as a fallback, and
buttons whose meaning an icon carries unambiguously become icon only.

Read: `src/ui/SortList.tsx`, `src/ui/Inspector.tsx`, `src/ui/NameBuilder.tsx`,
`src/ui/LayoutList.tsx`, `src/ui/Phone.tsx`, `src/lib/ops.ts` (rows), `public/icons.svg` (ids
only: `grep -o 'symbol id="[^"]*"' public/icons.svg`), `docs/AUDIT.md`, `src/app.css`.

Own: `src/ui/SortList.tsx`, `src/ui/Inspector.tsx`, `src/ui/NameBuilder.tsx`,
`src/ui/LayoutList.tsx`, `src/ui/Phone.tsx`, `src/ui/Changes.tsx`, `src/lib/ops.ts`,
`test/ops.rows.test.ts`, `public/icons.svg`, `src/app.css`.

Steps:

1. `SortList` already drags by a handle with arrow key moves, for the toolbar order. Make its
   checkbox optional, give the handle a grip icon, and use it for the rows in Properties (with
   an `ops.moveRow(l, from, to)` that carries `rowHeights` along, tested) and for the name
   parts in `NameBuilder`. Remove the Move up, Move down, Up and Down buttons it replaces.
2. Icon only, each with `title` and `aria-label` saying the full action: Narrower and Wider,
   Delete in the Layers list (a bin), Duplicate (a copy icon), Suggest name (a die), Show
   landscape or portrait (a rotate icon), Revert in the change list. Add each `<symbol>` to
   `public/icons.svg` in the style of the existing ones; a missing symbol draws nothing.
3. Keep text where an icon would be a guess: the zoom choices, New from QWERTY, New with one
   empty row, Name options, Replace, Add and Clear, and the save group. Say in your report any
   other button you considered and why it kept its text.

Accept: `npm run check`, `npm run build` and `npm run audit` pass. Every `<use href>` names a
symbol in `public/icons.svg`, every icon-only button has an `aria-label`, and the rows and name
parts reorder by drag and by arrow keys.

### P2.13 Row selection and segment width

Added from PJ's request on 11 December 2026, as a later package.

Goal: the Select widget can act on one row, and its segmented toggle keeps its size.

Read: `src/ui/SelectBar.tsx`, `src/ui/Icon.tsx`, `src/ui/LayoutEditor.tsx`, `src/lib/ops.ts`
(`order`, `between`), `src/app.css`, and the "Spacing contract" section of `docs/AUDIT.md`.

Own: `src/ui/SelectBar.tsx`, `src/ui/LayoutEditor.tsx`, `src/lib/ops.ts`, `test/ops.select.test.ts`,
`public/icons.svg`, `src/app.css`.

Steps:

1. Row scope. Add select all, select none and invert for one row: the row of the last selected
   key, `sel.at(-1)`, so it needs no extra picker and no change to `Keyboard.tsx`, whose focused
   key is internal state. With nothing selected the row actions are disabled, and their
   `title` says to select a key first. Put the row addresses behind an ops helper,
   `rowOf(l, a)`, with tests including the number row.
2. Add to selection on one row: with the add toggle on, a row action unions with the current
   selection rather than replacing it, matching how a shift range behaves.
3. Clamp the reading order or rectangle segment so resizing the widget does not stretch its
   last option: the segment sizes to its content and does not fill the widget's width.

Accept: `npm run check`, `npm run build` and `npm run audit` pass, `rowOf` is exercised by
assertions, the row actions are rendered in the mounted Select widget, and every new icon names
a symbol in `public/icons.svg`.

### P2.14 Phase 2 review fixes, second pass

Added from the Phase 2 reviewer's findings over P2.8 to P2.13 (`d1082c4..66ef1f3`), on
12 December 2026.

Goal: the audit cannot pass by checking nothing, every file is under 150 lines, and the
interface text follows the voice rules.

Read: `scripts/audit-css.mjs`, `scripts/audit-layout.mjs`, `scripts/audit-spacing.mjs`,
`src/ui/LayoutList.tsx`, `src/ui/SelectBar.tsx`, and the import lines of `src/ui/HeaderBar.tsx`
and `src/ui/Inspector.tsx`.

Own: `scripts/audit-css.mjs`, `scripts/audit-chrome.mjs` (new), `scripts/audit-layout.mjs`,
`scripts/audit-spacing.mjs`, `src/ui/LayoutList.tsx`, `src/ui/SelectBar.tsx`,
`src/ui/HeaderBar.tsx`, `src/ui/Inspector.tsx`.

Steps:

1. `scripts/audit-css.mjs` is 157 lines. Move the Chrome driving (`probeAt` and the DevTools
   protocol code it uses) into `scripts/audit-chrome.mjs`, so both files are under 150 lines.
   Behaviour does not change.
2. No vacuous sweeps. The probe's key loop stops at `if (!el) break;`, and the Name options
   step is skipped when its button is missing, so a fixture or selector change silently drops
   the Inspector and dialog sweeps. Record a layout failure when fewer than two keys could be
   selected or the Name options button is not found.
3. Each check in `scripts/audit-spacing.mjs` (stack margins, equal rows, `.xo-equal` widths,
   control heights) and the layout guards (`settleCheck` samples, variant and ghost checks)
   count what they examined. The audit fails, naming the check, when any check's total across
   all fixtures and widths is zero.
4. The unmatched selector count takes `Math.max` across widths, which counts a selector as
   unmatched if it misses at either width. A selector is matched if it matches at any width:
   count those that match at no width.
5. Button labels start with a verb: "New from QWERTY" becomes "Create from QWERTY", "New empty
   layout" becomes "Create empty layout", and the QWERTY button's disabled `title` says
   "Use Create empty layout to start with one empty row instead."
6. Tidy: drop the needless braces on the `Icon id={'…'}` props in `SelectBar.tsx`, and put the
   `Icon` import in `HeaderBar.tsx` and `Inspector.tsx` in order with the other imports.

Not taken: `moveRow` and `swapRows` leave `rowHeights` alone when it holds `rows.length - 1`
numbers, which only exists mid-edit before `tidy`; the raw `14px + 1px` ghost inset and the
`6rem` input minimum are recorded gaps with no matching token, and P7.7 removes the `ng-*`
rules they belong to; the 0.2 zoom floor is below anything a widget's minimum size allows.

Accept: `npm run check`, `npm run build` and `npm run audit` pass; every changed file is under
150 lines; each new zero-sample guard fails when its selector is broken once (say which you
broke and the message it gave).

## Phase 3: theme editor

Gate for PJ: restyle a theme with a gradient, per-key colours, a photo background and a decal. Save it, import it on the phone and compare.

### P3.1 Theme controls

Replaced on 12 December 2026 by P7.4 and P7.5. Not in the package order; do not dispatch.

Goal: every theme field has a fitting control, and themes can be managed.

Read: `src/ui/ThemeEditor.tsx`, `src/ui/Field.tsx`, `src/lib/colour.ts`.

Own: `src/ui/ThemeEditor.tsx`, `src/ui/Field.tsx`, `src/ui/Gradient.tsx` (new), `src/ui/ThemeList.tsx` (new), `test/colour.test.ts` (new), `src/lib/colour.ts`.

Steps:

1. Colour control in `Field.tsx`: add a hex text input beside the swatch that accepts `#RRGGBB` and `#AARRGGBB`, and show the opacity as a percentage. `src/lib/colour.ts` is in Own because this needs it: `argb()` parses six digits only and `hex()` emits six, so eight digit input cannot round trip today. Extend both and keep the existing six digit callers working.
2. Add a `gradient` field type. `Gradient.tsx` edits `{colors, type, angleDeg}`: a list of colour stops with add and remove, a type select and an angle slider. In `ThemeEditor.tsx`, map `boardGradient` and `keyGradient` to it instead of `json`.
3. Per-key styles: replace the three fixed override fields with every field a `keyOverrides` entry holds. Read the field names from an existing entry in `fixtures/public/mini.wmtheme.json`, or from `KeyOverride` in `SCHEMA.md`. Add **Clear overrides** for the selection.
4. `ThemeList.tsx`: duplicate a theme with the id `custom_<Date.now()>`, rename, delete, and **Use on phone**, which sets `settings.keyboard_theme_id` when the document is a config.
5. Add a search box that filters fields across all groups by name.
6. Mark a field whose value differs from `base` with the `data-set` attribute, as the settings rows do.

Accept: `test/colour.test.ts` covers hex parsing with and without alpha. `npm run check` passes.

### P3.2 Images and decals

Replaced on 12 December 2026 by P7.4 and P7.5. Not in the package order; do not dispatch.

Goal: backgrounds, textures and decals can be added, replaced and removed, and the preview shows them.

Read: `src/ui/ThemeEditor.tsx`, `src/ui/Keyboard.tsx`.

Own: `src/ui/ThemeImages.tsx` (new), `src/ui/Keyboard.tsx`, `src/ui/ThemeEditor.tsx` (one group added), `src/lib/image.ts` (new), `src/ui/shapes.ts`.

`Keyboard.tsx` is 78 lines and `shapes.ts` 65, and this package plus P3.3 both add drawing to
`Keyboard.tsx`, which would carry it past the 150 line limit. Put the background, texture and
decal styles in `shapes.ts` beside `skin` and `boardSkin`, and keep `Keyboard.tsx` to the
elements that use them.

Steps:

1. `image.ts`: `toBase64(file)` returns base64 with no `data:` prefix, and `toUrl(b64)` returns a `data:image/png;base64,` URL. Add `shrink(file, maxPx)`, which redraws through a canvas when either side exceeds `maxPx`.
2. Slots: the board background (`backgroundImageBase64`, `backgroundImageLandscapeBase64`) and the `assets` map (`keyTexture`, `keyTextureModifier`, `keyTextureEnter`, `keyTextureSpace`, `keyTexturePressed`, `popupTexture`). Each slot shows a thumbnail, **Replace** and **Remove**.
3. Decals: list `theme.decals`. Each has a thumbnail from `assets["decal:<id>"]` and fields for `x`, `y`, `scale`, `rotationDeg` and `opacity`. **Add decal** creates the list entry and the asset together. **Remove** deletes both.
4. Warn when one image is over 500 KB of base64 and when the theme is over 2 MB in total. Offer **Shrink** at 1,024 px.
5. `Keyboard.tsx`: draw the board background with `backgroundImageOpacity`, `backgroundImageBlur` and `backgroundImageBrightness`. Draw key textures as `background-image`. Draw decals as absolutely positioned images, with `x` and `y` as fractions of the board.

Accept: adding and then removing a decal leaves the change list empty. `npm run check` passes.

### P3.3 Effects

Replaced on 12 December 2026 by P7.4 and P7.5. Not in the package order; do not dispatch.

Goal: key press effects and animations are editable with an honest preview.

Read: `src/ui/ThemeEditor.tsx`, `src/ui/Keyboard.tsx`, `src/app.css`.

Own: `src/ui/Effects.tsx` (new), `src/ui/Keyboard.tsx`, `src/app.css`.

P3.2 will already have grown `Keyboard.tsx`, so check its length first and keep the burst and
the pressed state in `Effects.tsx` and `app.css` rather than adding them to the renderer.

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

Replaced on 12 December 2026 by P7.7. Not in the package order; do not dispatch.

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

Rewritten on 13 December 2026 for the Workbench: the tab became the rail's Your data card (`regions/rail.html`), and NOBBIE's `ng-dialog` and `ng-pill` are gone.

Goal: the personal sections of a backup are visible read-only, hidden by default, and editable only after an explicit unlock.

Read: `src/lib/io.ts`, `src/lib/types.ts`, `src/lib/session.ts`, `src/ui/Rail.tsx` (`YourData`), `src/ui/registry.tsx`, `src/ui/SettingsBrowser.tsx`, `src/ui/SettingRow.tsx`, `src/ui/Confirm.tsx`, `src/ui/wb.tsx`, `src/ui/Gallery.tsx`, the "Your data" card in `docs/design/workbench/regions/rail.html` (strip tags with a one-line script; do not read the file raw).

Own: `src/ui/DataViewer.tsx` (new), `src/ui/JsonTree.tsx` (new), `src/lib/personal.ts` (new), `src/lib/io.ts`, `src/lib/types.ts`, `src/lib/session.ts`, `src/ui/Rail.tsx`, `src/ui/registry.tsx`, `src/ui/SettingsBrowser.tsx`, `src/ui/SettingRow.tsx`, `src/ui/Gallery.tsx`, one new app-layer CSS file if one is needed (imported in `src/styles/index.css`), `test/data.test.ts` (new).

Steps:

1. The Your data card lists every section held in `opaque` (dictionary, snippets, wordlists, addons, statistics, vocab, swipe) with its size and entry count, as the reference draws it, after the three it lists today.
2. `personal.ts` is a small zustand store, never persisted: `show` (the **Show personal data** switch, off by default, in the Your data card) and the set of unlocked sections. Off: section names, sizes and counts only. On: selecting a section opens it in a new registry card, **Personal data** (`data-viewer`, group Panels, hidden until a section is chosen, placed by `pack`), which shows the section in `JsonTree`, read-only.
3. `JsonTree.tsx` renders a node's children only when it is expanded, 200 at a time with **Show more**. The `vocab` section is 5.6 MB and must not render whole.
4. Mask any value whose key matches the `SECRET` pattern even when data is shown. Each masked value has its own **Reveal** button with an `aria-label`.
5. The viewer has an **Allow editing** switch per section, off by default. Turning it on asks through `Confirm` (two buttons, `wb-dialog`), with no contractions in the warning.
6. Unlocking moves that section from `opaque` into a new `doc.extra[section]`, so edits go through `store.edit` and are undoable. Add `extra: Record<string, any>` to `Doc`. `serialise` takes a section from `doc.extra` first, then from `opaque`, keeping the original key order. `snapshot` and `resume` in `session.ts` carry `extra`.
7. When unlocked, `JsonTree` edits a primitive in place and keeps its type: a number stays a number, and an integer stays an integer. It can delete an entry. It cannot change structure.
8. Settings: replace the rule that hides `SECRET` settings with masked, read-only rows that follow the same switch; the command bar still never finds them.
9. A read-only section shows a `wb-tag` that says **Read-only**; an unlocked one says **Editable**.

Accept: `test/data.test.ts` proves that a config saved with every section locked is value-equal to the original, that unlocking one section and changing one value changes only that path, and that a masked value never appears in the rendered tree until revealed. `npm run check`, `npm run build` and `npm run audit` pass, and the audit opens the viewer with a public fixture so its classes are covered.

## Phase 5: release

Gate for PJ: the hosted URL passes the full flow on a second computer.

### P5.1 Smoke test and README

Goal: one end-to-end test guards the main flow, and the repository explains itself.

Read: `src/App.tsx`, `test/lib.test.ts`.

Own: `e2e/smoke.spec.ts` (new), `playwright.config.ts` (new), `README.md`, `docs/UAT.md` (new), `.github/workflows/deploy.yml`.

Steps:

1. `npm install -D @playwright/test`, which is approved here, so directive 7 does not require
   you to ask for it. The test starts `vite preview`, opens `fixtures/public/mini.wmconfig.json` through the file input, drags the first key to the second row, checks the first row lost a key, presses Ctrl+Z and checks it returned.
2. Add a second test that saves the backup and asserts the download parses as JSON with `format: "wmkeyboard-config"`.
3. Add `scripts.e2e` to `package.json` and run it in the workflow after the build, with `npx playwright install --with-deps chromium` before it.
4. `README.md`: what XOL is, the hosted URL, how to export files from the phone and import them again, the privacy note about `fixtures/private/`, and the three npm scripts. 60 lines at most.

5. `docs/UAT.md`: the checklist PJ runs on the hosted page before release. Start it from the
   items parked under "Final UAT" in `docs/STATE.md`, which is added to Read for this step only.

Accept: `npm run check` and `npm run e2e` pass locally and in the workflow.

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

Own: `src/styles/wb-tokens.css` (new), `src/styles/wb-controls.css` (new), `src/styles/wb-widgets.css` (new), `src/styles/index.css`, `index.html`, `src/ui/wb.tsx` (new), `src/ui/Gallery.tsx` (new), `src/main.tsx`, `public/icons.svg`, `scripts/audit-css.mjs`, `scripts/audit-chrome.mjs`.

Steps:

1. Copy `docs/design/workbench/tokens.css` to `src/styles/wb-tokens.css` unchanged. In `src/styles/index.css` add a `wb` layer after `app` and import the three new files into it. Load Figtree (300 to 800) and Geist Mono (400, 600, 700) with one `<link>` in `index.html`.
2. `wb-controls.css`: one class per control in the reference, each value a `--wb-*` token: `.wb-btn` and its pressed state, `.wb-icon` and `.wb-icon-bare`, `.wb-seg`, `.wb-input`, `.wb-step` (the bordered input between spinners), `.wb-toggle`, `.wb-swatch` and `.wb-swatch-unset`, `.wb-help`, `.wb-row` with `.wb-row-set`, `.wb-head`, `.wb-tag`.
3. `wb-widgets.css`: `.wb-card`, `.wb-card-bar`, `.wb-stage`, `.wb-handle`, `.wb-bar` (the aquamarine value bar), `.wb-track`, `.wb-lane`, `.wb-note`, `.wb-key`. A `.wb-key` takes its colours from custom properties set inline from the open theme.
4. `src/ui/wb.tsx`: `Row`, `Head`, `Seg`, `IconBtn`, `Tag` and `Handle`, each a few lines. `Handle` is a `<button>` with an `aria-label`; it captures the pointer and calls `onDrag(dx, dy)` and `onEnd()`. Arrow keys call `onDrag` by one step so every handle works from the keyboard.
5. Add grip, pin, eye, eye-off and reset symbols to `public/icons.svg` if they are missing.
6. `Gallery.tsx` renders one of every primitive. `main.tsx` shows it in place of the app when the address ends in `?gallery`.
7. Guard the gallery: `npm run audit` also opens `/xol/?gallery` and fails, naming the class, when a `.wb-*` class defined in `wb-controls.css` or `wb-widgets.css` matches no element there. Break it once by leaving one class out of the gallery.
8. Layer order: the minified build drops the `@layer` statement, so the order comes from each layer's first appearance in the built CSS. Confirm in `dist/assets/*.css` that `nobbie`, `app` and `wb` first appear in that order, and say so in your report.

The reference uses inline styles because it is a drawing. Do not copy them: a fixed value becomes a class.

Accept: `npm run check`, `npm run build` and `npm run audit` pass, the existing screens look unchanged, and the audit's gallery guard passes and fails when a class is left out.

### P6.2 Canvas: hide, pin and the default arrangement

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: every card on the canvas can be hidden, shown, pinned and moved, starts where the design puts it, and still works on a small screen.

Read: `src/lib/canvas.ts`, `src/ui/Canvas.tsx`, `docs/design/workbench/arrangement.json`, `docs/design/workbench/SPEC.md` lines 35 to 58 ("Layout" and the first behaviours), `src/ui/wb.tsx`.

Own: `src/lib/canvas.ts`, `src/lib/arrangement.json` (new, a copy of the design file), `src/ui/Canvas.tsx`, `src/app.css`, `test/canvas.test.ts`.

Steps:

1. Saved state per card becomes `{ box, hidden, pinned }`. Read an older saved arrangement (boxes only) without losing it.
2. A card's default box comes from `arrangement.json` by card id. A card with no entry goes after the last column.
3. Add `pack(width, cards)`, a pure function: when the canvas is narrower than 5000 px it keeps every card at its designed width, fills as many 16 px-gapped columns as fit in the order of `arrangement.json` read column by column, and returns the boxes. Pinned cards keep their box, and no packed card overlaps a pinned one. The canvas then scrolls vertically. Never scale the canvas.
4. The card title bar uses `wb-card-bar`: grip (the move handle), title, caption, the card's own actions, pin, eye. The resize grip stays.
5. Export a small store, `useCanvas`, with the hidden ids and `show(id)`, `hide(id)`, `pin(id)`, so the top bar and the rail can list and restore hidden cards.
6. "Reset arrangement" restores the defaults and shows every card that is shown by default. `arrangement.json` has no visibility flag, and the five cards the spec marks "Shown by default: no" have no entry in it, so visibility comes from the caller: `Widget` takes an optional `hidden` prop meaning hidden by default, which P6.3's registry sets. A card without it is shown.

Accept: tests cover `pack` at 1920, 3840 and 5000 px, a pinned card that the packed cards flow around, hide and show, pin, and reading an old saved arrangement. `npm run check`, `npm run build` and `npm run audit` pass.

### P6.3 One screen: top bar, rail and registry

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the tabs are gone. One canvas holds every card, with the new top bar and the rail.

Read: `src/App.tsx`, `src/ui/HeaderBar.tsx`, `src/ui/LayoutEditor.tsx`, `src/ui/ThemeEditor.tsx`, `src/ui/SettingsBrowser.tsx`, `src/ui/LayoutList.tsx`, `src/ui/Changes.tsx`, `src/lib/canvas.ts`, `docs/design/workbench/regions/topbar.html`, `docs/design/workbench/regions/rail.html` lines 1 to 150, `src/ui/Phone.tsx`, `scripts/audit-css.mjs`, `scripts/audit-layout.mjs`.

Own: `src/App.tsx`, `src/ui/HeaderBar.tsx`, `src/ui/CommandBar.tsx` (new), `src/ui/Rail.tsx` (new), `src/ui/registry.tsx` (new), `src/ui/LayoutEditor.tsx`, `src/ui/ThemeEditor.tsx`, `src/ui/SettingsBrowser.tsx`, `src/app.css`, `src/ui/Phone.tsx`, `src/lib/view.ts` (new), `scripts/audit-css.mjs`, `scripts/audit-layout.mjs`, `test/registry.test.ts` (new).

Steps:

1. `registry.tsx` lists every card: id, title, group (Layout, Keys, Theme, Typing feel, Panels), whether it is shown by default, and its component. Move the cards the three editors mount today into it unchanged. Later packages replace them one at a time, so nothing is lost in between.
   Today's cards and their new ids: from `LayoutEditor` `layouts`, `rows` (config files only), `preview`, `panel` and `select`; from `ThemeEditor` `theme-preview` and `theme-panel`, since its `preview` and `panel` ids would collide on one canvas; the Settings tab becomes one `settings` card. The Changes tab moves into the Outline card. Each entry has a `when(doc)` so a card appears only for a document that has its section, as the tabs do today. The layout cards share the selection, the add toggle and the range mode: keep that state in one place (a hook or a small store), not one copy per card.
2. `App.tsx` renders the top bar and one `Canvas` built from the registry. Remove the tab rail. Keep open, save, session, unsaved-work guards, keyboard shortcuts and the resume notice exactly as they behave now.
3. Top bar as in `regions/topbar.html`: brand, open, undo, redo, the save targets, the file name, the command bar, the Hidden widgets shelf, device and orientation, colour mode, help. Orientation is internal state in `Phone.tsx` today: lift it into a small store in `src/lib/view.ts` that both read, and move the orientation toggle out of `Phone.tsx` into the top bar. Icons with tooltips, not text, except the save targets.
4. `CommandBar.tsx`: typing filters card titles, setting names and key labels. Enter shows the first match, scrolls it into view and focuses it. Ctrl K focuses the bar.
5. `Rail.tsx`: the Outline card (layouts, themes, changes, versions, reusing `LayoutList` and `Changes`), the Widgets card (every registry entry by group with an eye switch bound to `useCanvas`), and the Your data card (section names and sizes only; P4.3 adds the rest).
6. The audit visits the one screen with every card shown, hidden-by-default cards included, in place of each tab. The key selection, Name options and settle sweeps keep working and keep their zero-sample guards.

Accept: a test asserts every card id listed in step 1 is in the registry. `npm run check`, `npm run build` and `npm run audit` pass, and every earlier feature is reachable from the one screen.

### P6.4 Keyboard card with row heights

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the keyboard is drawn to scale in one card, with layer tabs, the selection bar, the key palette and a drag handle for every row height.

Read: `src/ui/Keyboard.tsx`, `src/ui/Phone.tsx`, `src/lib/geom.ts`, `src/ui/SelectBar.tsx`, `src/ui/Palette.tsx`, `src/ui/RowsEditor.tsx`, `src/lib/ops.ts` (`setRowHeight`), `docs/design/workbench/regions/keyboard.html`, `docs/design/workbench/SPEC.md` (the entry "21. Row heights": `grep -n '### 21' -A8`), the "Preview fields" lines for the six height keys in `docs/SCHEMA.md`, `src/ui/LayoutEditor.tsx`, `src/lib/view.ts`, `src/lib/store.ts` lines 1 to 40, and `test/registry.test.ts`.

Own: `src/ui/KeyboardCard.tsx` (new), `src/ui/RowHandles.tsx` (new), `src/ui/Keyboard.tsx`, `src/ui/SelectBar.tsx`, `src/lib/geom.ts`, `src/lib/prefs.ts` (new), `src/ui/registry.tsx`, `src/ui/LayoutEditor.tsx`, `src/ui/Phone.tsx`, `src/app.css`, `test/rowheights.test.ts` (new), `test/registry.test.ts`.

Steps:

1. `KeyboardCard` stacks, top to bottom: the layer tabs (name and key count, the open layer in aquamarine, a dashed tab to add a layer), the dark selection bar, the keyboard, the palette strip. It replaces the separate keyboard, select and palette cards in the registry: one `keyboard` card takes the place of `preview` and `select`, and `test/registry.test.ts` names `keyboard` instead of those two. The theme's own preview card is not part of this package.
2. Draw the keyboard at 1.6 px per dp by default. `geom.ts` takes the scale as an argument. Keep the existing fit modes in the card's menu.
3. `RowHandles`: one lime `Handle` at the right edge of each band's lower edge, for `toolbar_height`, `toolbar_second_row_height`, `number_row_height`, `key_height`, `bottom_row_height` and `arrow_row_height`. Dragging by `dy` px changes the value by `dy / scale` dp, clamped to the range in `preview.ranges.json`. A band whose value means "off" (see `docs/SCHEMA.md`) draws as a dashed slot that can be pulled open. These are settings, so a document without settings (a layouts bundle or a theme file) shows the bands with their defaults and disables the handles, with a `title` saying to open a backup to change them. Where the open theme sets the same height, the theme value wins on the phone (`docs/SCHEMA.md`): show it marked as the theme's and disable that handle, with a `title` saying the theme sets it.
4. Beside each band show its value, its name, its key, and whether the value is the user's or the default. Under the keyboard show the total of all rows in dp. A small phone outline shows the share of the device height the keyboard covers.
5. Portrait and Landscape in the card bar switch the device in `geom.ts`, through the same `useView` orientation the top bar's toggle uses.
6. Writes go through a pure function in `src/lib/prefs.ts` with tests, called inside `useStore().edit()`. Do not add to `ops.ts`: it is at 148 lines and settings are not layout. One undo step per drag: the store merges same-path replace edits within a sliding one second window, so confirm a continuous drag gives one step, and report whether a pause longer than a second splits it.

Accept: tests cover the px to dp mapping, the clamps, and each of the six writes in `prefs.ts`. The card is mounted from the registry. `npm run check`, `npm run build` and `npm run audit` pass.

### P6.5 Keys table, other layers and landscape

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: every key of the open layer is a row in a table that shares its selection with the keyboard, and the other layers and the landscape view are one click away.

Read: `src/ui/Keyboard.tsx`, `src/lib/ops.ts`, `src/schema/key.fields.ts`, `src/lib/store.ts`, `docs/design/workbench/regions/keys-table.html` lines 1 to 110, `docs/design/workbench/regions/other-layers.html` lines 1 to 60, `src/lib/view.ts`, `src/lib/geom.ts`, `src/ui/KeyboardCard.tsx`, and `src/ui/Changes.tsx` lines 1 to 30 (how `diff` from `io.ts` finds changes against the opened document).

Own: `src/ui/KeysTable.tsx` (new), `src/ui/OtherLayers.tsx` (new), `src/ui/Landscape.tsx` (new), `src/lib/keytable.ts` (new), `src/ui/registry.tsx`, `src/app.css`, `test/keystable.test.ts` (new).

Steps:

1. `KeysTable`: one 25 px row per key with a grip, number, row, column, label, action, width, span, hint and colour, as in the reference. A column chooser adds long press, flick, shift label and label scale.
2. Selection is the keyboard's selection: click selects, shift-click selects a range in reading order, ctrl-click toggles. Selected rows have the `--wb-sel` fill and a 4 px lime bar on the left.
3. A filter box matches label, action or hint. Three segments show All, Selected or Changed keys.
4. Double-click a label, width or span cell to edit it in place through the existing `ops.ts` functions. Dragging a grip reorders a key within its row with the existing move function.
5. `OtherLayers`: a thumbnail per layer other than the open one, with its name and key count. Click to open it. A dashed tile adds a layer.
6. `Landscape`: the open layer at the landscape device width, read-only, with the selection rings.

`ops.ts` is at 148 lines and is not in Own: its existing functions cover every edit here (`patch` for label, width and span, `move` for the grip, `between` and `order` for ranges, `copyLayer` for the add tile). The table's own logic (filter, the Changed set from `diff`, range in reading order) goes in `src/lib/keytable.ts` as pure functions.

Accept: tests in `test/keystable.test.ts` cover range selection in reading order, the filter and the Changed set. The three cards are mounted from the registry. `npm run check`, `npm run build` and `npm run audit` pass.

### P6.6 Selected keys: hints, long press and flick

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the card for the selected keys edits them by picture where the design has one.

Read: `src/ui/Inspector.tsx`, `src/ui/Field.tsx`, `src/schema/key.fields.ts`, `src/ui/wb.tsx`, `docs/design/workbench/regions/selected-keys.html`, `docs/design/workbench/widgets/01-hints.html`, `docs/design/workbench/widgets/06-long-press.html`, `docs/design/workbench/SPEC.md` lines 83 to 89 and 118 to 124, `src/ui/LayoutEditor.tsx`, `src/ui/registry.tsx`, `test/registry.test.ts`, and `src/lib/ops.ts` (`patch`, `merge`, `longPress`).

Own: `src/ui/SelectedKeys.tsx` (new, replacing `Inspector.tsx` in the registry), `src/ui/Inspector.tsx`, `src/ui/widgets/Hints.tsx` (new), `src/ui/widgets/LongPress.tsx` (new), `src/ui/widgets/FlickPad.tsx` (new), `src/lib/keyedit.ts` (new), `src/ui/Field.tsx`, `src/ui/LayoutEditor.tsx`, `src/ui/registry.tsx`, `src/styles/app-keys.css` (new), `src/styles/index.css`, `test/selectedkeys.test.ts` (new), `test/registry.test.ts`.

Steps:

1. `SelectedKeys` keeps every field the inspector has today and the Mixed state for a multi-selection, in `wb-row` rows. The Properties card (`panel`, defined in `LayoutEditor.tsx`) becomes `selected-keys`, its id in `arrangement.json`; `test/registry.test.ts` names `selected-keys` instead of `panel`. Keep a card heading (`h2`) that contains the word "selected" when keys are selected: the audit's Inspector sweep looks for it and fails without it.
2. `Hints`: a key drawn in the theme's colours with its label and hint. Dragging the dashed hint box sets hint shift X and Y. Dragging the arrow sets label shift Y. Five numeric fields beside it hold label scale, hint scale and the three shifts.
3. `LongPress`: the key, an arrow, then the popup strip with one cell per character in order. Drag a cell to reorder, drag it out of the strip to remove it, and use the dashed plus cell to add one. A Long press and Multitap segment switches which list the strip edits. With several keys selected and different lists, show Mixed and let the first change apply to all after a confirmation.
4. `FlickPad`: a three by three grid with the key in the centre and one input per direction, bound to the existing flick editor's data.
5. All writes go through `useStore().edit()`, using `ops.ts`'s existing `patch`, `merge` and `longPress`. Do not add to `ops.ts`: it is at 148 lines and `test/size.test.ts` fails at 150. The list logic for reorder, remove, add and the hint drag mapping are pure functions in `src/lib/keyedit.ts`. A new control type goes in `Field.tsx`. New layout rules go in `src/styles/app-keys.css`, imported into layer `app` in `src/styles/index.css` after `app-cards.css`, one rule per line, since `src/app.css` is closed to new rules.

Accept: tests cover reorder, remove and add on the long-press list, and the hint drag mapping. `npm run check`, `npm run build` and `npm run audit` pass.

### P6.7 Corners, spacing, number row and key states

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: four small cards replace runs of plain rows.

Read: `src/ui/wb.tsx`, `src/ui/Field.tsx`, `src/lib/store.ts`, `docs/design/workbench/widgets/02-corners.html`, `docs/design/workbench/widgets/04-spacing.html`, `docs/design/workbench/widgets/05-key-states.html`, `docs/design/workbench/widgets/07-number-row.html`, `docs/design/workbench/SPEC.md` lines 90 to 131, the matching "Preview fields" lines in `docs/SCHEMA.md`, `src/lib/prefs.ts` (P6.4's settings writes for row heights), and `src/ui/registry.tsx`.

Own: `src/ui/widgets/Corners.tsx`, `src/ui/widgets/Spacing.tsx`, `src/ui/widgets/NumberRow.tsx`, `src/ui/widgets/KeyStates.tsx` (all new), `src/lib/preview.ts` (new), `src/lib/prefs.ts`, `src/ui/registry.tsx`, `src/styles/app-widgets.css` (new), `src/styles/index.css`, `test/preview.test.ts` (new).

Steps:

1. `src/lib/preview.ts`: `read(doc, field)` returns the value and whether it is the user's or a default; `write(draft, field, value)` sets a settings, theme or key field at its real path, clamped to its range; `reset(draft, fields)` removes them. Settings values keep their `{type, value}` shape. Test each. `prefs.ts` already clamps and writes settings for the row heights: build `preview.ts` on the same range lookup, and make `prefs.ts` use `preview.ts` for its writes rather than keeping two ways to write a setting.
2. `Corners`: the board outline with four corner dots that toggle `board_corners`, three radius fields under it, and the key, modifier and action key shapes each with its radius field. Label which values are settings and which belong to the theme.
3. `Spacing`: a strip of the board with two rows of keys. Lime marks are the column and row gaps, hatched bands are the side padding. Each can be dragged, and its field sits under it.
4. `NumberRow`: three small keyboards (letters, symbols, keypad). Clicking the dashed strip on one cycles that layer's setting through default, on and off. Two chips do the same for hints and shift symbols.
5. `KeyStates`: the five state keys in the theme's colours. Click one to select it, then its face, letter or edge to open the colour field for background, text or border.

Each card exports the list of fields it writes. New layout rules go in `src/styles/app-widgets.css`, imported into layer `app` after `app-keys.css`.

Accept: `preview.ts` is covered by tests, and a test compares each card's exported field list with the "Fields:" line of its entry in `SPEC.md`, so a card writes only the fields the spec lists for it. `npm run check`, `npm run build` and `npm run audit` pass. This is the last package of Phase 6: run the reviewer, then stop at the gate.


### P6.8 Phase 6 review fixes

Added from the Phase 6 reviewer's findings over `14a7fb0..f10b70d` (P6.0 to P6.7), on 12 December 2026.

Goal: every card and table row works from the keyboard, no edit happens without a change, the cards and the keyboard agree on spacing, and the Workbench CSS has no raw sizes. Each fix comes with a guard that fails if it returns.

Read: `src/ui/Canvas.tsx`, `src/lib/canvas.ts`, `src/ui/KeysTable.tsx`, `src/lib/keytable.ts`, `src/ui/widgets/LongPress.tsx`, `src/ui/widgets/Hints.tsx`, `src/ui/widgets/Spacing.tsx`, `src/ui/widgets/Corners.tsx`, `src/lib/keyedit.ts`, `src/lib/preview.ts`, `src/lib/geom.ts` (`metrics`), `src/ui/ThemeEditor.tsx`, `src/ui/Field.tsx`, `src/ui/wb.tsx`, `src/styles/wb-controls.css`, `src/styles/wb-widgets.css`, `src/styles/app-shell.css`, `src/styles/app-keys.css`, `src/styles/app-widgets.css`, `scripts/audit-layout.mjs`, and the "Preview fields" lines in `docs/SCHEMA.md` for `key_gap_scale`, the side pad scales, `labelShiftY` and the hint shifts.

Own: every file under Read except `docs/SCHEMA.md`, plus `src/ui/SelectBar.tsx`, `src/ui/Gallery.tsx`, `src/ui/widgets/NumberRow.tsx`, `src/ui/widgets/KeyStates.tsx`, `test/canvas.test.ts`, `test/keystable.test.ts`, `test/selectedkeys.test.ts`, `test/preview.test.ts`, and `test/css.test.ts` (new).

Steps:

1. Keyboard access. The card move grip and resize grip in `Canvas.tsx` become buttons with an `aria-label`; arrow keys move or resize by one snap step through the same path a drag uses. Keys table rows take focus, Space or Enter selects (with Shift and Ctrl as for clicks), and the grip is a labelled button that reorders with Alt plus Up or Down. Guard: `scripts/audit-layout.mjs` fails, naming the element, on any element whose computed cursor is `grab`, `move` or a resize cursor and that is not a `button` with an `aria-label`.
2. No edit without a change. A long-press cell clicked without moving writes nothing. Check every drag end and drop handler in the Phase 6 widgets for the same fault. Test: a click with no movement leaves the undo history unchanged.
3. Theme groups. The theme group buttons move from `ThemePreview` into `ThemePanel`, so every group is reachable with the preview card hidden.
4. Saved boxes. A drag saves only the dragged card's box, so the packed layout of the others still adapts to the width. Test that after one drag at 1920 px, `pack` at 3840 px still moves the undragged cards.
5. Keys table selection after reorder: a grip drop selects the moved keys at their new addresses, from what `ops.move` returns. Test it.
6. Spacing and the keyboard agree. `Spacing` reads and writes the gap and side padding with the same precedence `metrics` uses (a non-null theme value wins over the setting, per `docs/SCHEMA.md`), shows which one it is editing, and both use one default from one place.
7. Units and clamps for key drags. `hintDrag` and `labelDrag` convert pixels to each field's unit and clamp through `preview.clamp`. Test both at the range ends.
8. Field steps. A number field's `step` comes from `preview.range(field).step` where one exists, so 0.04 is a valid side pad value. Add the compact number input the design uses for radius and size values (`.wb-step` between minus and plus spinners) as a `Field` control, and use it in Corners, Spacing, NumberRow and KeyStates so each card fits its box in `src/lib/arrangement.json` without scrolling. Show it on `?gallery`.
9. No raw sizes. Font sizes and radii in `wb-widgets.css` use `--wb-fs*` and `--wb-radius*` tokens; the keys table column widths become named custom properties; `.xo-selbar` drops its `ng-*` selectors, with `SelectBar.tsx` moved to `wb` controls. Guard: `test/css.test.ts` fails on any `px` value in `src/styles/wb-*.css` or `src/styles/app-*.css` outside a custom property definition (`--name: value`), and on any `ng-` selector or `--nb-` token in `src/styles/app-*.css`.

Accept: `npm run check`, `npm run build` and `npm run audit` pass. The new guards in steps 1 and 9 and the tests in steps 2, 4, 5 and 7 each fail when their fix is reverted once (say which you reverted and the message it gave).

## Phase 7: Preview widgets

Each widget is a picture of the thing a setting changes, with lime handles to drag and the exact number beside it. Numbers match the design canvas and `docs/design/workbench/SPEC.md`.

Gate: PJ checks each widget against its file in `docs/design/workbench/widgets/` and confirms the saved file imports on the phone.

### P7.1 Preview kit and the Timing widget

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the shared parts every preview widget needs, proven on Timing.

Read: `src/lib/preview.ts`, `src/lib/store.ts`, `src/ui/wb.tsx`, `docs/design/workbench/widgets/08-timing.html`, `docs/design/workbench/widgets/33-more-timing-lanes.html`, `docs/design/workbench/SPEC.md` (entries 8 and 33, and "Behaviour" items 4 to 7).

Own: `src/lib/store.ts`, `src/lib/preview.ts`, `src/ui/widgets/kit.tsx` (new), `src/ui/widgets/Timing.tsx` (new), `src/ui/registry.tsx`, `src/ui/RowHandles.tsx`, `src/ui/widgets/Hints.tsx`, `src/ui/widgets/LongPress.tsx`, `src/ui/widgets/Spacing.tsx`, `src/ui/wb.tsx`, `src/styles/app-preview.css` (new), `src/styles/index.css`, `test/store.drag.test.ts` (new), `test/timing.test.ts` (new).

Steps:

1. `store.ts`: `beginDrag()` and `endDrag()` so edits made between them are one undo step. Test that a drag of fifty edits undoes in one step and that an abandoned drag leaves history intact. Call them once, in `Handle` in `src/ui/wb.tsx`: `beginDrag` on pointer down, `endDrag` on pointer up, pointer cancel and lost capture, so every handle drag in every widget is one undo step without each widget wiring it. Today the drags in `RowHandles.tsx` (P6.4), `widgets/Hints.tsx` (P6.6) and `widgets/Spacing.tsx` (P6.7) give two steps when the field was unset (the first write is an add, which does not merge) and split on a pause of over a second; remove any per-widget workaround they carry. Check `widgets/LongPress.tsx`'s own pointer drag the same way. Add a test that fails if `Handle` stops calling them.
2. `preview.ts`: `scale(range, px)` returns two functions, value to px and px to value, with the value snapped to the field's step. A field with no known range uses the widget's own axis and shows Default until set.
3. `kit.tsx`: `Stage` (a positioned box), `Lane` (label, track, bar, one or two handles, value text), `Axis` (ticks and labels), `Readout` (value plus yours or default), and `useField(name)`, which wires a field to a handle through `read` and `write` (the handle already brackets the drag).
4. `Timing`: one lane per delay on a 0 to 1000 ms axis, as in the reference. Popup shown has two handles. Key repeat shows its start delay and then tick marks at the repeat interval. A lane with no value shows a dashed track and the text Default.
5. The extra lanes from widget 33 are part of this widget behind a "More lanes" switch. Do not register widget 33 as a card of its own.
6. A test key: holding it runs a clock and lights each lane as its time passes, using the values on screen.

New layout rules go in `src/styles/app-preview.css`, imported into layer `app` after `app-widgets.css`.

Accept: the two test files pass, the widget is mounted, and each lane writes only its own key. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.2 Layout and key widgets

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 9 Keyboard placement (with the frames from 34), 11 Key popup, 15 Toolbar, 18 Flick and swipe distances, 24 Cursor on the space bar, 29 Panel heights.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/09-keyboard-placement.html`, `docs/design/workbench/widgets/34-more-placement.html`, `docs/design/workbench/widgets/11-key-popup.html`, `docs/design/workbench/widgets/15-toolbar.html`, `docs/design/workbench/widgets/18-flick-and-swipe-distances.html`, `docs/design/workbench/widgets/24-cursor-on-the-space-bar.html`, `docs/design/workbench/widgets/29-panel-heights.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/widgets/kit.tsx`, `src/ui/registry.tsx`, `src/styles/app-layout-widgets.css` (new; split into a second new file if it nears 150 lines), `src/styles/index.css`, `test/preview.test.ts`, `test/registry.test.ts`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. Widget 34's frames are extra frames in widget 9. Do not register 34 as a card of its own.
7. Reset, for every preview widget (spec Behaviour 6), in one place. Each widget module exports `FIELDS`, as P6.7's cards do. A registry entry takes that list as `fields`, and the registry gives every entry with `fields` a reset icon button in its card actions: after a confirmation it calls `preview.reset` on those fields in one edit. Give Timing and the four P6.7 cards their `fields` too. Test that every registered component module exporting `FIELDS` is registered with it.
8. Generalise the test in `test/preview.test.ts` that compares each card's `FIELDS` with its `SPEC.md` "Fields:" line, so it runs over every registry entry with `fields` rather than a hand-kept list.

New layout rules go in `src/styles/app-layout-widgets.css`, imported into layer `app` after `app-preview.css`.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it, which the generalised test in step 8 checks. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.3 Typing feel widgets

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 10 Glide typing, 25 Trackpad, 26 Key sound and haptics, 30 Handwriting pen, 31 Voice input.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/10-glide-typing.html`, `docs/design/workbench/widgets/25-trackpad.html`, `docs/design/workbench/widgets/26-key-sound-and-haptics.html`, `docs/design/workbench/widgets/30-handwriting-pen.html`, `docs/design/workbench/widgets/31-voice-input.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/widgets/kit.tsx`, `src/ui/registry.tsx`, `src/styles/app-feel-widgets.css` (new; split into a second new file if it nears 150 lines), `src/styles/index.css`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. Sound: play a short generated click with the Web Audio API at the chosen volume and pitch spread. Do not add an audio file or a dependency.
7. Voice input reads the laptop microphone only after the user presses "Use laptop microphone", and stops when the card is hidden. Without permission it shows the meter empty and says how to allow it.

Each widget module exports `FIELDS` and is registered with them as `fields`, which gives it the shared reset action and puts it under the field list test in `test/preview.test.ts`. A widget the spec marks "Shown by default: no" is registered hidden. New layout rules go in `src/styles/app-feel-widgets.css`, imported into layer `app` after `app-layout-widgets.css`.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.4 Theme widgets, part one

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 12 Auto theme, 13 Gradient, 14 Decals, 17 Background image.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/12-auto-theme.html`, `docs/design/workbench/widgets/13-gradient.html`, `docs/design/workbench/widgets/14-decals.html`, `docs/design/workbench/widgets/17-background-image.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/widgets/kit.tsx`, `src/lib/assets.ts` (new), `src/ui/registry.tsx`, `src/styles/app-theme-widgets.css` (new; split into a second new file if it nears 150 lines), `src/styles/index.css`, `test/preview.test.ts`, one new test file for the value mappings and the image functions.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. Images are stored as the theme stores them (see the `backgroundImage` and `decals[]` lines in `docs/SCHEMA.md`, and `Theme.assets` in `src/lib/types.ts`). No image handling exists yet: add `src/lib/assets.ts` with pure functions that turn a chosen file into the stored base64 form, put it in place and remove it, with tests, and show each image's stored size in its card. A decal's `x`, `y`, `scale`, `rotationDeg` and `opacity` follow `DecalSpec`, with at most six decals.
7. These four replace the theme controls planned as P3.1 and P3.2. Note that in your report.

Each widget module exports `FIELDS` and is registered with them as `fields`, which gives it the shared reset action and puts it under the field list test in `test/preview.test.ts` (add its spec entry there). New layout rules go in `src/styles/app-theme-widgets.css`, imported into layer `app` after `app-feel-widgets.css`.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.5 Theme widgets, part two

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 16 Key press effect, 22 Fonts, 23 Borders and elevation, 32 Shades and tints, 35 Look switches.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/16-key-press-effect.html`, `docs/design/workbench/widgets/22-fonts.html`, `docs/design/workbench/widgets/23-borders-and-elevation.html`, `docs/design/workbench/widgets/32-shades-and-tints.html`, `docs/design/workbench/widgets/35-look-switches.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/wb.tsx`, `src/ui/Field.tsx`, `src/ui/widgets/AutoTheme.tsx`, `src/ui/registry.tsx`, `src/styles/app-look-widgets.css` (new; split into a second new file if it nears 150 lines), `src/styles/index.css`, `test/preview.test.ts`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. The key press effect replays a burst drawn with CSS or canvas from the current values. It replaces P3.3.
7. Look switches use the real option lists from `docs/SCHEMA.md`, not the placeholder names in the reference.
8. Two gaps P7.4 hit, fixed at the source. `Handle` takes an optional `note` added to its title and `aria-label`, so "Not confirmed on the phone" can sit on the handle itself. `Field`'s enum takes value and label pairs, so a list can show names that differ from the stored value; use it for the look switches, and replace `AutoTheme.tsx`'s plain day and night theme selects with it.

Each widget module exports `FIELDS` and is registered with them as `fields`, which gives it the shared reset action and puts it under the field list test in `test/preview.test.ts` (add its spec entry there). A widget the spec marks "Shown by default: no" is registered hidden. New layout rules go in `src/styles/app-look-widgets.css`, imported into layer `app` after the theme widget files.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.6 Panel widgets

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: build these preview widgets to the reference: 19 Floating button, 20 Emoji panel, 27 Suggestion bar, 28 Grids.

Read: `src/ui/widgets/kit.tsx`, `src/ui/widgets/Timing.tsx` (as the pattern), `src/lib/preview.ts`, `docs/design/workbench/widgets/19-floating-button.html`, `docs/design/workbench/widgets/20-emoji-panel.html`, `docs/design/workbench/widgets/27-suggestion-bar.html`, `docs/design/workbench/widgets/28-grids.html`, the entries for these numbers in `docs/design/workbench/SPEC.md` (`grep -n '^### ' docs/design/workbench/SPEC.md` gives the lines), and their "Preview fields" lines in `docs/SCHEMA.md`.

Own: one new file per widget under `src/ui/widgets/`, `src/ui/registry.tsx`, `src/styles/app-panel-widgets.css` (new; split into a second new file if it nears 150 lines), `src/styles/index.css`, `test/preview.test.ts`, one new test file for the value mappings.

Steps:

1. Build each widget as its own component from `kit.tsx` parts. Match the reference's sizes and positions. Fixed values are classes; only positions computed from data are inline.
2. Every lime dot in the reference is a `Handle`. The spec lists each handle and the direction it moves. Bind each to its field with `useField`.
3. Every tag in the reference is a `Readout` that shows the live value and can be clicked to type an exact number.
4. Text marked as an example in the reference is not data. Show real values from the document, or the empty state.
5. Follow the answers P6.0 recorded for these fields. Where it wrote "not found", keep the control but mark it "Not confirmed on the phone" in its tooltip.
6. The emoji panel preview draws discs, not emoji, as the reference does.

Each widget module exports `FIELDS` and is registered with them as `fields`, which gives it the shared reset action and puts it under the field list test in `test/preview.test.ts` (add its spec entry there). A widget the spec marks "Shown by default: no" is registered hidden. New layout rules go in `src/styles/app-panel-widgets.css`, imported into layer `app` after the look widget files.

Accept: each widget is mounted from the registry in its spec group and writes only the fields the spec lists for it. The mapping tests pass. `npm run check`, `npm run build` and `npm run audit` pass.

### P7.7 All settings, and removing NOBBIE

Added on 12 December 2026 for the Workbench design. Design reference: `docs/design/workbench/`.

Goal: the plain settings list sits in the Workbench look and links to the widgets, and the NOBBIE stylesheets are gone.

Read: `src/ui/SettingsBrowser.tsx`, `src/ui/Field.tsx`, `src/ui/registry.tsx`, `src/styles/index.css`, `docs/design/workbench/regions/all-settings.html` lines 1 to 120, `docs/design/workbench/SPEC.md` lines 23 to 34, `docs/AUDIT.md`, and the output of `grep -rn 'ng-' src --include=*.tsx -l`.

Own: every file under `src/ui/` that still uses an `ng-` class or an `--nb-` token (`src/ui/shapes.ts` included), `src/lib/canvas.ts` (the padding comment and the constant it explains), `src/app.css`, `src/styles/index.css`, `src/styles/wb-controls.css`, `src/styles/wb-widgets.css`, new `src/styles/wb-*.css` files if those near 150 lines, `src/styles/nobbie/` (removed), `scripts/audit-css.mjs`, `scripts/audit-spacing.mjs`, `scripts/audit-layout.mjs`, `test/css.test.ts`, `test/size.test.ts`, `test/canvas.test.ts`, `docs/AUDIT.md`, `docs/PLAN.md` (directive 8 only), `README.md`.

Steps:

1. `SettingsBrowser` becomes the All settings card: group chips with counts, a filter, favourites and changed-only, `wb-row` rows with borderless inputs and the light help glyph. Help still opens the manual page for that setting.
2. A setting that a widget owns shows a small widget mark. Clicking its name shows that widget and scrolls to it. Build the map from the registry, not by hand.
3. Replace every remaining `ng-` class with its `wb-` equivalent, file by file, and remove any `--nb-*` token from `app.css`, the other app files and `shapes.ts`. These have no `wb-` equivalent yet, so add one to the `wb-` layer from `--wb-*` tokens before replacing them: the quiet, secondary, danger, subtle and link button variants and the small size (`ng-btn-quiet` and friends), `ng-icon-btn`, `ng-input`, `ng-select`, `ng-scroll`, `ng-empty`, `ng-alert` and `ng-alert-title`, `ng-dialog`, `ng-dialog-head` and `ng-dialog-actions`, `ng-seg`, `ng-chip`, `ng-field` and `ng-ico`. Use the fewest variants that keep each meaning; two variants that look alike in the reference become one. The bundle also supplied base rules (body font and colour, box sizing, form control font inheritance, `dialog` and `::backdrop`): carry over only those the app needs, into `wb-widgets.css`.
4. Delete `src/styles/nobbie/` and its imports. Delete rules in `app.css` that only existed to outweigh the bundle.
5. Update the audit so its spacing and override checks read `--wb-*` tokens and `wb-` classes: the button variant and control height checks in `scripts/audit-layout.mjs` and `scripts/audit-spacing.mjs`, the ghost line in `docs/AUDIT.md`, and the token names in its Spacing contract. In `test/css.test.ts`, extend the no `ng-`/`--nb-` check to `src/app.css` and every `wb-*.css`, and in `test/size.test.ts` drop the `nobbie` skip.
6. Change directive 8 in `docs/PLAN.md` to: "Every colour, size and space is a `--wb-*` token. Controls use `wb-*` classes. Layout classes start with `xo-`."
7. Add a "Design reference" section to `README.md` that points at `docs/design/workbench/`.

Accept: `grep -rnE '(^|[^a-zA-Z0-9_-])ng-|--nb-|nobbie' src scripts test` returns nothing (the plain `ng-` pattern also matches words such as long-press and floating-button), the built CSS in `dist/assets` is smaller than 392 KB, and `npm run check`, `npm run build` and `npm run audit` pass. P7.8 follows, and it holds the Phase 7 gate.

### P7.8 Display density and shortcuts

Added on 12 December 2026 from PJ's feedback. PJ's screen is 5120 by 2160 at a device pixel ratio of 1 (Edge, a 5042 by 2018 window), and he wants as much information on screen at once as possible. Edge's own zoom does not help: below 100% the window is wider than `SCREEN`, so `pack()` keeps every card at its designed place and the extra width stays empty.

Goal: zoom the whole Workbench in and out, with the cards repacking into the room this frees; scale the text and rows inside cards on their own; drive both from one table of keyboard shortcuts; make the card title bar small; and use one cursor rule.

Read: `src/App.tsx`, `src/ui/HeaderBar.tsx`, `src/ui/CommandBar.tsx`, `src/ui/Canvas.tsx`, `src/lib/canvas.ts`, `src/ui/wb.tsx` (Handle), `src/ui/RowHandles.tsx`, `src/ui/Keyboard.tsx` lines 15 to 30, the lines that `grep -rn 'clientX\|clientY\|getBoundingClientRect' src` finds, `src/ui/NameDialog.tsx` (as the dialog pattern), `src/ui/Icon.tsx`, `src/styles/wb-tokens.css`, `src/styles/wb-controls.css`, `src/styles/wb-widgets.css`, `src/styles/app-shell.css`, the output of `grep -rn 'cursor:' src/app.css src/styles/app-*.css src/styles/wb-*.css`, the cursor check in `scripts/audit-layout.mjs` (`grep -n cursor` gives the lines), `test/css.test.ts`.

Own: `src/lib/display.ts` (new), `src/lib/shortcuts.ts` (new), `src/ui/Shortcuts.tsx` (new), `src/App.tsx`, `src/ui/HeaderBar.tsx`, `src/ui/CommandBar.tsx`, `src/ui/Canvas.tsx`, `src/lib/canvas.ts`, `src/ui/wb.tsx`, `src/ui/RowHandles.tsx`, `src/ui/Keyboard.tsx`, `public/icons.svg` (the sprite `Icon.tsx` draws from), each file the pointer grep in Read names (its pointer lines only), each CSS file the cursor grep names (its `cursor` declarations only), `src/styles/wb-tokens.css`, `src/styles/wb-controls.css`, `src/styles/wb-widgets.css`, `src/styles/app-shell.css`, `scripts/audit-layout.mjs`, `test/display.test.ts` (new), `test/shortcuts.test.ts` (new), `test/pack.test.ts` (new; `test/canvas.test.ts` is at 139 of the 150-line limit), `test/css.test.ts`.

Steps:

1. `display.ts`: a small zustand store of `{ zoom, text }`. Zoom runs from 0.5 to 3.0 in steps of 0.05 (PJ's numbers). Text runs from 0.7 to 2.0 in steps of 0.05. `step(range, value, ±1)` rounds to two decimals, so repeated presses never drift, and clamps to the range. Both values persist under `wmks.display` in localStorage; a missing or corrupt value is 1, and an off-grid value snaps to the grid. The store writes `--wb-zoom` and `--wb-text` on `document.documentElement`, and exports `toApp(px)`, which divides a client distance by the zoom.
2. Text size, in CSS only: in `wb-tokens.css` and `wb-controls.css`, every type token and every chrome height token becomes `calc(<px> * var(--wb-text, 1))`: `--wb-fs`, `--wb-fs-value`, `--wb-fs-cap`, `--wb-fs-help`, `--wb-fs-title`, `--wb-row`, `--wb-head`, `--wb-card-bar`, `--wb-control`, `--wb-btn-h` and `--wb-field-h`. Pictures of the phone keep their size: leave `--wb-fs-key`, `--xo-pop-fs`, stage and preview geometry, and `--wb-handle` alone. Card boxes come from `arrangement.json` and do not change, so smaller text shows more rows per card.
3. Card title bar (PJ: "8px is fine"): `--wb-fs-title` becomes 8px and `--wb-card-bar` 16px, so every card gains 18 px of body. Inside `.wb-card-bar`, set `--wb-bare: 14px`, `--wb-icon-s: 10px`, `--wb-btn-h: 14px` and `--wb-fs-value: 8px`, so the grip, the reset, pin and hide icons, card actions and the caption fit the bar. All of them still multiply by `--wb-text`. No TypeScript reads the bar height; the `px(-34)` values in widgets are pin offsets inside their stages. Note beside the token that this departs from the reference's 34 px bar.
4. Cursor (PJ: "pointer by default unless in an input box, hovering over help, resizing"): `body { cursor: pointer }` in `wb-widgets.css`, inherited everywhere, dialogs included. The only other values are `text` on text-entry controls (`input` other than checkbox, radio, range, colour and file; `textarea`; `[contenteditable]`; `.xo-typed`), `help` on `.wb-help`, `nwse-resize` on the card's `.xo-grip` and `row-resize` on the row height handles in `RowHandles.tsx` (through a `resize` prop on `Handle`). Delete every other `cursor` declaration: grab, grabbing, crosshair, copy, not-allowed, default, and the now redundant pointer lines. Disabled controls keep their 0.5 opacity. Add to `test/css.test.ts` a check that fails on any other `cursor` value in `src/app.css` or `src/styles/{wb,app}-*.css`, naming file and line.
5. Keep the drag-handle audit as strong as it is. `scripts/audit-layout.mjs` finds draggable controls by a grab, move or resize cursor, which step 4 removes. Make it find them by computed `touch-action: none` instead, which every pointer drag sets, keeping the `.xo-board` exemption and adding one for free-drawing surfaces marked `data-draw` (the trackpad and the handwriting sheet). Confirm it still fails when one grip loses its `aria-label`, as P6.8 did.
6. Zoom, in CSS: `.xo-app { zoom: var(--wb-zoom, 1) }`, and any `100vh` in the shell becomes `calc(100dvh / var(--wb-zoom, 1))` so the app fills the window at every zoom.
7. Pointer maths, one rule at every site: a distance measured in client px goes through `toApp` before it becomes an app length. `Canvas.tsx` drag deltas; `Handle`'s dx and dy in `wb.tsx` (which covers every widget handle); the drag deltas in `Cursor.tsx` and `Trackpad.tsx`; the `clientX - rect.left` offsets in `Handwriting.tsx` and `Stops.tsx`; and `pt()` in `Keyboard.tsx`, which divides by its own zoom times the display zoom. `LongPress.tsx` and `SortList.tsx` compare client px with client rects and need nothing; say so in the report. Any other site the grep finds gets the same rule. Add a test that fails if `Handle` passes raw client deltas.
8. Packing: `Canvas` measures `clientWidth`, which is already in the zoomed element's own px. In `pack()`, use the designed positions only while `SCREEN <= width < SCREEN + narrowest card + GAP`; wider than that, pack, so zooming out fills the freed columns. Test both sides of the boundary in `test/pack.test.ts`.
9. `shortcuts.ts`: one table of `{ id, keys, title, bare?, run }`, matched on `e.code`, with one window `keydown` listener. It takes over the Ctrl Z, Ctrl Shift Z, Ctrl Y and Ctrl S handler in `App.tsx` and the Ctrl K listener in `CommandBar.tsx`. New entries are single keys, as PJ asked: `.` zoom in, `,` zoom out, `m` zoom to 100%; and on the same pattern `>` larger text, `<` smaller text, `M` text to 100%, `?` the shortcut sheet. A `bare` entry fires only with Ctrl, Alt and Meta up and focus outside an input, textarea, select or contenteditable, so typing is never taken. Ctrl with the mouse wheel zooms one step per notch, through a non-passive `wheel` listener that calls `preventDefault`. Leave Edge's own Ctrl plus and minus alone.
10. Interface: one group on the right of the top bar: Zoom out, the zoom percentage as a button that resets it, Zoom in; Smaller text, the text percentage as a reset button, Larger text; and a Keyboard shortcuts button. Each title names its key, for example "Zoom in (.)". Add the new symbols to `public/icons.svg`, in the style of its existing symbols. `Shortcuts.tsx` is a `showModal` dialog in `NameDialog`'s pattern whose rows are generated from the table. The command bar also lists table entries whose title matches, as kind "Action", and runs them on Enter.
11. Tests: `test/display.test.ts` (zoom stops at 0.5 and 3; from 1, ten steps out reach exactly 0.5 and forty steps in reach exactly 3; values stay on the 0.05 grid; persistence survives a reload; a corrupt value gives 1 and an off-grid one snaps). `test/shortcuts.test.ts` (each entry matches its own keys; no two entries match one event; every bare entry is ignored inside an input and with Ctrl held; `.` then `m` gives zoom 1). Plus the tests from steps 4, 7 and 8.

Accept: the tests above pass, and `npm run check`, `npm run build` and `npm run audit` pass. The orchestrator then runs a headless Chrome probe at 5042 by 2018 (the method in `docs/STATE.md`): at zoom 0.65 the canvas `clientWidth` is about 7,750 and at least one card has `x` over 5000; at zoom 3 no card is clipped sideways; a 100 px pointer drag on a card grip at zoom 0.5 moves its saved box 200 px; with text at 0.8, `--wb-row` computes to 19.2px. Then run the Phase 7 reviewer; its fixes are P7.9, which holds the Phase 7 gate. Add to the gate checklist the zoom and text keys, the shortcut sheet, the 16 px title bar and the cursor rule.

### P7.9 Phase 7 review fixes

Added from the Phase 7 reviewer's findings over `9e2e39f..0fe017c` (P7.1 to P7.8), on 12 December 2026.

Goal: every reset clears what its card wrote, every write goes through `preview.ts`, no field is written in a format `docs/SCHEMA.md` does not record, number boxes can be typed into, and the keyboard reaches every control. Each fix comes with a guard that fails if it returns.

Read: `src/lib/preview.ts`, `src/lib/assets.ts`, `src/ui/Field.tsx`, `src/ui/widgets/kit.tsx` (`Typed`), `src/ui/widgets/BackgroundImage.tsx`, `src/ui/widgets/Decals.tsx`, `src/ui/widgets/KeyPress.tsx`, `src/ui/widgets/Shades.tsx`, `src/ui/widgets/Stops.tsx`, `src/ui/widgets/themekit.tsx` (`Pick`), `src/ui/widgets/PanelHeights.tsx`, `src/ui/SettingsBrowser.tsx`, `src/ui/RowsEditor.tsx`, `src/ui/ThemeEditor.tsx`, `src/ui/registry.tsx` (`ResetBtn`), `src/ui/wb.tsx` (`Handle`), `src/lib/shortcuts.ts`, `src/app.css` lines 18 to 40, `scripts/audit-layout.mjs`, `test/css.test.ts`, `test/display.test.ts`, `test/shortcuts.test.ts`, `test/preview.test.ts`, the "Preview fields" lines of `docs/SCHEMA.md` for `decals[]`, `keyEffect`, `keyEffectColor`, `backgroundImage`, `voice_silence_stop_ms` and `emoji_grid_columns`, and the `Fields:` lines of `docs/design/workbench/SPEC.md` for Decals and Background image. Use `grep -n '<field>' src/schema/preview.ranges.json` for single ranges; never read that file whole.

Own: every file under Read, plus `docs/SCHEMA.md` (Preview fields only), `docs/design/workbench/SPEC.md` (the two Fields lines only), `test/fixes7.test.ts` (new), and a new test file for any test that would push an existing one to 150 lines.

Steps:

1. Resets clear what the card wrote. `BackgroundImage` lists the fields it actually writes, `theme.backgroundImageBase64` and `theme.backgroundImageLandscapeBase64` (from `assets.ts` `BACKGROUND`); update SPEC.md's Background image `Fields:` line to match, since `backgroundImage` never appears in exports. Resetting Decals also deletes every `assets["decal:<id>"]` the decals list names. Test: with only a photo set, the reset is enabled and clears it; after a Decals reset, no `decal:` asset is left.
2. Number boxes can be typed into. `Field`'s number input keeps a local draft string and commits on blur or Enter (as `kit.tsx` `Typed` does), so clearing `trackpad_pointer_speed` (min 25) and typing 100 stores 100. The spinners and arrows still commit at once. Test with a min above 1.
3. One write path. `SettingsBrowser`, `RowsEditor` and `ThemeEditor` write through `preview.write` and `preview.reset`, so ranges apply everywhere; `stringSet` and `json` values that fail their type are refused with the field's validity message rather than stored. Guard: a test that fails if any file under `src/ui` assigns to `d.settings[` or `d.themes[...][...]` outside `src/lib/preview.ts` (list any exemption in the test with its reason).
4. No guessed formats (directive 6). `KeyPress` Effect and Effect colour become read-only with "Not confirmed on the phone", unless the keyboard source (`../wmkeyboard-src`, prefixes in `docs/SCHEMA.md`) records their values; if it does, record them in SCHEMA.md with file:line and offer only those. For decals, look up in the source how a decal `id` is made and how its image is stored (the `decal:<id>` asset key); record both in SCHEMA.md with file:line, or, if the source does not show them, make adding and removing stickers read-only with the note. Drop `clampDecal`'s limits where SCHEMA says "no clamp found", keeping only what stops the sticker leaving the preview.
5. Gapped ranges. Fields whose SCHEMA line says "0 is off" or "0 is automatic, otherwise A to B" (find them all with `grep -n 'otherwise' docs/SCHEMA.md`) snap in `preview.clamp`: a value between 0 and A goes to 0 below A/2 and to A from there. Test `voice_silence_stop_ms` 10 → 0, 400 → 500, and `emoji_grid_columns` 2 → 0, 3 → 5.
6. Shortcuts stay out of typing and dialogs. Undo and redo, and every bare key, are ignored when focus is in a text entry or a `dialog[open]` exists; Ctrl S and Ctrl K still work. Extend `test/shortcuts.test.ts`.
7. Shades: dragging the incognito tint to 0 writes the colour at alpha 0, not null; only the reset icon clears it. Test that a drag to 0 and back keeps the chosen colour.
8. Keyboard reach. Decal stickers become buttons with an `aria-label` (arrow keys move the selected one through the same path as a drag). Gradient stops get a key path: Insert or plus on a focused stop adds one beside it, Delete removes it (never below two stops). `PanelHeights` tabs move with Left and Right arrows, or become plain buttons without `role="tab"`. Guard: a source test that fails on `onPointerDown` on any JSX element other than a `button`, unless the element is the board or carries `data-draw`, so a mouse-only control cannot return unnoticed.
9. Image files. `Pick` reads the first bytes and refuses anything `toUrl`'s table does not recognise, with an error naming the file; a file over 10 MB is refused with the limit in the message. `toUrl` no longer labels an unknown file as PNG.
10. Guards that overclaim. `test/css.test.ts`'s raw px scan also covers `src/app.css`; move its raw px (lines 20, 21, 22 and 38) into custom properties. `test/display.test.ts` checks every file that reads `clientX` or `clientY` either uses `toApp` or is listed with its reason (LongPress and SortList compare client px with client rects).
11. Small faults. `Handle` ends its drag when it unmounts mid-drag, so later edits are not lost from history. `loadFavs` returns `[]` for any stored value that is not an array of strings.

Accept: `npm run check`, `npm run build` and `npm run audit` pass. The guards in steps 3, 8 and 10 and the tests in steps 1, 2, 5, 6 and 7 each fail when their fix is reverted once (say which you reverted and the message it gave). This is the last package of Phase 7: the orchestrator then writes the Phase 7 gate checks into the final UAT list in `docs/STATE.md` and stops.

## Phase 8: help, wizards, manual, Ask

Approved by PJ on 14 December 2026 after 70 recorded decisions; the full plan is `docs/plan/P8.md` and is the authority on what each package contains. Each group's package files (`docs/plan/P8.<n>.md`) are written when the group starts.

Package order: P8.1, P8.2, P8.3, P8.4, (stop for PJ: credentials, estimate, go), P8.5, P8.6, P8.7, P8.8, P8.9, P8.10 (Group A gate: generator and the key wizards); P8.11 to P8.18 (Group B gate: hover help); P8.19 (Group C gate: the manual); P8.20 to P8.24 (Group D: the other wizards); P8.25, P8.26 (Group E: Ask); P8.27, P8.28 (Group F: weekly task and the Phase 8 gate).

Rules for this phase: no paid API call without PJ's go for that run and a `--budget`; no API key in a chat, commit, session, export or memory; both WM Keyboard checkouts are read-only.

## Later

- **ADB over WebUSB.** Push a saved file to the phone and open WM Keyboard's import screen from the page. Start with a spike: restoring a full backup may still need a tap on the phone.
- **Windows wrapper.** Only if WebUSB proves unreliable on PJ's hardware.
- **Shortcut settings.** A future package; none of it is built yet. One screen lists every shortcut, and PJ can set or change the keys for each. What can get a shortcut: XOL's own functions (zoom, text size, reset arrangement, colour mode, open, save, undo, fit, and showing or hiding each card) and WM Keyboard features (toggling or stepping a setting such as the number row, switching layout or theme, and jumping to a card). It builds on today's code: `SHORTCUTS` in `src/lib/shortcuts.ts` becomes the default table and PJ's own keys are saved as overrides; the keyboard-shortcuts sheet (`?`) becomes the editor and flags two actions that share a key. Open questions for PJ: which WM Keyboard settings are worth a shortcut, and whether a setting's shortcut toggles it in the open backup or only jumps to its card.

## Baseline code

The baseline that this plan once carried as code was extracted and shipped in P0.1, and
every package since has built on it. It has been removed, because `scripts/extract.mjs`
writes any `file:` block here over the file at that path, and the code in the repository is
now many packages ahead of anything this document could hold. The repository is the source
for code; this document is the source for packages.

`scripts/extract.mjs` therefore now has one job: it regenerates `docs/plan/<ID>.md`, one file
per `### P<n>.<n>` section below. That is safe to run and is how a new package reaches the
agents. The scripts themselves, `extract.mjs`, `gen-schema.mjs` and `make-fixtures.mjs`, live
in `scripts/` and are versioned there.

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

The setup items are done: the repository exists, the NOBBIE stylesheets are in
`src/styles/nobbie/`, the Pages source is set to GitHub Actions, and the phone's minimum
width of 500 dp is in the code. What remains is per session and per gate.

1. Put the three exports in `fixtures/private/` on any machine that should run the full test
   suite. The folder is git-ignored and empty in a fresh container, so three round-trip tests
   do not run there. That is expected and is not a failure.
2. Optionally export one layout on its own and add it to `fixtures/private/`, so the
   single-layout envelope is covered too.
3. Paste the prompt from `docs/KICKOFF.md` into a new session, naming the package to run.
4. At each phase gate, run the gate check on the phone and reply with what passed and what
   did not. The gates are written into `docs/STATE.md` as checklists.

## Kickoff prompt

`docs/KICKOFF.md` holds the prompt to paste into a new session, with Opus at medium effort.
It is kept there rather than here so that it can be corrected without touching this plan.

A session starts from `docs/STATE.md`, not from this file. It reads the two sections
"Directives for every agent" and "Orchestrator loop" above by line range, takes the first
package with no `done` line in the ledger, and runs it. It does not re-extract the baseline,
because there is no longer a baseline here to extract.

## Sources

- [WM Keyboard fork](https://github.com/goldstar-ti/wmkeyboard)
- [XOL repository](https://github.com/goldstar-ti/xol)
- [File formats](https://wmkeyboard.pages.dev/reference/file-formats/)
- [Settings reference](https://wmkeyboard.pages.dev/reference/settings/)
- [NOBBIE design system](https://claude.ai/artifact/JHkSsW3R3TVGJSuKwvd7aU)
