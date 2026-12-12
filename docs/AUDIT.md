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

The audit fails on any breach, on every fixture and tab at both widths.

- Vertical space comes only from a stack's `gap`, never from a child's margin (`.xo-pane`, `.xo-block`, `.xo-list`, `.xo-widget-body` and `.xo-fill` zero their children's vertical margins).
- A stack spaces separate groups by `--nb-space-4` (`.xo-pane`, `.xo-widget-body`, `.xo-fill`) and items within a group by `--nb-space-2` (`.xo-block`).
- A list (`.xo-list`, a `ul.xo-sortlist`) has no gap. Each `.xo-row` owns its padding and divider, and rows sharing a parent must be the same height (rows holding a textarea are exempt).
- Every `.xo-row` and `.xo-field` is at least `--nb-control-h` tall, so a text-only row matches a row of buttons.
- Every `.ng-btn`, `.ng-input` and `.ng-select` inside a widget body or a page split is one height, `--nb-control-h` (`.ng-btn-sm` is set to it in `src/app.css`). The key canvas, the keyboard and the phone preview are exempt.
- Buttons that are alternatives to each other sit in one `.xo-equal` grid and must be the same width.

## Allowed ghost buttons

One line each, in the form: `` - ghost `selector`: why ``. A bare `.ng-btn` inside the selector is allowed.

- ghost `header.ng-toolbar`: the save group is the toolbar idiom beside the primary Save backup.
