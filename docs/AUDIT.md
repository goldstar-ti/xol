# CSS override audit

`npm run audit` serves `dist/` in headless Chrome, drives it in real time over the DevTools protocol, opens each fixture in `fixtures/public/` on every tab, and checks each declaration in the app layer (`src/app.css`, `src/styles/app-shell.css`, `src/styles/app-cards.css`, as `src/styles/index.css` imports them) against computed style. It fails when another rule beats an app declaration. Run `npm run build` first. Set `CHROME` if Chrome is not at `/usr/bin/google-chrome` or in the Playwright cache. It takes about 90 seconds. Do not go back to `--virtual-time-budget` with `--dump-dom`: virtual time runs timers ahead of rendering, so the settle check saw stale frames as flicker on CI, and Chrome could dump the page before the probe finished.

## Allowed overrides

One line each, in the form: `` - `selector` `property`: why ``. The selector is one comma-separated part of the rule, exactly as written in `src/app.css`.

- `.xo-canvas` `overflow`: the later `.xo-fill > .xo-stage > .xo-canvas` rule makes the canvas grow instead of scroll.
- `.xo-split` `grid-template-columns`: the later `.xo-split:has(> nav)` rule swaps the column widths for the settings layout.
- `.xo-field > span` `color`: the later `.xo-row[data-set] .xo-field > span` rule tints a label whose value is set.

## Layout checks

The audit also runs these on every fixture and tab at 1280 and 1920 wide, and fails on any of them:

- A `.ng-btn` without a variant (`ng-btn-primary`, `-quiet`, `-danger`, `-secondary`, `-link` or `-subtle`).
- A ghost button that is the first child of its container, with its label more than 1px from the container's content edge.
- A page wider than the window (`scrollWidth` above `clientWidth`).
- A preview scene (`.xo-scene`, `.xo-tw`) drawn shorter than its `--xo-scene-h` or `--xo-tw-h`, or a card whose preview does not fit at its size, so its body scrolls. A scene card's body is full bleed (no padding, no gap), as in `docs/design/workbench/widgets/`: the card is 38 px of chrome plus its content, and its height lives in `src/lib/arrangement.json` (or the registry, for a card with no designed spot). Every fixed-height box that clips sets `flex: none`; `test/css.test.ts` enforces that.

## Spacing contract

The audit fails on any breach, on every fixture and tab at both widths. Before the first sweep it seeds a saved session, so the page opens with the resume notice over the drop area, and it loads a broken file twice, so the error notice is checked over the drop area and over the card stage.

- The shell (`main.xo-shell`) owns all space around and between its bands (top bar, notices, drop area, card stage): its padding is the inset, its `gap` the only space between bands. A band brings no margin, and a band that draws nothing (no border, fill or shadow) has no block padding. Every band spans the shell's inset; the card stage alone is full bleed, so the canvas scrolls edge to edge, and its bar re-insets itself. Two bands that are not one shell gap apart fail.
- Vertical space comes only from a stack's `gap`, never from a child's margin. Every flex column is a stack, whatever its class, so a new container is covered without being listed; `.xo-shell`, `.xo-pane`, `.xo-block`, `.xo-list`, `.xo-widget-body` and `.xo-fill` zero their children's vertical margins. Exemptions are listed under Allowed margins.
- Two drawn boxes (border, fill or shadow) stacked one above the other with no space between fail, wherever they are: they read as one box. Stacks designed to share an edge are listed under Allowed flush stacks.
- A stack spaces separate groups by `--nb-space-4` (`.xo-pane`, `.xo-widget-body`, `.xo-fill`) and items within a group by `--nb-space-2` (`.xo-block`).
- A list (`.xo-list`, a `ul.xo-sortlist`) has no gap. Each `.xo-row` owns its padding and divider, and rows sharing a parent must be the same height (rows holding a textarea are exempt).
- Every `.xo-row` and `.xo-field` is at least `--nb-control-h` tall, so a text-only row matches a row of buttons.
- Every `.ng-btn`, `.ng-input` and `.ng-select` inside a widget body or a page split is one height, `--nb-control-h` (`.ng-btn-sm` is set to it in `src/app.css`). The key canvas, the keyboard and the phone preview are exempt.
- Buttons that are alternatives to each other sit in one `.xo-equal` grid and must be the same width.

## Allowed ghost buttons

One line each, in the form: `` - ghost `selector`: why ``. A bare `.ng-btn` inside the selector is allowed.

- ghost `header.ng-toolbar`: the save group is the toolbar idiom beside the primary Save backup.

## Allowed margins

One line each, in the form: `` - margin `selector`: why ``. A child matching the selector may have a vertical margin in its stack. `test/css.test.ts` fails on any other app rule that sets a vertical margin, unless it is absolutely positioned or the margin is `auto`.

- margin `.xo-ls-keymock`: the margin is room for the hint-corner dots drawn outside the mock key; the stack's gap spaces the group.
- margin `.xo-bd-s`: a sample in the Borders preview scene, centred in its fixed stage row; the scene is a drawing, not a stack.

## Allowed flush stacks

One line each, in the form: `` - flush `selector`: why ``. Drawn children of a parent matching the selector may stack with no space between.

- flush `.xo-list`: list rows share their dividers.
- flush `.xo-sortlist`: list rows share their dividers.
- flush `.xo-stack`: the keyboard's row stripes are one drawing.
- flush `.xo-keys`: the keys table's toolbars are bands ruled off above the table.
- flush `.xo-ktable`: the keys table's header and rows share their rules.
- flush `.xo-pstack`: the panel-heights preview is one drawing of stacked bands.
- flush `section:has(> .wb-head)`: a workbench section's header rule sits directly on its rows, as in `docs/design/workbench/`.
