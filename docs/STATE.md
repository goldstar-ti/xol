XOL state ledger
P0.1 done 38216b3 | bootstrap, schema gen, fixtures, deploy | settings: 1831, theme fields: 143, 9 tests
P0.2 done 8a34352 | schema facts, geom rules from source, 18 tests | gap: ToolKey format not in checkout; number row grid width unconfirmed; rowHeights and keyboard_width_percent not modelled
P0.3 done cd9f833 | canvas widgets, layout rename, save picker, WMKS wordmark, 42 tests | gap: keyboard zoom assumes 48 px padding; at 1280 wide the canvas scrolls sideways

## Gate: Phase 0 (passed: PJ imported a saved layout through Layout & size → Import a layout)
- [x] Open https://goldstar-ti.github.io/xol/ on the computer.
- [x] Open the real backup.
- [x] Drag a key to another row.
- [x] Select **Save layout** and download the file.
- [x] Import the downloaded file on the S26 Ultra and confirm the moved key shows and nothing else changed.
- [x] Reply with what passed and what did not. Next package: P1.1.

## Later
- Customise the UI (PJ, 2026-12-11)
