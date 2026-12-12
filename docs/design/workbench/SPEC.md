# Workbench: design specification

This is the design PJ chose on 12 December 2026 (direction F on the design canvas). It replaces the tabbed screens and the NOBBIE look. The HTML files in this folder are the exact reference: every size, colour and space in them is intended. This file says what the pictures cannot: what each part does and which fields it reads and writes.

## Files in this folder

| File | What it is | Size |
| --- | --- | --- |
| `Workbench.html`, `Workbench.png` | The whole screen at 5000 by 2000. For people to look at in a browser. Agents never read these. | 560 KB, 1.8 MB |
| `regions/topbar.html` | Top bar | 11 KB |
| `regions/rail.html` | Outline, widget list and your data | 60 KB |
| `regions/keyboard.html` | Keyboard card, with row heights (widget 21) | 32 KB |
| `regions/keys-table.html` | Keys table | 77 KB |
| `regions/other-layers.html` | Other layers | 35 KB |
| `regions/selected-keys.html` | Selected keys card | 24 KB |
| `regions/all-settings.html` | All settings card | 54 KB |
| `widgets/NN-name.html` | One preview widget card each, numbered as on the design canvas | 6 to 21 KB |
| `tokens.css` | Every colour, size and font as a `--wb-*` variable | 2 KB |
| `arrangement.json` | The default position and size of every card on the 5000 by 2000 screen | 4 KB |

The three largest region files repeat one row many times. Read the first 80 lines (`sed -n '1,80p'`) and one row, not the whole file. Each tag is on its own line so `sed -n` ranges work.

## Look

1. Light only for now. Ground `--wb-bg` with a dot grid, white cards with a 2 px ink border, 6 px radius and a soft shadow.
2. Aquamarine `--wb-accent` is a fill colour only. Text, borders and set markers that need the accent use `--wb-accent-deep`. Lime `--wb-lime` is reserved for drag handles, selection rings and change counts.
3. Card anatomy: a 34 px title bar with a grip (drag to move), the title in 14 px bold, a short mono caption, then on the right any card actions, a pin and an eye. Section headers inside a card are 26 px, white, with a 1.5 px ink rule under them.
4. Field rows are 24 px with a 1 px `--wb-rule` stroke under each. A 5 px `--wb-accent-deep` dot before the label means the value differs from the default.
5. Inputs have no border and a `--wb-input` fill. The only bordered inputs are the ones between minus and plus spinners; the spinner buttons themselves have no border.
6. An unset colour shows the word Default with an empty, borderless swatch space before it so the column stays aligned.
7. Help is a light 10 px question mark glyph with no circle, not an icon button with a border.
8. Buttons and icon buttons have 2 px borders. Common actions are icons with a tooltip and an `aria-label`, never text: open, undo, redo, delete, duplicate, pin, hide, reset, help.
9. Interface text is sentence case, Australian English, no em dashes.

## Layout

PJ also opens XOL on a Boox Note Air 6C, an e-ink tablet in portrait, as he measured it on 12 December 2026: a viewport of 992 by 1222 CSS px at a device pixel ratio of 1.875 (screen 993 by 1323), a coarse pointer with no hover, reduced motion on, colour (not monochrome), and Chrome 146 on Android 16. No layout decision for it has been made yet.

The screen is designed for 5120 by 2160 and drawn at 5000 by 2000. Left to right:

| Region | x | Width | Contents |
| --- | --- | --- | --- |
| Top bar | 24 | 4952 | File actions, save targets, command bar, hidden-widget shelf, device and mode |
| Rail | 24 | 240 | Outline card, Widgets list card, Your data card |
| Keyboard column | 280 | 1216 | Keyboard card, then two columns of 600 px widgets |
| Keys column | 1512 | 740 | Keys table, Other layers |
| Selection column | 2268 | 424 | Selected keys, Corners, Spacing, Number row, Key states, Landscape |
| Widget wall | 2708 | 1832 | Three columns of 600 px widgets |
| Settings | 4556 | 420 | All settings, full height |

`arrangement.json` holds the exact default box of every card. It is the default only: every card can be moved, hidden and pinned, and the arrangement is saved per browser as it is today.

On a screen narrower than 5000 px the page must still be usable (PJ is on 1080p for now). The rule: keep every card at its designed width, pack cards into as many 16 px-gapped columns as fit, in the order of `arrangement.json` read column by column, and scroll vertically. Do not scale the screen down.

## Behaviour

1. One screen, no tabs. Everything is a card on the canvas.
2. Every card has a grip, a pin and an eye. The eye hides the card and adds it to the Hidden widgets shelf in the top bar and greys it in the rail's Widgets list; clicking either brings it back where it was. A pinned card cannot be dragged or covered by an automatic arrangement.
3. The keyboard in the Keyboard card is the live preview. It is drawn to scale at 1.6 px per dp from the open layout and theme. Every widget writes to the document through `useStore().edit()` and the keyboard redraws from the document, so a drag in any widget shows on the keyboard at once.
4. Visual editing comes first. Any value that can be seen, timed or positioned has a picture with lime handles as its main control. The typed number stays beside it for exact entry. Saving space is not the test.
5. A handle drag updates the document continuously and records one undo step when the pointer is released.
6. Each widget has a reset action that removes its keys from the document so the app default applies again.
7. A value marked Default in the registry below has no value in PJ's backup and no confirmed default. Show its handle at the midpoint of its range with the text Default until the user sets it. Never write a value the user did not set.
8. Selecting rows in the Keys table and selecting keys on the keyboard are the same selection. The Selected keys card always edits that selection and shows Mixed where the keys differ.
9. In All settings, a setting that belongs to a widget opens and scrolls to that widget when its name is clicked.

## Not confirmed

These were drawn from field names and defaults alone. Package P6.0 confirms them in the keyboard source before any widget that uses them is built. P6.0 has answered each one in the "Preview fields" section of `docs/SCHEMA.md`, and `src/schema/preview.ranges.json` holds every numeric range; where they differ from this file, they win.

- What `floating_button_corner_roundness` 0 means (round or square).
- What `bottom_row_height` 0 and `arrow_row_height` 0 mean (off, or same as key height).
- What `tool_circle_radius` measures against a 30 dp toolbar.
- The units and ranges of the glide radii (`gesture_start_radius`, `_end_`, `_near_`, `_loop_`).
- What `key_popup_floating_height` and `key_popup_preview_width_scale` change on the phone.
- The meaning of `flick_reach_pct`.
- The option names for popup placement and the colour vision filter (the reference uses placeholders).
- Whether a theme height or radius overrides the setting of the same name, or the other way round.
- Ranges, steps and units for every numeric field in the registry.

## Widget registry

Fields are settings keys unless marked `theme:` or `key:`. "yours" is the value in PJ's backup, "default" is the default in the keyboard source, and Default means neither is known. Theme and key field names are the display names; take the real names from `src/schema/theme.fields.json` and `src/schema/key.fields.ts`.

### 1. Hints

- Group: Keys. Shown by default: yes. Card width: 424 px. Placement: In the Selected keys card.
- Reference: `widgets/01-hints.html`
- What it does: Drag the hint box to move the hint, drag the arrow to move the label up or down. Type exact numbers in the five fields.
- Fields: `key: label scale` = Default; `key: hint scale` = Default; `key: hint shift X (dp)` = Default; `key: hint shift Y (dp)` = Default; `key: label shift Y` = Default.

### 2. Corners

- Group: Layout. Shown by default: yes. Card width: 424 px. Placement: Own card.
- Reference: `widgets/02-corners.html`
- What it does: Click a corner dot to round or square that board corner. Radius fields sit under the shape they belong to.
- Fields: `board_corners` = TOP_LEFT, TOP_RIGHT (yours); `board_corner_top` = 16 (yours); `board_corner_bottom` = 16 (yours); `board_inverse_corner` = 0 (yours); `theme: key corner radius (dp)` = Default; `theme: modifier key corner radius (dp)` = Default; `theme: action key corner radius (dp)` = Default.

### 3. Heights stack

- Group: Layout. Shown by default: no, starts on the hidden shelf. Card width: 424 px. Placement: Hidden by default (the Keyboard card covers it).
- Reference: `widgets/03-heights-stack.html`
- What it does: One row per part of the keyboard, settings value and theme value side by side.
- Fields: `key_popup_floating_height` = Default; `key_popup_height` = Default; `toolbar_height` = 30 (yours); `number_row_height` = 32 (yours); `theme: popup floating height, popup height, toolbar height, number row height, key height (dp)` = Default.

### 4. Spacing

- Group: Layout. Shown by default: yes. Card width: 424 px. Placement: Own card.
- Reference: `widgets/04-spacing.html`
- What it does: Drag a lime gap mark or a hatched side band. Each field sits under what it changes.
- Fields: `key_gap_scale` = 1 (yours); `key_gap_row_scale` = 1.104625 (yours); `key_gap_column_scale` = Default; `theme: side pad scale` = Default; `theme: side pad left scale` = Default; `theme: side pad right scale` = Default.

### 5. Key states

- Group: Theme. Shown by default: yes. Card width: 424 px. Placement: Own card.
- Reference: `widgets/05-key-states.html`
- What it does: Click a state key to select it, then its face, letter or edge to set that colour.
- Fields: `theme: key, modifier, enter, pressed and popup background` = see My theme; `theme: the text colour of each` = see My theme; `theme: key and popup border colour` = Default.

### 6. Long press

- Group: Keys. Shown by default: yes. Card width: 424 px. Placement: In the Selected keys card.
- Reference: `widgets/06-long-press.html`
- What it does: Drag a character to reorder, drag it out to remove, plus to add. The Multitap tab edits that list on the same strip.
- Fields: `key: longPress[]` = per key; `key: multitap[]` = [].

### 7. Number row

- Group: Layout. Shown by default: yes. Card width: 424 px. Placement: Own card.
- Reference: `widgets/07-number-row.html`
- What it does: Click the dashed strip on a small keyboard to cycle default, on, off for that layer. Two chips for hints and shift symbols.
- Fields: `number_row` = Default; `number_row_in_symbols` = Default; `number_row_on_keypad` = Default; `number_row_hints` = Default; `number_row_shift_symbols` = Default.

### 8. Timing

- Group: Typing feel. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/08-timing.html`
- What it does: Every delay on one time line, measured from the moment your finger lands.
- Handles: Debounce (drag); Popup shown from (drag); Popup shown (drag); Long press (drag); Key repeat interval (drag); Key repeat (drag); Space hold (drag); Shift to caps lock (drag); Double space (drag); Multitap (drag).
- Fields: `key_debounce_ms` = 0 (default); `key_popup_min_duration` = 140 ms (default); `key_popup_max_duration` = 750 ms (default); `long_press_delay` = 300 ms (default); `key_repeat_start_delay` = 300 ms (default); `key_repeat_interval` = Default; `space_hold_delay_ms` = 0 (default); `shift_caps_lock_ms` = 350 ms (default); `double_space_window_ms` = 400 ms (default); `multitap_timeout_ms` = 1000 ms (default).

### 9. Keyboard placement

- Group: Layout. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/09-keyboard-placement.html`
- What it does: Drag the keyboard where you want it on the phone. One frame per mode.
- Handles: Keyboard width percent (left or right); Bottom padding (up or down); Summon button position (drag); Floating position (any direction); Floating width (left or right); Floating height scale (up or down); Left half position (any direction); Left half width (left or right); Right half position (any direction); Right half width (left or right).
- Fields: `keyboard_width_percent` = 100 (default); `bottom_padding` = Default; `summon_button_x` = 1.0 (yours); `summon_button_y` = 0.597 (yours); `floating_x, floating_y` = Default; `floating_width` = 320 dp (default); `floating_height_scale` = 1 (default); `split_left_x, _y, _width` = Default; `split_right_x, _y, _width` = Default.

### 10. Glide typing

- Group: Typing feel. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/10-glide-typing.html`
- What it does: The trail and the detection rings, drawn on the keys you swipe over.
- Handles: Start radius (left or right); End radius (left or right); Trail width (up or down); Word preview offset (any direction).
- Fields: `gesture_trail_width_dp` = 10 dp (default); `gesture_trail_opacity` = 0.55 (default); `gesture_trail_duration_ms` = 350 ms (default); `gesture_start_radius` = Default; `gesture_end_radius` = Default; `gesture_near_radius` = Default; `gesture_loop_radius` = Default; `gesture_word_preview_offset_x` = 0 (default); `gesture_word_preview_offset_y` = 56 dp (default).

### 11. Key popup

- Group: Keys. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/11-key-popup.html`
- What it does: The preview bubble above a pressed key. Move it, stretch it, round it.
- Handles: Popup offset (any direction); Popup height (up or down); Popup width scale (left or right); Popup corner radius (diagonally); Popup gap above the key (up or down); Popup minimum duration (drag); Popup maximum duration (drag).
- Fields: `key_popup_offset_x` = 0 (default); `key_popup_offset_y` = 10 dp (default); `key_popup_height` = Default; `key_popup_floating_height` = Default; `key_popup_preview_width_scale` = Default; `key_popup_radius` = Default; `key_popup_preview_radius` = Default; `popup_font_scale` = Default; `key_popup_min_duration` = 140 ms (default); `key_popup_max_duration` = 750 ms (default).

### 12. Auto theme

- Group: Theme. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/12-auto-theme.html`
- What it does: When the day theme and the night theme take over.
- Handles: Day starts (left or right); Night starts (left or right).
- Fields: `auto_theme_enabled` = false (yours); `auto_theme_day_start` = 07:00 (default); `auto_theme_night_start` = 19:00 (default); `auto_theme_light_id` = Default; `auto_theme_dark_id` = Default.

### 13. Gradient

- Group: Theme. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/13-gradient.html`
- What it does: Theme. Turn the dial for the angle and slide colour stops along the bar.
- Handles: Gradient angle (drag).
- Fields: `boardGradient.type` = LINEAR (default); `boardGradient.angleDeg` = 45 (default); `boardGradient.colors` = none; `keyGradient` = none; `keyGradientEveryKey` = false (default).

### 14. Decals

- Group: Theme. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/14-decals.html`
- What it does: Theme. Place stickers on the keys with the usual move, scale and rotate handles.
- Handles: Decal scale (diagonally); Decal rotation (drag); Decal position (any direction).
- Fields: `decals[].x` = 0.5 (default); `decals[].y` = 0.5 (default); `decals[].scale` = 0.25 (default); `decals[].rotationDeg` = 0 (default); `decals[].opacity` = 1 (default).

### 15. Toolbar

- Group: Layout. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/15-toolbar.html`
- What it does: Size the toolbar and its tools on an enlarged strip.
- Handles: Toolbar height (up or down); Tool circle radius (up or down); Toolbar icon size (diagonally); Tool width (left or right); Toolbar padding top (up or down).
- Fields: `toolbar_height` = 30 dp (yours); `tool_circle_radius` = 20 dp (default); `toolbar_icon_size` = Default; `toolbar_label_size` = Default; `toolbar_tool_width` = Default; `toolbar_tool_height` = Default; `toolbar_padding_top` = Default; `toolbar_padding_bottom` = Default.

### 16. Key press effect

- Group: Theme. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/16-key-press-effect.html`
- What it does: Theme. Shape the burst that leaves a key when you press it.
- Handles: Effect spread (left or right); Effect speed (up or down); Effect gravity (up or down); Particle size (diagonally); Effect intensity (up or down); Effect duration (drag).
- Fields: `keyEffect` = none; `keyEffectSpread` = 1 (default); `keyEffectSpeed` = 1 (default); `keyEffectGravity` = 1 (default); `keyEffectSize` = 1 (default); `keyEffectIntensity` = 1 (default); `keyEffectDurationMs` = 650 ms (default); `keyEffectColor` = Default.

### 17. Background image

- Group: Theme. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/17-background-image.html`
- What it does: Theme. Adjust the photo behind the keys while looking at it.
- Handles: Drag on the photo (any direction).
- Fields: `backgroundImageBase64` = none; `backgroundImageLandscapeBase64` = none; `backgroundImageOpacity` = 1 (default); `backgroundImageBrightness` = 1 (default); `backgroundImageBlur` = 0 (default).

### 18. Flick and swipe distances

- Group: Keys. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/18-flick-and-swipe-distances.html`
- What it does: How far a finger has to travel before a flick or a swipe counts.
- Handles: Flick distance (left or right); One finger swipe distance (diagonally); Space swipe distance (left or right).
- Fields: `flick_distance_dp` = 22 dp (default); `gesture_one_finger_distance_dp` = 64 dp (default); `space_swipe_distance_dp` = 12 dp (default); `flick_reach_pct` = Default.

### 19. Floating button

- Group: Panels. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/19-floating-button.html`
- What it does: Size and shape the floating button, its pill form and its menu.
- Handles: Button size (left or right); Corner roundness (diagonally); Idle opacity (up or down); Pill length (up or down); Pill thickness (left or right); Menu gap (diagonally); Menu item size (left or right).
- Fields: `floating_button_size` = 52 dp (default); `floating_button_corner_roundness` = 0 (default); `floating_button_opacity` = Default; `floating_button_idle_opacity` = 0.45 (default); `floating_button_pill_length` = 72 dp (default); `floating_button_pill_thickness` = Default; `floating_button_menu_item_size` = 52 dp (default); `floating_button_menu_gap` = Default.

### 20. Emoji panel

- Group: Panels. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/20-emoji-panel.html`
- What it does: Set the grid on a sample panel. Discs stand in for emoji.
- Handles: Emoji cell size (left or right); Emoji row height (up or down); Emoji size (diagonally); Tab minimum width (left or right); Panel extra height (up or down).
- Fields: `emoji_grid_cell_size` = Default; `emoji_grid_emoji_size` = Default; `emoji_grid_row_height` = Default; `emoji_grid_columns` = Default; `emoji_tab_min_width` = Default; `emoji_panel_extra_height_dp` = Default.

### 21. Row heights

- Group: Layout. Shown by default: yes. Card width: 600 px. Placement: Built into the Keyboard card (see regions/keyboard.html).
- Reference: `regions/keyboard.html`
- What it does: Every row of the keyboard as a band you stretch. Extends number 3.
- Handles: Toolbar height (up or down); Toolbar row 2 height (up or down); Number row height (up or down); Key rows height (up or down); Bottom row height (up or down); Arrow row height (up or down).
- Fields: `toolbar_height` = 30 dp (yours); `toolbar_second_row_height` = 0 (default); `number_row_height` = 32 dp (yours); `key_height` = 48 dp (default); `bottom_row_height` = 0 (default); `arrow_row_height` = 0 (default); `symbol_row_height` = 40 dp (default).

### 22. Fonts

- Group: Theme. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/22-fonts.html`
- What it does: Size each kind of text where it appears, and tune a variable font.
- Handles: Label size (diagonally); Hint size (diagonally); Popup letter size (diagonally); Suggestion text size (diagonally); Weight axis (left or right); Width axis (left or right).
- Fields: `font_scale` = 1 (default); `hint_font_scale` = 1 (default); `popup_font_scale` = Default; `suggestion_text_scale` = Default; `font_axes` = Default; `key_font_id` = Default; `boldKeyLabels (theme)` = Default.

### 23. Borders and elevation

- Group: Theme. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/23-borders-and-elevation.html`
- What it does: Theme. Edge thickness and shadow depth, set on each surface.
- Handles: Key border width (left or right); Key elevation (up or down); Popup border width (left or right); Popup elevation (up or down); Tool border width (left or right); Tool elevation (up or down); Chip border width (left or right); Card elevation (up or down).
- Fields: `keyBorderWidthDp` = 0 (default); `keyElevationDp` = 0 (default); `popupBorderWidthDp` = 0 (default); `popupElevationDp` = Default; `toolBorderWidthDp` = 0 (default); `toolElevationDp` = 0 (default); `chipBorderWidthDp` = 0 (default); `cardElevationDp` = 0 (default).

### 24. Cursor on the space bar

- Group: Keys. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/24-cursor-on-the-space-bar.html`
- What it does: Slide on the space bar or away from backspace and watch a caret move through sample text.
- Handles: Space cursor step (left or right); Space cursor top speed (left or right); Backspace character step (left or right); Backspace word step (left or right).
- Fields: `space_cursor_step_dp` = 16 dp (default); `space_cursor_top_speed` = 4 (default); `backspace_char_step_dp` = 20 dp (default); `backspace_word_step_dp` = 72 dp (default).

### 25. Trackpad

- Group: Typing feel. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/25-trackpad.html`
- What it does: Drag on a pad and a pointer follows on a sample screen.
- Handles: Trackpad step X (left or right); Trackpad step Y (up or down); Trackpad scroll speed (up or down); Trackpad pointer speed (any direction).
- Fields: `trackpad_pointer_speed` = 100 (default); `trackpad_scroll_speed` = Default; `trackpad_step_x_dp` = 12 dp (default); `trackpad_step_y_dp` = 28 dp (default).

### 26. Key sound and haptics

- Group: Typing feel. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/26-key-sound-and-haptics.html`
- What it does: Hear the key sound as you tune it. See the shape of the buzz.
- Handles: Key sound volume (up or down); Pitch variation (up or down); Haptic length (left or right); Haptic amplitude (up or down).
- Fields: `key_sound_volume` = 0.5 (yours); `key_sound_pitch_variation` = 0 (default); `haptic_strength` = 15 ms (default); `haptic_amplitude` = 255 (default).

### 27. Suggestion bar

- Group: Panels. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/27-suggestion-bar.html`
- What it does: Size and space the suggestion chips on a sample strip.
- Handles: Suggestion chip padding (left or right); Suggestion text scale (diagonally); Smallest suggestion text (up or down).
- Fields: `suggestion_chip_padding` = 6 (default); `suggestion_text_scale` = 1 (default); `suggestion_smallest_text` = Default; `suggestion_narrowest_letters` = Default; `suggestion_primary_color` = Default; `suggestion_new_word_color` = Default.

### 28. Grids

- Group: Panels. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/28-grids.html`
- What it does: One widget for every panel that is laid out as a grid.
- Handles: Columns: drag sideways (left or right); Cell spacing (diagonally); Icon size (diagonally).
- Fields: `toolbox_columns` = 4 (default); `toolbox_cell_spacing` = Default; `clipboard_grid_columns` = Default; `gallery_columns` = Default; `gif_per_row` = Default; `sticker_per_row` = Default; `snippet_grid_columns` = Default; `launcher_grid_columns` = Default; `launcher_icon_size` = 42 dp (default); `media_grid_columns, _spacing` = Default.

### 29. Panel heights

- Group: Layout. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/29-panel-heights.html`
- What it does: How much taller than the keyboard each panel may grow.
- Handles: Panel extra height (up or down).
- Fields: `clipboard_panel_extra_height_dp` = Default; `emoji_panel_extra_height_dp` = Default; `handwriting_panel_extra_height` = Default; `panel_over_keys_extra_height_dp` = Default; `full_bleed_extra_height_dp` = Default.

### 30. Handwriting pen

- Group: Typing feel. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/30-handwriting-pen.html`
- What it does: Scribble to set the pen, and set how long it waits before committing.
- Handles: Pen width (up or down); Handwriting commit delay (drag).
- Fields: `handwriting_pen_width` = Default; `handwriting_pen_color` = Default; `handwriting_commit_delay` = 700 ms (default).

### 31. Voice input

- Group: Typing feel. Shown by default: no, starts on the hidden shelf. Card width: 600 px. Placement: Own card.
- Reference: `widgets/31-voice-input.html`
- What it does: A level meter with a threshold line, plus the two voice timers.
- Handles: Voice detection threshold (up or down); Microphone gain (up or down); Hold to talk (drag); Stop after silence (drag).
- Fields: `voice_vad_threshold` = Default; `voice_mic_gain_db` = Default; `voice_hold_to_talk_ms` = 600 ms (default); `voice_silence_stop_ms` = 0 (default); `voice_vad_grace_ms` = Default; `voice_end_after_silence_s` = Default.

### 32. Shades and tints

- Group: Theme. Shown by default: yes. Card width: 600 px. Placement: Own card.
- Reference: `widgets/32-shades-and-tints.html`
- What it does: Overlays that sit on top of the keyboard, each on its own small preview.
- Handles: Privacy shade opacity (left or right); Incognito tint opacity (left or right); Photo keys opacity (left or right).
- Fields: `privacy_shade_opacity` = Default; `privacy_shade_photo_opacity` = Default; `incognito_tint` = Default; `photo_key_opacity` = Default.

### 33. More timing lanes

- Group: Typing feel. Shown by default: no, starts on the hidden shelf. Card width: 600 px. Placement: Own card.
- Reference: `widgets/33-more-timing-lanes.html`
- What it does: Extra lanes for the Timing widget (number 8).
- Handles: Two-thumb pause (drag); Two-thumb tap pause (drag); Two-thumb one letter (drag); Two-thumb retract (drag); Toolbar hold (drag); Text edit repeat (drag); Globe typing guard (drag); Handwriting commit (drag).
- Fields: `gesture_two_thumb_pause_ms` = Default; `gesture_two_thumb_tap_pause_ms` = Default; `gesture_two_thumb_one_letter_pause_ms` = Default; `gesture_two_thumb_retract_window_ms` = Default; `toolbar_hold_delay` = 0 (default); `text_edit_repeat_ms` = 60 ms (default); `globe_typing_guard_ms` = Default; `handwriting_commit_delay` = 700 ms (default).

### 34. More placement

- Group: Layout. Shown by default: no, starts on the hidden shelf. Card width: 600 px. Placement: Own card.
- Reference: `widgets/34-more-placement.html`
- What it does: Extra frames for the Keyboard placement widget (number 9).
- Handles: Split gap percent (left or right); AI button position (any direction); Voice bar position (any direction).
- Fields: `split_gap_percent` = 12 (default); `ai_button_x, ai_button_y` = Default; `voice_bar_y_bias` = 0.5 (default); `voice_bar_dock_bias` = 1 (default).

### 35. Look switches

- Group: Theme. Shown by default: no, starts on the hidden shelf. Card width: 600 px. Placement: Own card.
- Reference: `widgets/35-look-switches.html`
- What it does: Choices, not numbers. Each one redraws the phone preview the moment you click.
- Fields: `keyShape (theme)` = ROUNDED (yours); `hint_corner` = Default; `popupPlacement (theme)` = Default; `color_vision_filter` = NONE (yours); `high_contrast_keys` = false (yours).

