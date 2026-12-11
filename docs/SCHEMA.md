# Schema facts

Source paths are relative to `../wmkeyboard-src`. K = `core/language/src/main/java/com/wasimaster/wmkeyboard/core/layout`, S = `core/settings/src/main/java/com/wasimaster/wmkeyboard/core/settings`, UI = `feature/ime/src/main/java/com/wasimaster/wmkeyboard/ime/ui`.

## Geometry

- A key's width is a weight. Keys in a row share the row's width in proportion to `width`: K/KeyboardLayout.kt:95.
- The grid width is the most common row width, ties to the wider, not the widest: K/KeyboardLayout.kt:1006.
- A row under a spanning key counts that key's width as well: K/RowSpan.kt:75.
- A narrower row is centred by a spacer of (grid - row width) / 2 each side: K/KeyboardLayout.kt:1025, UI/KeyboardScreen.kt:27002.
- A wider row has no spacer, so its keys shrink to fit the board: K/KeyboardLayout.kt:1020, UI/KeyboardScreen.kt:27002.
- A short row with exactly one space key gets the slack added to the space key instead of being centred: K/KeyboardLayout.kt:1049.
- The grid width comes from the layout, not from the number row: UI/KeyboardScreen.kt:22786.
- Horizontal key gap is 2.5 dp each side of a key, times `key_gap_scale` and the layout's column scale: UI/KeyboardScreen.kt:29480, 29490.
- Vertical key gap is 4 dp each side of a key, times `key_gap_scale` and the layout's row scale: UI/KeyboardScreen.kt:29481, 29492.
- The visible gap between keys is therefore 5 dp across and 8 dp down at scale 1: UI/KeyboardScreen.kt:27304.
- A row is `key_height` + 2 x vertical gap tall, and the key fills the row less the padding: UI/KeyboardScreen.kt:27303, 30467.
- A key with `rowSpan` n is n rows tall, counting each row's gap: K/KeyboardLayout.kt:106, UI/KeyboardScreen.kt:30467.
- The key block has 1.5 dp padding left and right and 2 dp above and below: UI/KeyboardScreen.kt:29664, 29712, 25142.
- Side padding is a share of the screen width, 0 to 0.3 each side, and shrinks the board: UI/KeyboardScreen.kt:3267, 3268, 3271.
- Side padding keys are `side_pad_scale`, `side_pad_left_scale`, `side_pad_right_scale`: S/SettingsRepository.kt:14523, 14524, 14525, 17943.
- A theme can set `sidePadScale`, `sidePadLeftScale` and `sidePadRightScale` (left and right win): core/theme/src/main/java/com/wasimaster/wmkeyboard/core/theme/ThemeSpec.kt:680, 681, 682.
- Per-row heights exist (`rowHeights` on a layer); XOL does not draw them yet: UI/KeyboardScreen.kt:30460.
- Defaults: `key_height` 48 dp (S/SettingsRepository.kt:4578), `number_row_height` 42 dp (4579), `toolbar_height` 44 dp (4942), `key_gap_scale` 1 (4626), `number_row` true (4730).
- `number_row_height` of 0 or absent follows `key_height` when that is set: S/SettingsRepository.kt:16270.
- Setting keys: `key_height` 13969, `number_row_height` 13970, `toolbar_height` 15044, `key_gap_scale` 14071.

## Keys

- `Key` is both the stored and the rendered type: K/KeyboardLayout.kt:88.
- Float: `width` 95, `labelScale` 279, `hintScale` 286, `hintShiftXDp` 292, `hintShiftYDp` 293, `labelShiftY` 300, `flickScale` 306, `flickInsetDp` 311 (all but `width` nullable).
- Int: `rowSpan` 106 (default 1), `alternateColumns` 146 (default 0, 0 follows the setting), `actionAlternatesAt` 424 (nullable).
- Strings and lists: `label` 90, `output` 91, `shiftLabel` 93, `longPress` 109, `shiftText` 450, `multitap` 402, `spaceCycle` 259.
- Maps keyed by direction: `flick` 207, `flickShift` 227, `flickActions` 237, `flickReturn` 249. Directions are `left`, `up`, `right`, `down`, `up_left`, `up_right`, `down_left`, `down_right`: K/KeyboardLayout.kt:17.
- A span past the last row is clamped, not rejected: K/KeyboardLayout.kt:106.
- `showOn` is the enum `KeyScreen`, default `ALWAYS`, values `ALWAYS`, `PORTRAIT`, `LANDSCAPE`: K/KeyboardLayout.kt:108, 1309.
- `role` is the nullable enum `KeyRole`, values `Period`, `Comma`, `Plain`: K/KeyboardLayout.kt:150, K/KeyActions.kt:1017.
- Nullable strings: `icon` 157, `iconHint` 163, `hint` 171, `letters` 338 (default null, text such as `abc`): K/KeyboardLayout.kt.
- Booleans, default false: `hideHint` 183, `forceHint` 198, `bendsVowels` 215, `iconBesideLabel` 345, `repeatOnHold` 367, `kanaVariantWhileComposing` 382, `holdAsLaidOut` 467, `actionAlternatesFirst` 131: K/KeyboardLayout.kt.
- `actionAlternates` is a list of `KeyAlternate` (default empty): K/KeyboardLayout.kt:118, K/KeyActions.kt:706.
- `holdAction` is a nullable `KeyAlternate`: K/KeyboardLayout.kt:441.
- `clipboardAction` is the nullable enum `ClipboardKeyAction`, values `SELECT_ALL`, `COPY`, `PASTE`, `CUT`, `UNDO`, `REDO`: K/KeyboardLayout.kt:148, K/KeyActions.kt:984.

## Actions

- The discriminator is `type`: K/json/LayoutJsonSchema.kt:151.
- An unrecognised type decodes to `unknown` and keeps its tag: K/KeyActions.kt:535.
- No extra fields: `text` 46, `shift` 48, `caps_lock` 60, `shift_off` 70, `delete` 72, `forward_delete` 83, `space` 85, `enter` 87, `newline` 103, `editor_action` 118, `symbols` 121, `letters` 124, `language_switch` 126, `input_method_picker` 143, `emoji` 163, `toolbox` 170, `numpad` 180, `fn` 329, `kana_variant` 336, `add_stroke` 345, `double_consonant` 352, `reading_column` 365, `han_script` 374, `morse_dot` 413, `morse_dash` 416, `none` 474.
- One string `id`: `switch_input_method` 159, `layout` 231 (`id`), `mode` 280, `plugin` 289.
- `layer` takes `layer` (string): 261.
- `tool` takes `tool` (a tool name) and optional `custom`: 203.
- `mod` takes `key` (a modifier name): 302.
- `send_key` takes `keyCode` (Int) and `meta` (Int, default 0): 314.
- `broadcast` takes `action` (string): 388.
- `braille_dot` takes `dot` (Int) and `release` (boolean, default false): 403.
- `keyman_key` takes `vkey` (Int), `modifiers` (Int), `nextLayer`, `id`, `text`, `longPress`, `flick`, `multitap`: 460.
- `field` takes `kind`: 495.
- `edit` takes `op`: 514. `edit_sequence` takes `ops` (list): 521.
- All lines above are in K/KeyActions.kt.

## Restore

- A settings restore merges: each entry in the file is written, and a key absent from the file is left as it is: S/SettingsRepository.kt:23588, 25122.
- Only sync can delete a key, and a restore cannot: S/SettingsRepository.kt:29236.
- The file's settings section is a typed map of `{ type, value }`: S/SettingsBackup.kt:431, 454.
- Types written back are `boolean`, `int`, `long`, `float`, `double`, `string`, `stringSet`: S/SettingsBackup.kt:454.
- A restore is read back and rolled back if the settings no longer load: S/SettingsRepository.kt:23591.

## Toolbar

- `disabled_tools` is a comma-separated list of tool names (`ToolbarTool.name`); unknown names are dropped: S/SettingsRepository.kt:19552, 19555, 15174.
- `toolbox_order` is read through `decodeToolKeys` and completed with any missing tools: S/SettingsRepository.kt:16443, 19582, 15175.
- Open: the `ToolKey` text format and `completedToolOrder` are not in the sparse checkout, so the exact `toolbox_order` entries are unconfirmed. Keep the stored string unchanged unless a tool is moved.
- Number row keys: `number_row` (14173), `number_row_height` (13970), `number_row_in_symbols` (14512), `number_row_on_keypad` (14513), `number_row_hints` (14511), `number_row_shift_symbols` (14510).
- Arrow row keys: `arrow_row` 14514, `arrow_row_order` 14515, `arrow_row_on_top` 14516, `arrow_row_height` 14517.
- `arrow_row_order` is a comma-separated list of arrow key names; unknown names are dropped and missing ones are appended: S/ArrowRow.kt:19.
- Row order of letter rows is the layout's own `rows` array. No setting reorders it.

## Manual pages

Under `docs/src/content/docs/reference/settings/`: about, accessibility, addons, app-lock, appearance, backup, data-saver, dictionaries, emoji, extensions, floating-button, fonts, icons, index, keymaps, keypress, languages, layout, modes, permissions, phone-formats, privacy, rows, selection-actions, servers, share-sheet, statistics, themes, tools, typing.
