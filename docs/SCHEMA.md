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
- The config envelope is `format` "wmkeyboard-config" (`FORMAT`, ConfigBackup.kt:45) and `version` 1 (`VERSION = 1`, ConfigBackup.kt:46), written with `appVersion`, `appVersionName` and `sections`: ConfigBackup.kt:241.
- The phone writes a bundle of the chosen sections only; a section not chosen is skipped: ConfigBackup.kt:223-228.
- A parsed bundle knows which sections it carries: `Parsed.has(section)`, ConfigBackup.kt:414.
- Sections other than settings restore by replacing what is there: ConfigBackup.kt:433.
- Open: the code that calls `has` and so skips an absent section is not in the sparse checkout, so a file with only `sections.settings` is assumed, not confirmed, to leave the other sections alone.
- XOL's partial backup (Start a backup on a layouts file) writes only `sections.settings`, holding just the settings set in XOL, and no `custom_layouts`: `custom_layouts` is one setting holding every layout, so writing it would replace all the layouts on the phone.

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

## Preview fields

Added for the Workbench widgets (P6.0). Extra source prefixes: T = `core/theme/src/main/java/com/wasimaster/wmkeyboard/core/theme`. Each line gives the type, the default, the range the source enforces and the unit, then `file:line` for the default followed by the range or clamp. "no default (null)" means the setting is absent until written; "range none found" means the checkout has no clamp. The checkout holds `core/settings`, `core/theme`, `core/language` and `feature/ime` only, so values defined in `core.gesture`, `core.ui` and the voice module are "not found in the checkout". Sizes of text are in sp where noted.

### Settings keys

- `ai_button_x`: float, no default (null), range none found; legacy; migrated to summon_button_x when only the AI button was on: S/SettingsRepository.kt:13986, S/SettingsRepository.kt:22794
- `ai_button_y`: float, no default (null), range none found; legacy; migrated to summon_button_y: S/SettingsRepository.kt:13987, S/SettingsRepository.kt:22795
- `arrow_row_height`: int, default 0, range 0 to 80, dp; 0 borrows the number row height; stored values under 20 become 0, slider is 20 to 80: S/SettingsRepository.kt:12075, S/SettingsRepository.kt:12475, S/SettingsRepository.kt:26178
- `backspace_char_step_dp`: int, default 20, range 8 to 48, dp: S/SettingsRepository.kt:8694, S/SettingsRepository.kt:20847
- `backspace_word_step_dp`: int, default 72, range 32 to 120, dp: S/SettingsRepository.kt:8653, S/SettingsRepository.kt:20781
- `board_corner_bottom`: int, default 0, range 0 to 40, dp; 0 is square: S/SettingsRepository.kt:11791, S/SettingsRepository.kt:8939
- `board_corner_top`: int, default 0, range 0 to 40, dp; 0 is square: S/SettingsRepository.kt:11789, S/SettingsRepository.kt:8939
- `board_inverse_corner`: int, default 0, range 0 to 40, dp: S/SettingsRepository.kt:11803, S/SettingsRepository.kt:8939
- `board_corners`: stringSet, default all four; names TOP_LEFT, TOP_RIGHT, BOTTOM_LEFT, BOTTOM_RIGHT: S/SettingsRepository.kt:11793, S/SettingsRepository.kt:8920
- `bottom_padding`: int, no default (null), range 0 to 160, dp; null follows the device: S/SettingsRepository.kt:4586, S/SettingsRepository.kt:14797, S/SettingsRepository.kt:23338
- `bottom_row_height`: int, default 0, range 0 to 96, dp; 0 follows the key height; slider is 32 to 96: S/SettingsRepository.kt:12096, S/SettingsRepository.kt:12463, S/SettingsRepository.kt:26211
- `clipboard_grid_columns`: int, default 2, range 1 to 4: S/SettingsRepository.kt:9939, S/SettingsRepository.kt:9647
- `clipboard_panel_extra_height_dp`: int, default 0, range 0 to 600, dp: S/SettingsRepository.kt:10195, S/SettingsRepository.kt:9675
- `double_space_window_ms`: int, default 400, range 50 to 800, ms: S/SettingsRepository.kt:8517, S/SettingsRepository.kt:20718
- `emoji_grid_cell_size`: int, default 44, range 36 to 64, dp: S/SettingsRepository.kt:10250, S/SettingsRepository.kt:10573
- `emoji_grid_columns`: int, default 0, range 0 to 14; 0 is automatic, otherwise 5 to 14: S/SettingsRepository.kt:10264, S/SettingsRepository.kt:10585, S/SettingsRepository.kt:13751
- `emoji_grid_emoji_size`: int, default 28, range 20 to 36, dp: S/SettingsRepository.kt:10294, S/SettingsRepository.kt:10594
- `emoji_grid_row_height`: int, default 0, range 0 to 72, dp; 0 fits, otherwise 36 to 72: S/SettingsRepository.kt:10272, S/SettingsRepository.kt:10588, S/SettingsRepository.kt:13755
- `emoji_panel_extra_height_dp`: int, default 0, range 0 to 400, dp: S/SettingsRepository.kt:10473, S/SettingsRepository.kt:10522
- `emoji_tab_min_width`: int, default 40, range 24 to 48, dp: S/SettingsRepository.kt:10256, S/SettingsRepository.kt:10576
- `flick_distance_dp`: int, default 22, range 8 to 48, dp: S/SettingsRepository.kt:11748, S/SettingsRepository.kt:8942
- `flick_reach_pct`: int, default 141, range 80 to 200, %; percent of the key diagonal; past it the stroke is a glide: S/SettingsRepository.kt:11756, S/SettingsRepository.kt:8948
- `floating_button_corner_roundness`: int, default 0, range 0 to 100, %; 0 leaves a polygon pointed, 100 rounds each corner halfway; circles have no corners: S/SummonButtonSettings.kt:107, S/FloatingAction.kt:355
- `floating_button_idle_opacity`: float, default 0.45, range 0.15 to 1: S/SummonButtonSettings.kt:143, S/SettingsRepository.kt:23011
- `floating_button_menu_gap`: int, default 22, range 8 to 96, dp: S/SummonButtonSettings.kt:86, S/FloatingAction.kt:352
- `floating_button_menu_item_size`: int, default 52, range 36 to 80, dp: S/SummonButtonSettings.kt:113, S/FloatingAction.kt:358
- `floating_button_opacity`: float, default 0.92, range 0.3 to 1: S/SummonButtonSettings.kt:136, S/SettingsRepository.kt:23003
- `floating_button_pill_length`: int, default 72, range 24 to 200, dp: S/SummonButtonSettings.kt:129, S/FloatingAction.kt:370
- `floating_button_pill_thickness`: int, default 6, range 2 to 16, dp: S/SummonButtonSettings.kt:127, S/FloatingAction.kt:367
- `floating_button_size`: int, default 52, range 40 to 72, dp: S/SummonButtonSettings.kt:96, S/FloatingAction.kt:349
- `floating_height_scale`: float, default 1, range 0.6 to 1.6, x: S/SettingsRepository.kt:4396, S/SettingsRepository.kt:23054
- `floating_width`: int, default 320, range 240 to 500, dp: S/SettingsRepository.kt:4394, S/SettingsRepository.kt:23046
- `floating_x`: float, default 0.5, range 0 to 1; fraction of the screen: S/SettingsRepository.kt:4397, S/SettingsRepository.kt:23065
- `floating_y`: float, default 1, range 0 to 1; fraction of the screen: S/SettingsRepository.kt:4398, S/SettingsRepository.kt:23066
- `font_axes`: string, default empty map; JSON of font id (`installed:<id>`, `google:<Name>`, `default`) to FontAxesSpec `{ keys: {axis: value}, hints?, strip?, popup? }`, a role left out follows keys, unknown keys ignored on read: S/SettingsRepository.kt:4657, S/SettingsRepository.kt:16300, S/FontAxesSettings.kt:21, T/FontAxesSpec.kt:22
- `font_scale`: float, default 1, range 0.7 to 2, x: S/SettingsRepository.kt:4628, S/SettingsRepository.kt:5959
- `full_bleed_extra_height_dp`: int, default 0, range -400 to 400, dp: S/SettingsRepository.kt:12414, S/SettingsRepository.kt:10567
- `gallery_columns`: int, default 4, range 2 to 6: S/GallerySettings.kt:54, S/GallerySettings.kt:118, S/GallerySettings.kt:119
- `gesture_end_radius`: float, no default (null), range 0.5 to 4, x; key widths; default is GlideBeam.Tuning.DEFAULT, not in the checkout: S/SettingsRepository.kt:11200, S/SettingsRepository.kt:10619
- `gesture_loop_radius`: float, no default (null), range 0.35 to 1, x; key widths; default not in the checkout: S/SettingsRepository.kt:11271, S/SettingsRepository.kt:10669
- `gesture_near_radius`: float, no default (null), range 0.5 to 4, x; key widths; default not in the checkout: S/SettingsRepository.kt:11207, S/SettingsRepository.kt:10619
- `gesture_one_finger_distance_dp`: int, default 64, range 24 to 96, dp: S/SettingsRepository.kt:10829, S/OneFingerSwipePrefs.kt:15
- `gesture_start_radius`: float, no default (null), range 0.5 to 4, x; key widths; default not in the checkout: S/SettingsRepository.kt:11193, S/SettingsRepository.kt:10619
- `gesture_trail_duration_ms`: int, default 350, range 100 to 1200, ms: S/SettingsRepository.kt:11056, S/SettingsRepository.kt:27309
- `gesture_trail_opacity`: float, default 0.55, range 0 to 1: S/SettingsRepository.kt:11058, S/SettingsRepository.kt:27313
- `gesture_trail_width_dp`: float, default 10, range 2 to 24, dp: S/SettingsRepository.kt:11054, S/SettingsRepository.kt:27306
- `gesture_two_thumb_one_letter_pause_ms`: int, default 350, range 100 to 1500, ms: S/SettingsRepository.kt:10746, S/SettingsRepository.kt:1764
- `gesture_two_thumb_pause_ms`: int, default 350, range 100 to 1500, ms: S/SettingsRepository.kt:10728, S/SettingsRepository.kt:1764
- `gesture_two_thumb_retract_window_ms`: int, default 700, range 0 to 3000, ms: S/SettingsRepository.kt:10754, S/SettingsRepository.kt:1770
- `gesture_two_thumb_tap_pause_ms`: int, default 350, range 100 to 1500, ms; falls back to gesture_two_thumb_pause_ms: S/SettingsRepository.kt:10736, S/SettingsRepository.kt:16917
- `gesture_word_preview_offset_x`: int, default 0, range -80 to 80, dp: S/SettingsRepository.kt:11088, S/SettingsRepository.kt:27325
- `gesture_word_preview_offset_y`: int, default 56, range 0 to 160, dp: S/SettingsRepository.kt:11079, S/SettingsRepository.kt:27322
- `gif_per_row`: int, default 3, range 1 to 6: S/SettingsRepository.kt:4245, S/SettingsRepository.kt:4298
- `globe_typing_guard_ms`: int, default 0, range 0 to 1000, ms; 0 is off: S/SettingsRepository.kt:11781, S/SettingsRepository.kt:8951
- `handwriting_commit_delay`: int, default 700, range 300 to 2000, ms: S/SettingsRepository.kt:4431, S/SettingsRepository.kt:20357
- `handwriting_panel_extra_height`: int, default 0, range 0 to 400, dp: S/SettingsRepository.kt:8886, S/SettingsRepository.kt:10522
- `handwriting_pen_color`: long, no default (null); ARGB; null follows the theme: S/SettingsRepository.kt:8883
- `handwriting_pen_width`: float, default 4, range 1 to 12, dp: S/SettingsRepository.kt:8881, S/SettingsRepository.kt:8877
- `haptic_amplitude`: int, default 255, range 1 to 255: S/SettingsRepository.kt:1459, S/SettingsRepository.kt:25593
- `haptic_strength`: int, default 15, range 5 to 60, ms: S/SettingsRepository.kt:1457, S/SettingsRepository.kt:25590
- `high_contrast_keys`: boolean, default false: S/SettingsRepository.kt:2251
- `hint_corner`: string, default TOP_END; options TOP_START, TOP_CENTER, TOP_END, BOTTOM_START, BOTTOM_CENTER, BOTTOM_END: S/SettingsRepository.kt:11886, S/SettingsRepository.kt:11521
- `hint_font_scale`: float, default 1, range 0.5 to 3, x: S/SettingsRepository.kt:11866, S/SettingsRepository.kt:27545
- `incognito_tint`: long, no default (null); ARGB; null is off: S/SettingsRepository.kt:11561
- `key_debounce_ms`: int, default 0, range 0 to 500, ms: S/SettingsRepository.kt:2267, S/SettingsRepository.kt:25792
- `key_font_id`: string, default default: S/SettingsRepository.kt:4634
- `key_gap_column_scale`: float, default 1, range 0 to 2, x: S/SettingsRepository.kt:12125, S/SettingsRepository.kt:12457
- `key_gap_row_scale`: float, default 1, range 0 to 2, x: S/SettingsRepository.kt:12127, S/SettingsRepository.kt:12457
- `key_gap_scale`: float, default 1, range 0 to 2, x: S/SettingsRepository.kt:4626, S/SettingsRepository.kt:23347
- `key_height`: int, default 48, range 24 to 100, dp: S/SettingsRepository.kt:4578, S/SettingsRepository.kt:14795, S/SettingsRepository.kt:14796
- `key_popup_floating_height`: int, default 65, range 32 to 160, dp; height of the detached bubble; the setter writes whichever style is on: S/SettingsRepository.kt:426, S/SettingsRepository.kt:25767
- `key_popup_height`: int, default 110, range 32 to 160, dp; height of the on-key bubble: S/SettingsRepository.kt:424, S/SettingsRepository.kt:25767
- `key_popup_max_duration`: int, default 750, range 400 to 2000, ms: S/SettingsRepository.kt:408, S/SettingsRepository.kt:25641
- `key_popup_min_duration`: int, default 140, range 0 to 300, ms: S/SettingsRepository.kt:399, S/SettingsRepository.kt:25638
- `key_popup_offset_x`: int, default 0, range -64 to 64, dp: S/SettingsRepository.kt:448, S/SettingsRepository.kt:25749
- `key_popup_offset_y`: int, default 10, range 0 to 96, dp: S/SettingsRepository.kt:439, S/SettingsRepository.kt:25746
- `key_popup_preview_radius`: int, default -1, range -1 to 40, dp; -1 follows key_popup_radius and the theme popup radius: S/SettingsRepository.kt:507, S/SettingsRepository.kt:1620
- `key_popup_preview_width_scale`: float, default 1, range 0.6 to 2, x; multiple of the default bubble width: S/SettingsRepository.kt:500, S/SettingsRepository.kt:1614
- `key_popup_radius`: int, default 12, range 0 to 40, dp: S/SettingsRepository.kt:474, S/SettingsRepository.kt:25653
- `key_repeat_interval`: int, no default (null), range 20 to 200, ms; legacy fallback for key_repeat_delete (default 50) and key_repeat_space (default 100): S/SettingsRepository.kt:17738, S/SettingsRepository.kt:17743, S/SettingsRepository.kt:652, S/SettingsRepository.kt:682, S/SettingsRepository.kt:29292, S/SettingsRepository.kt:29304
- `key_repeat_start_delay`: int, default 300, range 150 to 3000, ms: S/SettingsRepository.kt:709, S/SettingsRepository.kt:29313
- `key_sound_pitch_variation`: float, default 0, range 0 to 0.2: S/SettingsRepository.kt:1365, S/SettingsRepository.kt:20068
- `key_sound_volume`: float, default 0.5, range 0.05 to 2: S/SettingsRepository.kt:1335, S/SettingsRepository.kt:20034
- `keyboard_width_percent`: int, default 100, range 50 to 100, %: S/SettingsRepository.kt:4619, S/SettingsRepository.kt:23332
- `launcher_grid_columns`: int, default 0, range 0 to 8; 0 is automatic, otherwise 3 to 8: S/SettingsRepository.kt:6882, S/SettingsRepository.kt:6936, S/SettingsRepository.kt:6937
- `launcher_icon_size`: int, default 42, range 30 to 60, dp: S/SettingsRepository.kt:6884, S/SettingsRepository.kt:6938, S/SettingsRepository.kt:6939
- `long_press_delay`: int, default 300, range 100 to 3000, ms: S/SettingsRepository.kt:4893, S/SettingsRepository.kt:29289
- `media_grid_columns`: int, default 3, range 2 to 5: S/SettingsRepository.kt:10288, S/SettingsRepository.kt:18133
- `media_grid_spacing`: int, default 4, range 0 to 12, dp: S/SettingsRepository.kt:4249, S/SettingsRepository.kt:4304
- `multitap_timeout_ms`: int, default 1000, range 300 to 3000, ms: S/SettingsRepository.kt:11608, S/SettingsRepository.kt:27444
- `number_row`: boolean, default true: S/SettingsRepository.kt:4730
- `number_row_height`: int, default 42, range 0 to 100, dp; 0 follows the key height; stored values under 24 become 0: S/SettingsRepository.kt:4579, S/SettingsRepository.kt:22669, S/SettingsRepository.kt:17942
- `number_row_hints`: boolean, default true: S/SettingsRepository.kt:11925
- `number_row_in_symbols`: boolean, default true: S/SettingsRepository.kt:12042
- `number_row_on_keypad`: boolean, default true: S/SettingsRepository.kt:12055
- `number_row_shift_symbols`: boolean, default false: S/SettingsRepository.kt:11920
- `panel_over_keys_extra_height_dp`: int, default 0, range 0 to 400, dp: S/SettingsRepository.kt:12406, S/SettingsRepository.kt:10560
- `photo_key_opacity`: float, default 0.62, range 0.2 to 1: S/RotatingBackground.kt:198, S/PhotoBackgroundSettings.kt:132, S/SettingsRepository.kt:22389
- `popup_font_scale`: float, default 1, range 0.7 to 1.6, x: S/SettingsRepository.kt:410, S/SettingsRepository.kt:25675
- `privacy_shade_opacity`: float, default 0.94, range 0.5 to 1: S/PrivacyShadeSettings.kt:69, S/PrivacyShadeSettings.kt:70
- `privacy_shade_photo_opacity`: float, default 0.5, range 0.1 to 1: S/PrivacyShadeSettings.kt:71, S/PrivacyShadeSettings.kt:72
- `shift_caps_lock_ms`: int, default 350, range 150 to 600, ms: S/SettingsRepository.kt:12172, S/SettingsRepository.kt:12460
- `snippet_grid_columns`: int, default 2, range 1 to 6: S/SettingsRepository.kt:13121, S/SettingsRepository.kt:26137
- `space_cursor_step_dp`: int, default 16, range 4 to 32, dp: S/SettingsRepository.kt:8538, S/SettingsRepository.kt:20727
- `space_cursor_top_speed`: int, default 4, range 2 to 16: S/SettingsRepository.kt:8567, S/SettingsRepository.kt:20778
- `space_hold_delay_ms`: int, default 0, range 0 to 1500, ms: S/SettingsRepository.kt:8550, S/SettingsRepository.kt:20724
- `space_swipe_distance_dp`: int, default 12, range 6 to 60, dp: S/SettingsRepository.kt:8545, S/SettingsRepository.kt:8945
- `split_gap_percent`: int, default 12, range 5 to 60, %: S/SettingsRepository.kt:4588, S/SettingsRepository.kt:22676
- `split_left_width`: int, default 100, range 40 to 100, %: S/SettingsRepository.kt:827, S/SettingsRepository.kt:854
- `split_left_x`: float, no default (null), range 0 to 1; absent until the half is dragged: S/SettingsRepository.kt:26258, S/SettingsRepository.kt:26267
- `split_left_y`: float, no default (null), range 0 to 1; absent until the half is dragged: S/SettingsRepository.kt:26259, S/SettingsRepository.kt:26268
- `split_right_width`: int, default 100, range 40 to 100, %: S/SettingsRepository.kt:829, S/SettingsRepository.kt:854
- `split_right_x`: float, no default (null), range 0 to 1; absent until the half is dragged: S/SettingsRepository.kt:26260, S/SettingsRepository.kt:26269
- `split_right_y`: float, no default (null), range 0 to 1; absent until the half is dragged: S/SettingsRepository.kt:26261, S/SettingsRepository.kt:26270
- `sticker_per_row`: int, default 3, range 1 to 6: S/SettingsRepository.kt:4247, S/SettingsRepository.kt:4298
- `suggestion_chip_padding`: int, default 6, range 0 to 24, dp: S/SettingsRepository.kt:12753, S/SettingsRepository.kt:28562
- `suggestion_narrowest_letters`: float, no default (null), range 0.5 to 1, x; default is MIN_TEXT_SCALE_X from core.ui, not in the checkout: S/SettingsRepository.kt:12677, S/SettingsRepository.kt:21299
- `suggestion_new_word_color`: long, no default (null); ARGB; null follows the theme: S/SettingsRepository.kt:12743
- `suggestion_primary_color`: long, no default (null); ARGB; null follows the theme: S/SettingsRepository.kt:12733
- `suggestion_smallest_text`: float, no default (null), range 0.5 to 1, x; default is MIN_TEXT_FONT_SCALE from core.ui, not in the checkout: S/SettingsRepository.kt:12679, S/SettingsRepository.kt:21302
- `suggestion_text_scale`: float, default 1, range 0.8 to 3, x: S/SettingsRepository.kt:12660, S/SettingsRepository.kt:8963
- `summon_button_x`: float, default 1, range 0 to 1; fraction of the free room; a drag ends against a side: S/SummonButtonSettings.kt:30, S/SettingsRepository.kt:22815
- `summon_button_y`: float, default 0.6, range 0 to 1; fraction of the free room (0 top, 1 bottom): S/SummonButtonSettings.kt:32, S/SettingsRepository.kt:22816
- `symbol_row_height`: int, default 40, range 28 to 64, dp: S/SettingsRepository.kt:9258, S/SettingsRepository.kt:9215
- `text_edit_repeat_ms`: int, default 60, range 30 to 200, ms: S/SettingsRepository.kt:8385, S/SettingsRepository.kt:20691
- `tool_circle_radius`: int, default 20, range 0 to 20, dp; corner radius of each tool background; 0 means no background; only rounded and cut shapes read it: S/SettingsRepository.kt:4951, S/SettingsRepository.kt:4952, S/SettingsRepository.kt:21459
- `toolbar_height`: int, default 44, range 24 to 80, dp: S/SettingsRepository.kt:4942, S/SettingsRepository.kt:12469
- `toolbar_hold_delay`: int, default 0, range 0 to 2000, ms: S/SettingsRepository.kt:2667, S/SettingsRepository.kt:21396
- `toolbar_icon_size`: int, default 22, range 14 to 30, dp: S/SettingsRepository.kt:2452, S/SettingsRepository.kt:21477
- `toolbar_label_size`: int, default 10, range 7 to 14, sp: S/SettingsRepository.kt:4950, S/SettingsRepository.kt:21456
- `toolbar_padding_bottom`: int, default 0, range -12 to 24, dp: S/SettingsRepository.kt:2473, S/SettingsRepository.kt:12491
- `toolbar_padding_top`: int, default 4, range -12 to 24, dp: S/SettingsRepository.kt:2466, S/SettingsRepository.kt:12491
- `toolbar_second_row_height`: int, default 0, range 0 to 80, dp; 0 is off, otherwise 24 to 80: S/SettingsRepository.kt:2691, S/SettingsRepository.kt:12472, S/SettingsRepository.kt:21534
- `toolbar_tool_height`: int, default 38, range 28 to 64, dp: S/SettingsRepository.kt:2440, S/SettingsRepository.kt:12481
- `toolbar_tool_width`: int, default 38, range 38 to 96, dp: S/SettingsRepository.kt:2433, S/SettingsRepository.kt:12478
- `toolbox_cell_spacing`: int, default 10, range 0 to 16, dp: S/SettingsRepository.kt:3021, S/SettingsRepository.kt:21265
- `toolbox_columns`: int, default 4, range 3 to 6: S/SettingsRepository.kt:5154, S/SettingsRepository.kt:21218
- `trackpad_pointer_speed`: int, default 100, range 25 to 400, %; 100 is the default speed: S/SettingsRepository.kt:8854, S/SettingsRepository.kt:8871
- `trackpad_scroll_speed`: int, default 100, range 25 to 400, %; 100 is the default speed: S/SettingsRepository.kt:8862, S/SettingsRepository.kt:8871
- `trackpad_step_x_dp`: int, default 12, range 4 to 48, dp: S/SettingsRepository.kt:8807, S/SettingsRepository.kt:20850
- `trackpad_step_y_dp`: int, default 28, range 8 to 96, dp: S/SettingsRepository.kt:8813, S/SettingsRepository.kt:20853
- `voice_bar_dock_bias`: float, default 1, range 0 to 1: S/SettingsRepository.kt:7787, S/SettingsRepository.kt:20479
- `voice_bar_y_bias`: float, default 0.5, range 0 to 1: S/SettingsRepository.kt:7785, S/SettingsRepository.kt:20478
- `voice_end_after_silence_s`: int, default 15, range 0 to 120; seconds; choices 5, 10, 15, 30, 60, 120 and 0 for never: S/SettingsRepository.kt:8018, S/SettingsRepository.kt:8021, S/SettingsRepository.kt:8011
- `voice_hold_to_talk_ms`: int, default 600, range 200 to 1500, ms: S/SettingsRepository.kt:7796, S/SettingsRepository.kt:7755
- `voice_mic_gain_db`: int, default 0, range -10 to 20; dB: S/SettingsRepository.kt:7906, S/SettingsRepository.kt:7998, S/SettingsRepository.kt:7999
- `voice_silence_stop_ms`: int, default 0, range 0 to 4000, ms; 0 is off, otherwise 500 to 4000: S/SettingsRepository.kt:7804, S/SettingsRepository.kt:7758, S/SettingsRepository.kt:26422
- `voice_vad_grace_ms`: int, default 0, range none found, ms; range is VoiceVad.GRACE_RANGE_MS, not in the checkout: S/SettingsRepository.kt:8175, S/SettingsRepository.kt:20566
- `voice_vad_threshold`: float, no default (null), range none found; default and range are in VoiceVad, not in the checkout: S/SettingsRepository.kt:8156, S/SettingsRepository.kt:20557
- `auto_theme_dark_id`: string, default default; theme id; DEFAULT_THEME_ID: S/SettingsRepository.kt:317, T/ThemeSpec.kt:1285
- `auto_theme_day_start`: int, default 420, range 0 to 1439; minutes after midnight (7 * 60): S/SettingsRepository.kt:320, S/SettingsRepository.kt:22000
- `auto_theme_enabled`: boolean, default false: S/SettingsRepository.kt:16634, S/SettingsRepository.kt:21988
- `auto_theme_light_id`: string, default default; theme id; DEFAULT_THEME_ID: S/SettingsRepository.kt:316, T/ThemeSpec.kt:1285
- `auto_theme_night_start`: int, default 1140, range 0 to 1439; minutes after midnight (19 * 60): S/SettingsRepository.kt:322, S/SettingsRepository.kt:22003
- `color_vision_filter`: string, default NONE; options NONE, GRAYSCALE, PROTANOPIA, TRITANOPIA and any other value falls to the deuteranopia matrix (the enum is not in the checkout, so the other names are not confirmed): S/SettingsRepository.kt:2249, T/ColorVision.kt:80, T/ColorVision.kt:81, T/ColorVision.kt:89, T/ColorVision.kt:90

### Theme fields (ThemeSpec)

- `keyCornerRadiusDp`: int, no default (null), range 0 to 28, dp; theme key radius; null follows the setting. 0 to 28 is the import clamp: T/ThemeSpec.kt:624, T/LooseTheme.kt:406, T/ThemeSpec.kt:1184
- `modifierKeyCornerRadiusDp`: int, no default (null), range 0 to 28, dp; null follows keyCornerRadiusDp: T/ThemeSpec.kt:631, UI/KbTheme.kt:1486, T/ThemeSpec.kt:1184
- `actionKeyCornerRadiusDp`: int, no default (null), range 0 to 28, dp; null follows keyCornerRadiusDp: T/ThemeSpec.kt:633, UI/KbTheme.kt:1487, T/ThemeSpec.kt:1184
- `popupHeightDp`: int, no default (null), range none found, dp; on-key bubble height; null follows key_popup_height. No theme clamp found; the setting allows 32 to 160: T/ThemeSpec.kt:664, UI/KbTheme.kt:1351
- `popupFloatingHeightDp`: int, no default (null), range none found, dp; floating bubble height; null follows key_popup_floating_height: T/ThemeSpec.kt:666, UI/KbTheme.kt:1351
- `toolbarHeightDp`: int, no default (null), range none found, dp; replaces toolbar_height when set; no theme clamp found: T/ThemeSpec.kt:655, S/ThemeOverrides.kt:155
- `numberRowHeightDp`: int, no default (null), range none found, dp; replaces number_row_height when set; no theme clamp found: T/ThemeSpec.kt:672, S/ThemeOverrides.kt:157
- `keyHeightDp`: int, no default (null), range none found, dp; replaces key_height when set; no theme clamp found: T/ThemeSpec.kt:667, S/ThemeOverrides.kt:156
- `sidePadScale`: float, no default (null), range 0 to 0.3; both sides unless a side value is set: T/ThemeSpec.kt:680, S/ThemeOverrides.kt:173, UI/KeyboardScreen.kt:3267
- `sidePadLeftScale`: float, no default (null), range 0 to 0.3; falls back to sidePadScale: T/ThemeSpec.kt:681, S/ThemeOverrides.kt:173, UI/KeyboardScreen.kt:3267
- `sidePadRightScale`: float, no default (null), range 0 to 0.3; falls back to sidePadScale: T/ThemeSpec.kt:682, S/ThemeOverrides.kt:175, UI/KeyboardScreen.kt:3268
- `boardGradient.angleDeg`: float, default 45, range none found; degrees; no clamp found: T/ThemeSpec.kt:44
- `decals[].x`: float, default 0.5, range none found; centre as a fraction of grid width; no clamp found: T/ThemeSpec.kt:1199
- `decals[].y`: float, default 0.5, range none found; centre as a fraction of grid height; no clamp found: T/ThemeSpec.kt:1200
- `decals[].scale`: float, default 0.25, range none found; width as a fraction of grid width; no clamp found: T/ThemeSpec.kt:1202
- `decals[].rotationDeg`: float, default 0, range none found; degrees; no clamp found: T/ThemeSpec.kt:1203
- `decals[].opacity`: float, default 1, range none found; no clamp found: T/ThemeSpec.kt:1204
- `keyEffectSpread`: float, default 1, range 0.1 to 1, x: T/ThemeSpec.kt:793, T/ThemeSpec.kt:1246, UI/KbTheme.kt:1404
- `keyEffectSpeed`: float, default 1, range 0.3 to 2.5, x: T/ThemeSpec.kt:788, T/ThemeSpec.kt:1245, UI/KbTheme.kt:1403
- `keyEffectGravity`: float, default 1, range -1 to 3, x: T/ThemeSpec.kt:799, T/ThemeSpec.kt:1247, UI/KbTheme.kt:1405
- `keyEffectSize`: float, default 1, range 0.4 to 3, x: T/ThemeSpec.kt:786, T/ThemeSpec.kt:1244, UI/KbTheme.kt:1402
- `keyEffectIntensity`: float, default 1, range none found, x; scales the burst count, held to 1 to 12 particles at draw; no range on the value itself: T/ThemeSpec.kt:768, UI/KeyPressEffects.kt:199
- `keyEffectDurationMs`: int, default 650, range 200 to 2500, ms: T/ThemeSpec.kt:1251, T/ThemeSpec.kt:1248, UI/KbTheme.kt:1406
- `backgroundImageOpacity`: float, default 1, range 0 to 1; 0 to 1 is the import clamp: T/ThemeSpec.kt:292, T/FutoTheme.kt:251
- `backgroundImageBrightness`: float, default 1, range 0.2 to 1, x: T/ThemeSpec.kt:299, T/BackgroundBitmaps.kt:321, UI/KbTheme.kt:1370
- `backgroundImageBlur`: float, default 0, range 0 to 25; 0 sharp, 25 heavy: T/ThemeSpec.kt:301, T/Frost.kt:230
- `keyBorderWidthDp`: float, default 0, range none found, dp; no clamp found; importers cap at 4: T/ThemeSpec.kt:441, T/GboardTheme.kt:856
- `popupBorderWidthDp`: float, default 0, range none found, dp; no clamp found: T/ThemeSpec.kt:480
- `toolBorderWidthDp`: float, default 0, range none found, dp; no clamp found: T/ThemeSpec.kt:533
- `chipBorderWidthDp`: float, default 0, range none found, dp; no clamp found: T/ThemeSpec.kt:604
- `keyElevationDp`: float, default 0, range 0 to 16, dp: T/ThemeSpec.kt:452, UI/KbTheme.kt:880, UI/KbTheme.kt:1424
- `popupElevationDp`: float, no default (null), range 0 to 16, dp; null follows a derived elevation: T/ThemeSpec.kt:485, UI/KbTheme.kt:1435
- `toolElevationDp`: float, default 0, range 0 to 16, dp: T/ThemeSpec.kt:535, UI/KbTheme.kt:1456
- `cardElevationDp`: float, default 0, range 0 to 16, dp: T/ThemeSpec.kt:606, UI/KbTheme.kt:1465

### Key fields (Key)

- `key.labelScale`: float, no default (null), range 0.3 to 2, x; null follows the setting: K/KeyboardLayout.kt:279, K/KeyboardLayout.kt:848, K/KeyboardLayout.kt:896
- `key.hintScale`: float, no default (null), range 0.5 to 3, x; null follows the setting: K/KeyboardLayout.kt:286, K/KeyboardLayout.kt:877
- `key.hintShiftXDp`: float, no default (null), range none found, dp; positive is in from the corner; no clamp found: K/KeyboardLayout.kt:292
- `key.hintShiftYDp`: float, no default (null), range none found, dp; positive is down; no clamp found: K/KeyboardLayout.kt:293
- `key.labelShiftY`: float, no default (null), range none found; fraction of key height, down is positive; no clamp found: K/KeyboardLayout.kt:300

### Theme fields with no range (ThemeSpec)

- `boardGradient.type`: default LINEAR, options LINEAR, RADIAL, SWEEP: T/ThemeSpec.kt:43, T/ThemeSpec.kt:32
- `boardGradient.colors`: list of ARGB longs, required, no default: T/ThemeSpec.kt:42
- `keyGradient`: GradientSpec, default null: T/ThemeSpec.kt:400
- `keyGradientEveryKey`: boolean, default false: T/ThemeSpec.kt:407
- `keyEffect`: string, default null; one of STARS, HEARTS, SPARKLE, CONFETTI, EMOJI (needs `keyEffectParam`), CUSTOM_IMAGE (needs `keyEffectImages`), matched ignoring case, an unknown name means no effect: T/ThemeSpec.kt:764, T/ThemeSpec.kt:1221, T/ThemeSpec.kt:1258
- `keyEffectColor`: string, default null (natural); one of NATURAL, KEY_TEXT, ACCENT, GESTURE_TRAIL, CUSTOM (needs `keyEffectCustomColor`, a Long), RANDOM, matched ignoring case, an unknown name means NATURAL: T/ThemeSpec.kt:782, T/ThemeSpec.kt:1232, T/ThemeSpec.kt:1239
- `backgroundImage`, `backgroundImageLandscape`: string, default null; never set in exports, travel as base64 fields: T/ThemeSpec.kt:282, T/ThemeSpec.kt:290, T/ThemeSpec.kt:312, T/ThemeSpec.kt:314
- `backgroundImageBase64`, `backgroundImageLandscapeBase64`: string, default null; the file's bytes as Base64 NO_WRAP, the fields the editor writes: T/ThemeSpec.kt:312, T/ThemeSpec.kt:314, T/ThemeSpec.kt:1378
- `decals[].id`: string, unique within the theme, any text; the image sits in `assets["decal:<id>"]` as the file's bytes in Base64 NO_WRAP, and the phone takes at most 6 decals: T/ThemeSpec.kt:1194, T/ThemeSpec.kt:1363, T/ThemeSpec.kt:1501, T/ThemeSpec.kt:1208, UI/KbTheme.kt:1386. How the app makes an id is not in the checkout
- `boldKeyLabels`: boolean, default null (follows the setting): T/ThemeSpec.kt:684
- `keyShape`: default ROUNDED; options NONE, ROUNDED, SHARP, PILL, CUT, SQUIRCLE, ARCH, LEAF, SLANT, HEXAGON, SCALLOP, TICKET, CIRCLE, COOKIE, SUNNY, FLOWER, CLOVER, OVAL, SEMICIRCLE, TRIANGLE, ARROW, FAN, DIAMOND, CLAMSHELL, PENTAGON, GEM: T/ThemeSpec.kt:359, T/ThemeSpec.kt:70
- `popupPlacement`: string, default null (follows the setting); the only names are `key` (on the key) and `float` (detached bubble); any other name is ignored: T/ThemeSpec.kt:477, T/ThemeSpec.kt:1268
- Colour defaults (ARGB): `keyBackground` 0xFF303338 T/ThemeSpec.kt:408; `keyText` 0xFFE9E9EE T/ThemeSpec.kt:409; `modifierKeyBackground` 0xFF222428 T/ThemeSpec.kt:416; `enterKeyBackground` 0xFF4C8DF6 T/ThemeSpec.kt:426; `enterKeyText` 0xFF0B1220 T/ThemeSpec.kt:427
- Colours that default to null (follow another colour): `modifierKeyText` T/ThemeSpec.kt:417; `pressedKeyBackground` T/ThemeSpec.kt:428; `pressedKeyText` T/ThemeSpec.kt:435; `pressedModifierKeyText` T/ThemeSpec.kt:437; `pressedEnterKeyText` T/ThemeSpec.kt:439; `keyBorderColor` T/ThemeSpec.kt:440; `popupBackground` T/ThemeSpec.kt:469; `popupText` T/ThemeSpec.kt:470; `popupBorderColor` T/ThemeSpec.kt:479
- The theme has no pressed-modifier or pressed-enter background field: T/ThemeSpec.kt:428 to T/ThemeSpec.kt:439

### Key fields with no range

- `key.longPress`: list of strings, default empty: K/KeyboardLayout.kt:109
- `key.multitap`: list of strings, default empty, each tap cycles to the next: K/KeyboardLayout.kt:402

### Not confirmed, answered

- `floating_button_corner_roundness` 0 means pointed corners are left as drawn (square or sharp); 100 rounds each corner halfway along its sides; circles, ovals, squircles and hearts have no corners to round: S/SummonButtonSettings.kt:100 to S/SummonButtonSettings.kt:107
- `bottom_row_height` 0 means the row follows the key height: S/SettingsRepository.kt:12091 to S/SettingsRepository.kt:12096
- `arrow_row_height` 0 borrows the number row height, so it scales with the keys; any other value is fixed: S/SettingsRepository.kt:12071 to S/SettingsRepository.kt:12075
- `tool_circle_radius` is a corner radius in dp for each tool's own background, not a ratio of the toolbar height; 0 means no background; only the rounded and cut shapes read it: S/SettingsRepository.kt:4952 to S/SettingsRepository.kt:4956, UI/KbTheme.kt:1493 to UI/KbTheme.kt:1496
- The glide radii `gesture_start_radius`, `gesture_end_radius`, `gesture_near_radius` are in key widths, range 0.5 to 4, and `gesture_loop_radius` is in key widths, range 0.35 to 1: S/SettingsRepository.kt:11186 to S/SettingsRepository.kt:11207, S/SettingsRepository.kt:10619, S/SettingsRepository.kt:10669
- Glide radius default values: not found in the checkout (they come from GlideBeam.Tuning.DEFAULT in core.gesture): S/SettingsRepository.kt:11193
- `key_popup_height` is the stored height of the on-key bubble and `key_popup_floating_height` that of the detached bubble; the style that is on decides which one the phone draws: S/SettingsRepository.kt:418 to S/SettingsRepository.kt:426, UI/KbTheme.kt:1351
- `key_popup_preview_width_scale` is a multiple of the default bubble width: an on-key bubble is the key width plus a little at 1, a floating one is its label plus padding and at least the key width times the scale above 1; below 1 trims the padding: S/SettingsRepository.kt:494 to S/SettingsRepository.kt:500
- `flick_reach_pct` is how far a stroke off a letter key with flick arms may travel and still be a flick, in percent of that key's diagonal; past it the stroke is a glide, and it only applies with glide typing on: S/SettingsRepository.kt:11749 to S/SettingsRepository.kt:11756
- Popup placement option names are `key` and `float`: T/ThemeSpec.kt:472 to T/ThemeSpec.kt:477, T/ThemeSpec.kt:1268
- Colour vision filter options: NONE, GRAYSCALE, PROTANOPIA, TRITANOPIA are named; the enum itself is not in the checkout, so any further name is not found in the checkout: T/ColorVision.kt:80 to T/ColorVision.kt:91
- A theme value overrides the setting of the same name when it is non-null (toolbar height, key height, number row height above 0, key gap, font scale, side pads, key and tool radii, popup radius and height); the setting is used otherwise: S/ThemeOverrides.kt:155 to S/ThemeOverrides.kt:158, UI/KbTheme.kt:1483 to UI/KbTheme.kt:1496
- Ranges, steps and units for every numeric field are in the lists above and in `src/schema/preview.ranges.json`; steps are the editor's choice, the source gives none. Fields with no range found: gesture radius defaults, voice_vad_threshold, voice_vad_grace_ms, theme border widths, decal fields, boardGradient.angleDeg, keyEffectIntensity, theme heights, key hint shifts and label shift.
- The spec's listed defaults that the source contradicts: `launcher_icon_size` is 42 dp not 22 (S/SettingsRepository.kt:6938); `toolbar_height` default is 44 dp (S/SettingsRepository.kt:4942); `number_row_height` default is 42 dp (S/SettingsRepository.kt:4579).
