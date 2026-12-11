# CSS override audit

`npm run audit` serves `dist/` in headless Chrome, opens each fixture in `fixtures/public/` on every tab, and checks each declaration in `src/app.css` against computed style. It fails when another rule beats an app declaration. Run `npm run build` first. Set `CHROME` if Chrome is not at `/usr/bin/google-chrome` or in the Playwright cache.

## Allowed overrides

One line each, in the form: `` - `selector` `property`: why ``. The selector is one comma-separated part of the rule, exactly as written in `src/app.css`.

- `.xo-canvas` `overflow`: the later `.xo-fill > .xo-stage > .xo-canvas` rule makes the canvas grow instead of scroll.
- `.xo-split` `grid-template-columns`: the later `.xo-split:has(> nav)` rule swaps the column widths for the settings layout.
- `.xo-field > span` `color`: the later `.xo-row[data-set] .xo-field > span` rule tints a label whose value is set.
