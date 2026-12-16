# XOL (WM Keyboard Studio)

XOL is a static web editor for WM Keyboard exports. Open a backup, a layouts file or a theme file from the phone, change keys, rows, layouts, themes and settings on a large screen, then save the file and import it on the phone again. Nothing is uploaded: the file is read and written in the browser.

Hosted at https://goldstar-ti.github.io/xol/

## Moving files between the phone and XOL

1. In WM Keyboard on the phone, export a backup (`.wmconfig.json`), layouts (`.wmlayouts.json`) or a theme (`.wmtheme.json`).
2. Copy the file to the computer.
3. In XOL, select Open file, or drop the file on the page.
4. Edit. Ctrl Z undoes, and Ctrl S saves the open file.
5. Select Save backup, Save layout or Save theme, copy the saved file to the phone, and import it in WM Keyboard.

Save session keeps your place, including undo history and named versions, as a `.wmstudio.json` file that XOL can reopen. Do not import it on the phone.

## Privacy

A real export holds tokens, a location and learned words. `fixtures/private/` is where you keep your own exports for local checks. It is git-ignored, along with every `*.wm*.json` outside `fixtures/public/`, so it never reaches the repository. Do not paste an export into an issue, a test or a commit. The tests read only the small hand-written files in `fixtures/public/`.

## Scripts

- `npm run dev` starts the editor at http://localhost:5173/xol/ with hot reload.
- `npm run check` runs the linter, the type check and the unit tests. Run it before every commit.
- `npm run build` type-checks and builds the site into `dist/`.

Also: `npm run e2e` builds, then runs the browser smoke test in `e2e/` (run `npx playwright install chromium` once first). `npm run audit` checks the built CSS. Pushing to `main` runs all of these, then deploys to GitHub Pages.

The release checklist for the hosted page is `docs/UAT.md`.

## Design reference

The look of the app comes from `docs/design/workbench/`. Read `SPEC.md` there for the rules, `tokens.css` for the `--wb-*` tokens, and `regions/` and `widgets/` for each card as drawn. Every colour, size and space in the app is one of those tokens, and controls use the `wb-*` classes in `src/styles/`.

The help text and screenshots under `manual/` and `public/manual/` are the WM Keyboard manual, MIT licensed, © 2026 Wasi Master (see `manual/LICENSE.md`). Refresh them with `npm run manual -- <path to a wmkeyboard checkout>`.

The Manual card (Help group, or press `g`) reads that manual inside the editor, with contents, search, a concept guide and glossary, and the same reading controls as help. A pinned help panel has a Manual tab too.
