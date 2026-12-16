# Help content run

## Review steps for PJ

Every area below is a draft. Nothing is released until you review it, one area at a time, starting with keys.

1. Open the deployed XOL: https://goldstar-ti.github.io/xol/
2. Show the Help review card.
3. Choose an area (start with keys) and choose Sample.
4. Approve or edit every sample entry, and settle every flagged one.
5. Choose Export notes.
6. Run `npm run helpgen -- apply <notes.json>`
7. Run `npm run helpgen -- release <area>` (it refuses until the sample review is done).
8. Commit and push.

Release order: keys, actions, cards, look, feel, layout, text, tools, data, theme.

## Totals

1778 entries in 10 areas: 1464 checked, 314 flagged, none left unwritten. No entry is approved and no area is released.

| Area | Entries | Checked | Flagged | Not confirmed by the writer |
|---|---|---|---|---|
| keys | 45 | 32 | 13 | 36 |
| actions | 40 | 33 | 7 | 36 |
| cards | 32 | 27 | 5 | 19 |
| look | 58 | 46 | 12 | 26 |
| feel | 242 | 182 | 60 | 152 |
| layout | 116 | 89 | 27 | 68 |
| text | 359 | 297 | 62 | 253 |
| tools | 633 | 539 | 94 | 459 |
| data | 110 | 96 | 14 | 86 |
| theme | 143 | 123 | 20 | 143 |

"Not confirmed" means the writer marked the entry as resting on thin evidence. Every theme entry is marked that way.

## How the run differed from the plan

- No API call was made. Entries came from Claude Code agents through `scripts/helpgen-plan/`.
- Each batch file has a readable `.md` copy beside its JSON, so an agent can read a large file in pages.
- Writers that got 20 entries in one file sometimes borrowed a fact from a neighbouring entry. From the text area on, the writer brief tells them to treat each entry alone. The worst-hit entries were rewritten and rechecked under that brief: 44 in text and 12 in tools. Areas before text (keys, actions, cards, look, feel, layout) were written under the first brief, and their checkers flagged borrowing where they saw it.
- From data on, the end-to-end tests ran before each push, at the request of the session building P8.25 to P8.28. Failures outside that session's known list are noted under the area and were pushed anyway, as agreed with it. The data push saw `e2e/reading.spec.ts:109`, which is not noted under data.

## Areas

Entries written by Claude Code agents on 2026-12-16 (writer, then an independent checker). One line per area.

## keys

45 entries: 32 checked, 13 flagged. Not confirmed by the writer: 36. Left unwritten: none.

Flagged (first reason):
- `key:width`: The facts give only a float defaulting to 1 and the key edit sheet listing width; the unit (relative to an ordinary key, 1 being the usual width) is not stated.
- `key:rowSpan`: Only the schema line (int, default 1) is given; the claim that a higher number makes the key reach into the rows below states a direction that no fact supports.
- `key:longPress`: The claim that the first entry of this list shows as the corner hint is not supported: the facts say the first alternate of the popup shows as the hint, but the keyboard can add its own entries to the popup (Only this key's own entries, top row digit holds), so the first entry here is not necessarily the first alternate.
- `key:actionAlternates`: The claim that an editing command such as copy or paste can sit in this list is not in the facts; the Hold shortcut glossary entry describes the keyboard placing editing commands at the end of a letter's popup, not this field.
- `key:bendsVowels`: The summary's meaning (a key that changes the vowel typed with it) is a guess from the name; no fact describes what the field does.
- `key:flickReturn`: Nothing in the facts ties the flickReturn field to the glossary's Out and back gesture; the title and summary rest on a name guess, and 'Return' could as well mean returning to a layer.
- `key:spaceCycle`: The technical field says the list sits in K/KeyboardLayout.kt, but the schema note for strings and lists names no file.
- `key:multitap`: The technical field says the list is in K/KeyboardLayout.kt, but the schema note for strings and lists names no file.
- `key:actionAlternatesAt`: The technical field says it is defined in K/KeyboardLayout.kt 'alongside actionAlternatesFirst', but the Int schema note names no file, and actionAlternatesFirst is listed in a separate booleans note (line 131 against 424), so 'alongside' is not supported.
- `key:shiftText`: The technical field says it is listed in K/KeyboardLayout.kt, but the schema note for strings and lists names no file.
- `concept:choose-action`: technical says holdAction has the same shape as a popup alternate; the facts only say holdAction is a nullable KeyAlternate and never tie KeyAlternate to the popup's alternates.
- `concept:press-kinds`: summary says a popup of alternates, one action and repeat all take turns rather than combine; the facts only say Repeat while held and Action on press and hold each remove the alternates fields, and say nothing about repeat and a hold action excluding each other.
- `concept:apply-to-keys`: summary repeats the concept label back and tells the reader that the facts do not say which settings carry across; that is a note about the evidence, not help text that says what the control does.

## actions

40 entries: 33 checked, 7 flagged. Not confirmed by the writer: 36. Left unwritten: none.

Flagged (first reason):
- `action:broadcast`: "Nothing is typed" is not stated anywhere in the facts.
- `action:delete`: tryIt says a leftward drag takes off whole words as the finger moves, but the facts give no default for Swipe deletes (words or characters) and do not say Swipe to delete is on by default.
- `action:double_consonant`: The link to Korean is not in the facts; the concept guide only says Korean composes syllables, not that this action belongs to Korean layouts.
- `action:field`: "Ties the key to one field kind" states no behaviour the facts support; nothing says the `kind` value is one of the eight field kinds from the glossary or what a press does.
- `action:han_script`: That this action changes the Traditional characters setting, the same one the 繁 button changes, is not stated in the facts; Han script could equally relate to Hanja or kanji.
- `action:mod`: The claim that a modifier changes what the next key sends is not in the facts; the only modifier fact is Modifier drag, where you drag from Shift, Ctrl, Alt or Meta onto a key and lift.
- `action:reading_column`: The claim that the action works on the held reading is a guess from the name alone; no fact says what reading_column does, and the name could equally refer to something else, such as a kana column.

## cards

32 entries: 27 checked, 5 flagged. Not confirmed by the writer: 19. Left unwritten: none.

Flagged (first reason):
- `card:number-row`: technical says number_row_hints 'shows the corner symbols on the digit keys, on by default'; both manual sections describe Hints on the number row as turning off / hiding the corner symbols on the digit keys, so the stated direction is not supported.
- `card:placement`: technical calls the 0 to 1 values 'fractions of the screen', including voice_bar_y_bias and voice_bar_dock_bias; the facts give only a unitless 0 to 1 range and never say what the value is a fraction of.
- `card:voice-input`: technical gives voice_mic_gain_db a unit of dB ('-10 to 20 dB'); the stated range has unit none, and units may be given only from the stated range.
- `card:look-switches`: tryIt says you can compare shapes or filters side by side; the facts only say the phone preview redraws at once after a pick, not that choices are shown together.
- `card:grids`: summary says the card shows the panel grids side by side; nothing in the facts supports that layout, and the advice line (Pick a panel, then drag the divider) suggests one panel is picked at a time.

## look

58 entries: 46 checked, 12 flagged. Not confirmed by the writer: 26. Left unwritten: none.

Flagged (first reason):
- `setting:auto_theme_enabled`: tryIt says that after turning it on and picking two themes, switching the phone between light and dark mode makes the keyboard follow. That only holds when the trigger is the system setting, and the facts do not give the default trigger. The step to pick the system setting as the trigger is missing.
- `setting:board_corners`: tryIt assumes the corners start ticked ("untick one corner") and that unticking any one corner shows a change. The facts give neither the default set nor the corner names, and with only Round top corners set, unticking a bottom corner would change nothing.
- `setting:hint_font_scale`: technical: 'The Appearance screen's reset removes the key' is not supported; the excerpt shows an unnamed reset block that removes hint_font_scale, and nothing in the facts says it belongs to the Appearance screen.
- `setting:hint_offset_dp`: technical: 'The Appearance screen's reset removes it' is not supported; the excerpt shows an unnamed reset block, and nothing in the facts names the screen it belongs to.
- `setting:hint_offset_x_dp`: technical: 'The Appearance screen's reset removes it' is not supported; the excerpt shows an unnamed reset block, and nothing in the facts names the screen it belongs to.
- `setting:key_font_id`: technical: 'Importing a single font file writes custom here' conflicts with the manual, which says importing writes into the one shared Installed fonts library; the excerpt that sets key_font_id to custom is unnamed and matches the manual's legacy single-file slot, not ordinary importing.
- `setting:key_popup`: summary and onOff: 'The other popup rows on this screen appear only while it is on' is not supported by this item's facts; only Popup on number pads is stated to depend on Key popup.
- `setting:key_popup_background`: basis: it says the source excerpt states that clearing the key puts the bubble back on the theme's colour, but this item's excerpt only shows that a null value removes the key; the return to the theme's colour is inferred from the dependency note, so the basis misstates its source.
- `setting:key_popup_offset_y`: summary: 'Raise it if your finger hides the bubble' is not supported; the source comment says a different slider, the one above, is what carries the bubble past the finger.
- `setting:key_popup_on_key`: summary and onOff: 'the distance and sideways shift rows apply only to the floating one' is not shown in this item's facts; the excerpt covers only the height keys and the theme pin.
- `setting:key_popup_pop_text_copies`: summary: 'one shortly after another', 'The key still types once' and 'a finished word still rises only once' are not in this item's facts; it has no manual section, and the source comment says only that a character is the only thing that rises more than once.
- `setting:key_popup_text_color`: technical says that once the colour is cleared the app falls back to its own default colour; the facts only say a colour set by hand under Key press wins over the theme's popup rows, which points to the theme's Popup text applying when none is set. Nothing supports an app default being used instead.

## feel

242 entries: 60 flagged, 182 checked. Not confirmed by the writer: 152. Left unwritten: none.

Flagged (first reason):
- `setting:adapt_to_taps`: The summary's claim that the keyboard uses learned tap positions to read a tap that strays toward a neighbour as the key you meant is not in the facts. The setting sits in the suggestion strip settings beside mistype_tolerance, and the source comment says the touch model ranks the strip, so the learned taps may affect suggestion ranking rather than which key is typed.
- `setting:address_bar_space_waits`: The off state ('In address bars, a space goes in as soon as you type it') is not supported. The entry itself says space_waits_for_next_key holds the same wait for every field, so with that key on, a space in an address bar could still wait while this is off.
- `setting:alternates_balanced`: The off state ('Rows fill one after another, so the last row can be short') is an invented behaviour. The facts give only the title Even rows.
- `setting:alternates_by_use`: The claims that turning it on again 'starts from the layout's order' and that with it off 'the popup keeps the layout's order' are not in this item's facts. The setter only shows that alternate_picks is removed. Other popup settings, such as the order of the alternates, may also set the base order.
- `setting:alternates_font_scale`: The technical field names the fallback key as popup_font_scale, but the excerpt shows only the constant POPUP_FONT_SCALE and never its stored key string. The entry is marked confirmed but states an exact key name that the facts do not give.
- `setting:alternates_hold_to_select`: The summary and on state describe picking an alternate by sliding to it and lifting there. That contradicts the title Choose without lifting (key alternates_hold_to_select), which points to choosing while still holding, without a lift. The facts do not describe the slide-and-lift behaviour.
- `setting:back_leaves_symbols`: The summary says Back takes you to the letters 'instead of closing the keyboard'. The facts do not say what Back does on a symbols page when this is off, so that is an invented behaviour.
- `setting:backspace_swipe_up_clears`: onOff.on says that with this on 'only the swipe down deletes lines' without a condition; the dependency note says this holds only when Swipe up or down to delete lines is also on ("With both on"). If line deleting is off, the swipe down deletes no lines either.
- `setting:cursor_word_steps`: technical says Stop at capitals and Stop at numbers appear with any value other than APP. This item's facts do not show that visibility rule or those row titles. Its source only declares the keys.
- `setting:cursor_word_stops_at_capitals`: tryIt names the Word steps options Spaces and Punctuation. The facts for this item show only CursorWordSteps.APP, so the other options are named without support.
- `setting:cursor_word_stops_at_digits`: tryIt names the Word steps options Spaces and Punctuation. The facts for this item show only CursorWordSteps.APP, so the other options are named without support.
- `setting:delete_hold_deletes_words`: technical says 'the word stop rows show while it is on'. Nothing in this item's facts says so: its source shows only a slider made visible by holdDeletesWords, and the dependency notes name only Letters before words and Word delete interval. confirmed is true while this claim is unsupported.
- `setting:double_space_undo`: The summary and tryIt say the Double space choice has an 'undo action' option. They also say that option rules out a full stop or a tab ('rather than a full stop or a tab'). The facts do not list the DoubleSpaceAction options and do not say the three keys exclude each other. The key could just as well be a separate undo behaviour.
- `setting:enter_longpress_emoji`: technical says the switch is listed with the Layout & size bottom row settings, but the facts only show it in AppearanceLayoutScreens.kt with keypress_ strings and a cut-off comment; no screen or group name is given
- `setting:feedback_respect_system_touch`: onOff.off says key vibration does not follow Android's switch when this is off, but the facts include a separate Vibrate past the system touch feedback switch row and a source note that some styles went silent with Android's switch off, so turning this off alone is not shown to stop following Android's switch
- `setting:forward_delete_swipe`: tryIt tells the reader to put a forward delete key on a layout; no fact says such a key exists or can be placed (the source only shows forward delete as a Shift+backspace option beside this one).
- `setting:gesture_apostrophe_key`: technical names the stored values OFF, COMMA and PERIOD, but this item's facts list no GlideApostropheKey values.
- `setting:gesture_apostrophe_s`: summary says the old switch is read only once; the source says it is read only to migrate it, and the fallback runs whenever gesture_possessive_key is unset, so 'once' is unsupported.
- `setting:gesture_loop_double`: The technical text says the switch has four sliders and lists gesture_loop_strength among them, and affects includes setting:gesture_loop_strength. This item's facts show only one slider (loop extent) gated on this switch, and the source comment speaks of 'the circle, and the three things that decide whether a curl is one', so a fourth slider, loop strength, is not supported.
- `setting:gesture_pause_letters`: The summary and on text say a pause offers 'that key's extra letters'. This item's facts do not say what is offered: the glossary says only that a pause marks a letter as in the word, and the source comment given here does not mention extra letters.
- `setting:gesture_picker_sensitivity`: depends lists setting:gesture_two_thumb, an id not named in this item's facts (the source only has a twoThumb variable and an offWithTwoThumb subtitle).
- `setting:gesture_pinch`: technical says clearing a binding puts it back to its default; the source says null puts it back to its default while KeyAction.None clears it, default or not.
- `setting:gesture_post_type_cooldown_ms`: The purpose 'so a quick tap that slides is not read as a word' is not in the facts; only the title, key name, 0 to 500 ms range and Off at 0 are given.
- `setting:gesture_retype_target`: depends lists setting:gesture_two_thumb, an id not named in this item's facts (the source only has a twoThumb variable).
- `setting:gesture_sentence_weight`: 'Higher values lean more on context and less on the shape you drew' is an invented trade-off; the facts give only the title, a multiplier display and a clamped range.
- `setting:gesture_shake_action`: The basis cites a source comment about shaking while the keyboard is up with a default of nothing, but no such comment is in this item's facts.
- `setting:gesture_shift_capitals`: technical and onOff say gesture_shift_glide_mode decides what the pass capitalises while this is on, and the basis cites source showing that choice only while this is on; this item's source does not show that visibility rule or the link.
- `setting:gesture_start_radius`: depends lists setting:gesture_typing, an id not named in this item's facts.
- `setting:gesture_start_threshold_slop`: depends and technical name letter_swipe_action, a stored key not named in this item's facts (the source only has a swipeAction variable and LetterSwipeAction.SELECT_KEY).
- `setting:gesture_swipe_continues_typed`: depends and technical name gesture_two_thumb, a key not named in this item's facts (the source only has a twoThumb variable).
- `setting:gesture_symbol_chords`: technical says clearing a binding puts it back to its default; the source says null puts it back to its default (none for most keys) while KeyAction.None clears it, default or not.
- `setting:gesture_two_thumb`: onOff.off claims glide typing works one finger at a time; no fact says this, only that Swipe finishes typed letters is shown while two-thumb typing is off.
- `setting:gesture_two_thumb_backspace_join_first`: technical says the row is enabled only when Two-thumb Backspace is not Current behavior; the source only shows enabled = custom && joinPossible and never defines custom, so this condition is not supported by the facts.
- `setting:gesture_two_thumb_pause_pinyin`: technical says the row is at the Advanced depth and shows only while two-thumb typing is on and Finish a two-thumb word is not Space; the item's source (TwoThumbPinyinPauseRow) gives no level or visibility condition.
- `setting:gesture_two_thumb_word_end`: affects lists setting:gesture_two_thumb_pause_pinyin, which is not named in this item's facts or the SYSTEM text; the dependency note covers only the pause sliders and Show the pause on the strip.
- `setting:gesture_vocabulary`: technical says each choice past the first is labelled with a word count; the source only shows options with rank 0 use a plain label and the others a truncated plural resource, so neither 'past the first' nor 'word count' is supported.
- `setting:gesture_wiggle_double`: onOff.off says a wiggle is read as part of the glide; no fact describes what happens with the switch off.
- `setting:gesture_word_preview`: The summary and tryIt describe the preview as a 'small pill' above the finger, but nothing in this item's facts mentions a pill or its shape.
- `setting:gesture_word_preview_background`: The summary and tryIt call the preview a 'pill', but nothing in this item's facts names a pill.
- `setting:gesture_word_preview_offset_x`: The purpose 'so your thumb does not cover it' is not in the facts. No manual section or info text gives a reason for the shift.
- `setting:gesture_word_preview_text_color`: The summary and tryIt refer to the 'glide preview pill', but nothing in this item's facts mentions a pill.
- `setting:globe_as_emoji`: The technical field and affects name globe_tool / setting:globe_tool, but that key is not named in this item's facts. The manual only names the row 'Key in place of 🌐', and the excerpt shows an unnamed follow-on row.
- `setting:globe_in_one_place`: The tryIt claims the setting keeps 🌐 in the same place across layouts. Nothing in the facts says what it holds the key steady against, or that switching layouts shows the effect.
- `setting:globe_tool`: The technical field says the row shows only while the 🌐 key is shown and globe_as_emoji is on, and the basis cites the source for this. This item's excerpt has no visibility condition for the row.
- `setting:key_repeat_interval`: tryIt claims backspace and space repeat at this older speed if you never changed the newer intervals; the source only uses key_repeat_interval when it was stored, otherwise the app default applies, and the app has no slider that writes this key, so the person cannot see this effect.
- `setting:key_sound`: onOff.on says rows such as Where sounds play and Volume follows appear when the setting is on; nothing in this item's facts names a Volume follows row or shows which rows depend on Key sound being visible.
- `setting:key_sound_style`: The Click option and the claim that the style goes back to a click when the pack in use is removed are not in this item's facts; the excerpt names only CUSTOM and PACK and shows no forget-pack fallback.
- `setting:long_press_a_select_all`: technical: the claim that long_press_letters must be exactly six characters or it is refused is not in this item's facts; the excerpt only shows the letters being read from long_press_letters.
- `setting:long_press_c_copy`: technical: the claim that long_press_letters must be exactly six characters or it is refused is not in this item's facts; the excerpt only shows the letters being read from long_press_letters.
- `setting:long_press_v_paste`: technical: the claim that long_press_letters must be exactly six characters or it is refused is not in this item's facts; the excerpt only shows the letters being read from long_press_letters.
- `setting:long_press_x_cut`: technical: 'or it is refused' is not supported; this item's excerpt cuts off at 'Anything that is not six characters' and never says what happens to such a value.
- `setting:shift_recases_word_at_caret`: onOff.on: 'Caps Lock needs a hold past the long-press time' drops the condition in the dependency note, which says the hold is needed only with the cursor on a word.
- `setting:space_long_swipe`: technical: 'A chosen action is kept in space_swipe_actions' is not in this item's facts; the excerpt never links space_long_swipe to space_swipe_actions.
- `setting:space_short_swipe`: technical: 'The chosen action is kept in space_swipe_actions' is not in this item's facts; the excerpt shows only swipeBindings.bindingOf, not the stored key.
- `setting:space_swipe_up_numpad`: technical: 'An old backup that carries only this switch is read the same way again' is not in this item's facts; the excerpt shows only that the switch is read until space_swipe_up is written and that writing it removes the switch.
- `setting:space_swipe_up_touchpad`: technical: 'An old backup that carries only this switch is read the same way again' is not in this item's facts; the excerpt shows only that the switch is read until space_swipe_up is written and that writing it removes the switch.
- `setting:trackpad_mouse_enabled`: technical says the pointer speed, acceleration, scroll speed and natural scrolling rows show only while this is on; the item's source excerpt shows only one NavRow gated on it and the manual section names none of those rows.
- `setting:trackpad_pointer_accel`: basis cites the mouse mode manual section, but this item's facts list no manual sections.
- `setting:volume_cursor`: summary says the volume keys select text whenever Shift is on; the dependency note ties this to the Shift selects as you swipe setting, which the entry leaves out.
- `setting:web_backspace_key_events`: The summary says that with it on the keyboard sends backspace as a key press 'rather than deleting the text itself'. Nothing in the facts says how backspace deletes text when the switch is off, so this contrast is an invented behaviour.

## layout

116 entries: 89 checked, 27 flagged. Not confirmed by the writer: 68. Left unwritten: none.

Flagged (first reason):
- `setting:arrow_row_height`: tryIt says the arrow row grows taller than the number row, but this item's facts give no number row height, so that comparison is unsupported.
- `setting:arrow_row_on_top`: The claim that the row otherwise sits at the bottom, under the spacebar (summary and onOff.off) is not in this item's facts. Only the title 'Arrow keys on top' and the visibility on arrow_row are given.
- `setting:arrow_row_order`: 'Four' arrow keys is not stated in this item's facts.
- `setting:bottom_row_height`: tryIt says raising the slider a little makes the bottom row grow. The range starts at 0 dp and no lower fixed height or follow-keys height is given, so a small value could make the row shorter. The claim is unsupported.
- `setting:custom_arrow_row`: affects lists setting:arrow_row_order, but this item's facts never name arrow_row_order or Arrow order.
- `setting:extend_edge_keys`: onOff.off says a tap in the gap does nothing. No fact supports this; the basis says it is inferred.
- `setting:full_bleed_extra_height_dp`: The summary applies the setting to all tool panels, but the source keeps a separate panel_over_keys_extra_height_dp and per-tool heights. The facts do not show which panels this full-bleed value covers.
- `setting:full_height_ime_window`: The summary and onOff say the window runs the full screen height when on and matches the keyboard's height when off. This is guessed from the title alone; no fact describes the behaviour.
- `setting:hw_auto_show_ui`: The summary says that with it off nothing is shown for any shortcut. The dependency note only says the Ctrl+Space language list is not shown, so the general claim is unsupported.
- `setting:hw_follow_on_screen_layout`: The summary's contrast 'rather than what is printed on the physical keys' is not in the facts; only the title and a boolean key are given, so what the letter keys do when the switch is off is not stated.
- `setting:hw_pick_mode_key`: The summary says that in pick mode the strip comes up without the on-screen keys, but this item's facts do not say so (its manual text only covers which keys can be the pick mode key and that none is set at first).
- `setting:hw_suggestion_hotkeys`: The tryIt has the reader press Alt with 1 without first choosing the Alt + number mode, and the facts do not say that Alt + number is the default, so the step may do nothing.
- `setting:key_gap_row_scale`: The claim that turning it down with a low Key height makes the keyboard very compact is not in this item's facts: there is no manual section here, and the source excerpt does not say it.
- `setting:keyboard_alignment`: The summary says it picks which edge the keyboard sits against, and tryIt says the keys move to the other side. The item's facts give no choices for this setting, so 'edge' and 'other side' assume options that are not listed. A KeyboardAlignment value need not be an edge.
- `setting:language_detection`: The row names 'Detection strength' and 'Remember each app's language' do not appear in this item's facts.
- `setting:one_handed_layout`: basis cites the One-handed mode manual section, but this item's facts list no manual sections; with confirmed true, the summary's 'goes back to the layout you normally type with when it is off' rests on a source not given here.
- `setting:one_handed_portrait_only`: 'It is off by default' is not in this item's facts (no manual section, and the source does not give the default).
- `setting:panel_height_per_tool`: tryIt says to drag a tool's panel taller to set its own height, but the facts do not say how a tool's height is set; the basis itself says this is not stated.
- `setting:split_left_width`: The summary says a narrower half stays at its own edge with narrower keys and the gap takes the room it gives up, so the right half does not move. This item has no manual section, and its source excerpt and the system text do not support any of that.
- `setting:split_right_width`: The summary says a narrower half stays at its own edge with narrower keys and the gap takes the room it gives up, so the left half does not move. This item has no manual section, and its source excerpt and the system text do not support any of that.
- `setting:split_spacebar`: onOff.on says on is the default. The facts give no default value for split_spacebar.
- `setting:symbol_row_height`: Summary says shortening gives the keys below more room and raising it can match the number row; this item has no manual section and the source does not say this.
- `setting:symbol_row_lines`: Summary and values give a limit of four lines (values 1 and 2 to 4), but no range, maximum or default is given in this item's facts.
- `setting:symbol_row_scroll`: Option label 'Each line alone' is not in this item's facts; the source only gives SEPARATE with an unshown string resource.
- `setting:symbols_return_chars`: Summary says digits are left off the starting list on purpose so typing a number keeps you on the symbols; not in this item's facts.
- `setting:symbols_return_on_send`: Says it also applies when Enter runs a search; the facts only mention a message sent from ?123.
- `setting:symbols_return_on_space`: The example of typing 5 then space to type pm is not in this item's facts.

## text

359 entries: 297 checked, 62 flagged. Not confirmed by the writer: 253. Left unwritten: none.

Flagged (first reason):
- `setting:auto_apostrophe`: The off state 'A contraction needs its apostrophe' is a general typing claim the facts do not support; the only fact is that unambiguous contractions can be swiped without an apostrophe only while it is on.
- `setting:auto_backup_s3_endpoint`: The technical claim that with another preset the endpoint is filled in for you and shown as text is not in this item's facts; the excerpt only shows the field for the Custom preset.
- `setting:auto_backup_s3_path_style`: The summary's 'rather than in the server name' is outside knowledge; the facts give only the title 'Put the bucket in the path'.
- `setting:auto_backup_staggered`: The summary's 'rather than only the most recent run' is unsupported and misleading: the facts say only that older generations are spread out in time past the newest ones, not that the off state keeps only the most recent run.
- `setting:auto_download_language_data`: basis cites the manual's Your languages and adding one section, but the only manual section in this item's facts is the Dictionaries Options section; the supported sources are the concept guide and the dependency list.
- `setting:auto_pair_romanized`: summary says the setting saves you from pairing romanised languages by hand; nothing in the facts says a manual pairing exists or what the language is linked to ('its related language').
- `setting:auto_space_after_punctuation`: technical says a custom setting switch button can also flip it; nothing in this item's facts names this setting as a custom button toggle.
- `setting:autocorrect`: basis cites the manual's One language at a time section, but this item's facts list no manual sections; the supported sources are the concept guide, the dependency list and the source excerpt.
- `setting:autocorrect_adaptive`: confirmed is true and basis cites the manual's autocorrect section, but this item's facts list no manual sections.
- `setting:autocorrect_confidence`: confirmed is true and basis cites the manual's autocorrect section, but this item's facts list no manual sections.
- `setting:autocorrect_learned_gate`: summary says the gate acts on corrections drawn from what the keyboard has learned from you; the facts give only the title, so what it gates is not supported.
- `setting:automation_enabled`: technical says the per-permission automation_allow_ rows show only while this switch is on, but the source only shows that some item follows inside if (automation.enabled); what that item is is not shown, so the claim goes beyond the facts in an entry marked confirmed.
- `setting:block_offensive_words`: summary and onOff present the manual's blacklist filtering (completions, next-word predictions, Avro suggestions, glide results, next-best word on a glide) as what this switch does, but nothing in the facts ties Block offensive words to the blacklist section.
- `setting:cjk_kyujitai_output`: The summary says Japanese candidates never pass through the Chinese Traditional conversion. This item has no manual section ('none found'), and neither its source excerpt nor the SYSTEM text says this.
- `setting:cjk_reading_in_field`: The summary and onOff 'on' say the reading is underlined in the text field. Nothing in this item's facts says so: the dependency note gives only 'off shows the reading at the start of the candidate strip', and this item's source excerpt has no comment about underlining.
- `setting:cjk_traditional_output`: The summary says 'A reading you are still typing is redrawn in the new script when you switch.' This item has no manual section, and neither the dependency notes nor this item's source excerpt say this.
- `setting:conjunct_backspace`: This item's source excerpt shows only the tail of the comment ('in. Never written again.'). The claim that the switch 'is read once so an install that had it on keeps whole-cluster deletion' is not given in this item's facts.
- `setting:dynsticker_style`: Technical says the row shows only while dynamic stickers are on and 'offered as you type'; the source gates it on an unnamed inTray flag, and nothing in the facts says what that flag is.
- `setting:emoji_bar_content`: Summary says favourites always sort first whatever the choice; nothing in this item's facts supports it. The glossary's 'favourites pinned first' is about the History tab, not the emoji row.
- `setting:emoji_bar_count`: Summary says the row's width is split into this many slots and the emoji shrink to fit; this item's facts give no description of the behaviour (no manual section and no range).
- `setting:emoji_bar_scrollable`: 'On by default' is not in this item's facts.
- `setting:emoji_full_bleed`: Technical says media_full_bleed serves the GIF and sticker panels; the facts show only the key name and never say what it controls.
- `setting:emoji_media_switcher`: The switch is said to hold an emoji button alongside GIF and sticker buttons; the facts only name GIF and Sticker buttons.
- `setting:emoji_mix_cell_size`: "Bigger cells show fewer mixes at a time" is not supported by the facts.
- `setting:emoji_mix_order`: The option labels "Yours first" and "Source order" are not given; the source only has the enum names YOURS_FIRST and SOURCE with unseen string resources.
- `setting:emoji_mix_panel_strip`: "So you can send one without opening the Mixes panel" is an unsupported claim about purpose and behaviour.
- `setting:emoji_mix_style`: The Chip meaning (a chip on the strip offers the mixes) is inferred; no fact describes the CHIP choice.
- `setting:emoji_tab_min_width`: "Narrower tabs fit more on the strip at once" is not supported; the basis itself says no source describes the effect.
- `setting:fancy_style`: The technical claim that an unset fancy_tool_style follows this style (and so the affects link to setting:fancy_tool_style) is not supported: the source says an empty fancy_tool_style follows the strip, and nothing in the facts says the strip's pick is the fancy_style value.
- `setting:hug_punctuation_marks`: technical says the value holds one character per mark; the source only shows whitespace being stripped and the text cut to a maximum length, not how marks are separated or counted
- `setting:lm_strength`: The summary says the value sets how much the model moves the word you are typing. This item's excerpt shows only the end of the source comment ('engine's shipped blend, so 100% is exactly what it always did'), so that part is unsupported here.
- `setting:neural_context`: 'Uses the text around the word' is inferred from the title. The facts say only that the model moves a word being typed.
- `setting:neural_leads_langs`: 'Choose the word rather than only offering it' is an invented contrast. The facts give only the title and the dependency on Neural suggestions, and do not say what the model does when this is off.
- `setting:phonetic_english_langs`: technical: the item's facts never give the contents of LEGACY_PHONETIC_ENGLISH_LANGS, so the claim that the old switch treats Bangla and Hindi (bn, hi) as on is unsupported.
- `setting:phonetic_english_switch`: summary and onOff: no manual text or source comment says what the row does. 'Puts a switch on the suggestion strip' and 'The suggestion strip carries the switch' are guesses from an ambiguous title, which could equally mean switching to English from the strip.
- `setting:pinyin_double_pinyin`: options: 'Picking it with nothing written yet opens the editor' is not in this item's facts; the source excerpt stops before any editor behaviour.
- `setting:recent_word_bar`: affects lists setting:recent_word_placement and setting:recent_word_steady, but neither id or key is named in this item's facts.
- `setting:recent_word_placement`: depends lists setting:recent_word_bar, but that id or key is not named in this item's facts.
- `setting:recent_word_steady`: depends lists setting:recent_word_bar, but that id or key is not named in this item's facts.
- `setting:register_priors`: 'Off, the same suggestions are offered whatever the app' is an absolute claim the facts do not support; they show only an Advanced toggle titled 'Adapt to app tone', so they say nothing about other ways suggestions may differ by app.
- `setting:smart_chip_contact_message_app`: confirmed is true and basis cites the manual section 'Calling or texting a contact', but this item's facts have no manual sections (none found).
- `setting:smart_punctuation`: tryIt names a Punctuation group on the language screen; nothing in this item's facts names that group.
- `setting:smart_suggestions`: The summary names the rows Convert units and Tool keywords, but neither title appears in this item's facts; the facts give only stored keys such as smart_units and smart_tool_keywords.
- `setting:snippets_in_secure_fields`: The summary says password fields are 'otherwise treated as secure fields', which implies this switch changes how secure fields are treated. Nothing supports that: the facts say a password field always gets the secure rules, and a mode cannot change field protections.
- `setting:sticker_send_mode`: affects lists setting:sticker_suggest, an id this item's facts do not name; the dependency note names only 'Stickers as you type'.
- `setting:sticker_suggest_delay_ms`: technical says the row is at the Advanced level, and tryIt says to show the advanced rows, but this item's source excerpt shows no level for the delay row.
- `setting:sticker_suggest_steady`: depends lists setting:sticker_suggest_style, an id this item's facts do not name; the dependency note names only 'Where they show'.
- `setting:suggestion_long_words`: The summary says a narrowing choice brings up Narrowest letters and a shrinking choice brings up Smallest text, but this item's source excerpt does not show those rows or their visibility conditions; the ChoiceSetting is cut off before its options.
- `setting:suggestion_new_word_color`: The technical claim that clearing the colour makes unknown words draw like any other word again is not in this item's facts: the excerpt only shows that null removes the key and that the settings picker falls back to the app theme's onSurface colour. The basis cites a code comment about clearing the key that this item does not contain.
- `setting:suggestion_overflow`: tryIt names a setting called Scroll the suggestions, which is not named anywhere in this item's facts.
- `setting:suggestion_primary_color`: The summary and technical claim that clearing the colour lets the strip follow the theme again is not in this item's facts: the only comment in the excerpt is about the new word colour, and the picker fallback is the settings app's onSurface colour, not the keyboard theme. The basis cites a comment this item does not contain.
- `setting:suggestion_scrollable`: The claims that a scrolling strip draws every word whole and that Shorten long words is hidden while it is on are not in this item's facts; the excerpt only shows the More suggestions arrow row depending on scrollable. The basis cites a comment about drawing every word whole that this item does not contain.
- `setting:suggestion_text_scale_by_lang`: The basis cites the per-language setter's comment, but this item's source excerpt does not include that comment; it starts at the function itself.
- `setting:suggestion_tinted_slots`: The technical text says both suggestion_primary_color and suggestion_new_word_color are removed when cleared 'so the strip follows the theme again'; the source says that only for the primary colour, while clearing the new-word colour makes unknown words draw like any other again.
- `setting:suggestions_expanded_grid`: The summary says the row appears only 'while more suggestions are available', which reads as a runtime condition; the source shows the row is visible only while a more-suggestions setting is on (moreSuggestionsOn), as the technical text says.
- `setting:typed_word_first`: onOff.off says the word as typed 'does not take the first place', which claims it is never first; the facts only support that the switch puts it first when on, not that off keeps it out of first place.
- `setting:dynsticker_enabled`: technical says the other rows on the page (plural) are visible only while it is on, but the source excerpt shows only the single row after the toggle gated on enabled; the rest is extrapolated.
- `setting:dynsticker_in_tray`: summary, onOff and technical say several rows that tune what is offered show only while it is on ("the rows after it need both on"), but the excerpt shows only one following row gated on enabled && inTray, and nothing says what those rows tune.
- `setting:smart_chip_intents`: The summary says the chip hints at translating what you type, but the facts give only the title Translate hints and the translate chip family; what brings up the chip is not stated, as the entry's own basis admits.
- `setting:vocab_nudge_scope`: The summary says the row shows only while 'Offer stronger words' is on, but that label is not in this item's facts; the source only shows visible = nudges (vocab_nudges).
- `setting:vocab_nudge_self`: The summary says the row shows only while 'Offer stronger words' is on, but that label is not in this item's facts; the source only shows visible = nudges (vocab_nudges).
- `setting:word_menu_items`: The technical field gives the Correct marker as '~correct', but this item's excerpt shows only the constant name WORD_MENU_CORRECT_MARK, not its value; only ~synonyms and ~rank are given.

## data

110 entries: 96 checked, 14 flagged. Not confirmed by the writer: 86. Left unwritten: none.

Flagged (first reason):
- `setting:data_saver_manual`: technical says the row sits beside 'Turn on by itself', but the facts for this item only show an unnamed choice row after it in the same group; that label is not given here.
- `setting:download_mirror`: values lists an 'Empty' value, but this is a free text field, not a number or choice field, so values should be an empty list.
- `setting:invite_pretix_url`: The summary says the Organizer row and a token field appear once the address is filled in, but this item's source only shows that some text field follows inside the not-blank check; neither the Organizer label nor a token field is in the facts.
- `setting:onboarding_persona_languages`: The entry title is 'How many languages you type', but the app title given in the facts is 'Just one'.
- `setting:power_saving_drop_animations`: The technical claim that picking Custom writes nothing is not in this item's facts: the source shows only the bundle writing every drop key, and the dependency notes say only that What to drop reads Custom when a switch is changed by hand.
- `setting:power_saving_trigger`: The options list names four choices (Off, Battery saver, Low battery, Either) that the facts do not list; the rules allow options only when the facts give them.
- `setting:secure_window`: The only evidence is the title and a source comment saying the keyboard is kept out of screenshots 'where what is typed is private', which may mean only in private contexts. The on value ('The keyboard is left out of screenshots') and the tryIt (any field: 'the keyboard should not appear in it') claim it works everywhere, and nothing in the facts supports that.
- `setting:settings_favourites_button`: The summary says the button 'takes you to the settings you marked as favourites', but no fact says what the button opens. The entry's own basis says what it opens is not described, so the summary states as fact something the basis admits is unknown.
- `setting:status_icon_chips`: The summary and onOff say a status icon itself first appears as a chip; the facts give only the title 'Show a chip first' and that it is an advanced status icon row, so what is shown as a chip, and before what, is not supported.
- `setting:status_icon_clock`: The summary, tryIt and onOff place the icon on the toolbar, but this item's facts show only the stored key among the status icon preferences; nothing in them says where the icon appears.
- `setting:status_icon_special_days`: The tryIt says to look at the end of the toolbar; this item's facts tie the setting to toolbar status icons but say nothing about the icon sitting at the end of the toolbar.
- `setting:status_icon_todo`: The summary, tryIt and onOff place the icon on the toolbar, and the tryIt at its end; this item's facts show only the stored key among the status icon preferences, the to-do toolbar tool and its backup section, not where a status icon appears.
- `setting:typing_stats_enabled`: The technical text says stats_version is raised by one 'when the statistics change version'; the excerpt shows only that bumpStatsVersion adds one, not when or why it is called.
- `setting:verify_checksums`: The summary says each downloaded file is checked against its published checksum; the glossary says a checksum is optional for every addon type except plugins, and an addon from a manifest with no checksum is installed unverified, so not every download has a checksum to check.

## tools

633 entries: 539 checked, 94 flagged. Not confirmed by the writer: 459. Left unwritten: none.

Flagged (first reason):
- `setting:ai_assistant`: onOff.off says the phone keeps its assistant 'unless you picked WM Keyboard', implying WM Keyboard can stay the assistant while the switch is off; the facts say the switch alone changes nothing until you pick it, and the source comment says the setting switches the service, so nothing supports WM Keyboard staying the assistant with the switch off.
- `setting:ai_local_context_tokens`: The value 0 'Leaves the size to the model' is inferred from a string resource name (toolai_ai_local_context_model_label) and the code storing 0; no fact in this item states what 0 means, yet confirmed is true.
- `setting:ai_strip_suggest_composing`: affects lists setting:ai_strip_suggest_composing_delay and setting:ai_strip_suggest_composing_timeout, but nothing in this item's facts shows this switch affecting those sliders; the excerpt only names their stored keys.
- `setting:ai_strip_suggest_prompt`: The summary says the instructions are 'added to what each request asks for'. The facts never say how the prompt is used (added, replacing or otherwise), and the basis itself admits this is not stated.
- `setting:ai_tool_web_fetch`: technical says 'While it is on, the ai_tool_max_rounds row is shown', but this item's facts do not include the visibility rule for the Lookups per answer row.
- `setting:calendar_holiday_country`: technical says the country is picked from a country dialog; nothing in this item's facts shows a dialog.
- `setting:calendar_on_this_day`: technical says the Wikipedia feed server can be changed at the Advanced level; this item's facts say nothing about changing the server or its level.
- `setting:calendar_save_mode`: Option name 'Keyboard' is not in the facts; the source gives only the enum KEYBOARD and a string resource id, not the label.
- `setting:camera_capture_max_px`: summary claims bigger photos are sharper but larger files; no fact says this.
- `setting:camera_location_caption`: technical says the row sits beside Stamp the place on photos; this item's facts do not show that row next to it.
- `setting:camera_mode_rail`: The summary says that with it off 'the camera stays a plain photo camera'. The facts only say the rail is turned off. The camera also offers Search and Translate, so 'plain photo camera' goes beyond the facts.
- `setting:camera_save_to_gallery`: The summary says the photo is kept in the gallery 'as well as using it where you took it'. Nothing in the facts says what the Camera tool does with a photo besides saving it.
- `setting:clip_write_own_row`: The summary places the row 'above the keys'. The source comment is cut off ('gets a row of its own, at') and does not say where the row goes.
- `setting:clipboard_backspace_undoes_paste`: The summary and onOff say this works with one press 'straight after' or 'right after' a paste. The basis admits no fact describes the timing or limits, so that timing condition is unsupported.
- `setting:clipboard_copy_tidy`: The summary says this switch extends Plain letters to Old Italic letters, which implies Plain letters leaves them alone otherwise. The facts do not say that, and the title ('Always change') and the entry's own off text ('not always changed') suggest Plain letters can already change them in some cases.
- `setting:clipboard_detect_entities`: The technical text lists 'Show the found parts on the suggestion strip' among the rows this switch gates, and affects includes setting:clipboard_fragments_on_strip. The dependency note for Detect codes, numbers and links names only Show the found parts as icons on each clip, Copy picked parts to the clipboard, Phone number formats, Your own detects and Extract. Nothing in this item's facts says the strip row is gated.
- `setting:clipboard_preview_lines`: The summary says the slider reads as automatic 'at the lowest setting', but the facts only show that a value of 0 is displayed as automatic; the range (ClipPreviewLinesRange) is not stated, so 0 being the lowest setting is unsupported.
- `setting:clipboard_recent_chips`: The technical field names a stored key clipboard_suggest_recent, which does not appear in this item's facts; the source only shows a variable suggestRecent gating the row.
- `setting:clipboard_refused_image`: The basis cites a source comment saying a picture the field will not take is pasted, shared or copied, but no such comment is in this item's facts; the only comment is about the row being Standard with three outcomes.
- `setting:clipboard_text_only`: technical says that while Text only is true clipboard_user_screenshots is 'shown off'; the facts only say Your screenshots is greyed out, nothing says its switch is shown as off.
- `setting:clipboard_tuck_expired_chip`: summary says an expired chip waits at the end of the strip 'instead of in front'; the facts only say it waits at the strip's end and never say where the chip sits otherwise.
- `setting:clipboard_word_suggestions`: technical says it sits on the 'Typing suggestions screen'; the facts only show it in TypingSettingsScreens and never name a suggestions screen.
- `setting:crypto_enabled`: The summary and tryIt say extra coin rows appear under the switch once it is on, but the source puts them at the Advanced depth only, so at the Standard depth nothing new appears. The onOff text gets this right; the summary and tryIt do not.
- `setting:currency_auto_fetch`: 'instead of waiting for you to ask' is not in the facts: nothing says how rates are fetched while the switch is off.
- `setting:currency_keys`: The tryIt sends the reader to the symbols page to see the currency keys, but the facts never say where currency keys appear, and the entry's own basis admits this.
- `setting:deepl_write`: 'as well as its translation' is not supported: deepl_translate is a separate key, and nothing says translation stays on or is tied to Write.
- `setting:extensions_enabled`: The tryIt says that turning the Mixes panel tool off and on makes its bundle on Extensions follow. The source turns a bundle off only when its last tool goes off, and the Mixes panel shares its bundle with GIFs, stickers and others, so turning one tool off would not normally switch the bundle off.
- `setting:floating_button_animation_speed`: tryIt says the floating button's menu follows this speed, but nothing in this item's facts says which animations the slider affects; the basis itself admits this is not given.
- `setting:floating_button_double_tap_typing`: depends lists setting:floating_button_while_typing and technical names the stored key floating_button_while_typing, but the facts show only the row's visibility on button.whileTyping and never name that key or id.
- `setting:floating_button_over_keyboard`: summary and tryIt name a control 'Show while typing', but no such label appears in this item's facts; the source only shows a whileTyping condition.
- `setting:floating_button_pill_length`: summary names the parent control 'Thin pill on the edge', but that label is not in this item's facts; the source only shows the row is visible while edgePill is on.
- `setting:floating_button_pill_thickness`: summary names the parent control 'Thin pill on the edge', but that label is not in this item's facts; the source only shows the row is visible while edgePill is on.
- `setting:floating_button_tap_typing`: summary and tryIt name a control 'Show while typing', but no such label appears in this item's facts; the source only shows the row is visible while whileTyping is on.
- `setting:floating_button_while_typing`: onOff and technical name a row 'Float over the keyboard', but that label is not in this item's facts; the excerpt cuts off before the row's title and only shows its visibility rule and code comment.
- `setting:floating_keyboard_landscape`: technical: 'so landscape keeps what it had' is not supported. While floating_keyboard_landscape is unset it reads the built-in landscape default (defaults.floatingKeyboardLandscape), but the source copies the portrait value (floating_keyboard or SettingsDefaults.floatingKeyboard) into it. Landscape only keeps its earlier value if those two happen to match, and the facts do not show that.
- `setting:gallery_hidden_folders`: basis cites 'a code comment saying these folders are left out of the gallery', but no such comment is in this item's source excerpt. The '#970' comment appears only in another item's facts. The 'altogether' wording in the summary rests on that same missing comment.
- `setting:gallery_save_edited`: technical: 'Only shown in builds that include the gallery browser' is not supported by this item's facts. Its source excerpt shows no ChannelFeatures.GALLERY_BROWSER condition around this toggle.
- `setting:gallery_start_expanded`: The summary says the full height saves you dragging the panel up. Nothing in the facts says the Gallery panel can be dragged to resize it. That is an invented behaviour.
- `setting:ha_smart_chip`: The summary says the chip lets you send a command to your home without opening the tool. The facts give only the title and a visibility condition. Nothing says what pressing the chip does or that it sends a command, so this is an invented behaviour.
- `setting:kde_pad_sensitivity`: The example value 1.5× is not in the facts; the pad speed range and default are not stated, so no sample value can be named.
- `setting:kde_scroll_speed`: The example value 1.5× is not in the facts; the pad speed range and default are not stated, so no sample value can be named.
- `setting:kde_share_sheet`: technical and basis say the row sits in the KDE Connect Sharing group, but this item's source excerpt does not show which group the row belongs to.
- `setting:launcher_combos`: technical claims adding a pair appends it and the same pair in the same order is kept once; this item's facts show only a generic edit function that removes the key when the list is empty, nothing about appending or de-duplication.
- `setting:launcher_icon_shape`: The System option's label and meaning (icons keep the shape the phone gives them) are not in the facts; the excerpt is cut at LauncherIconShape.SYSTEM.
- `setting:launcher_recents`: 'Newest first' (summary and technical) is not supported by this item's facts: the excerpt only shows the list being split on tabs, capped and removed, not the order entries are written in.
- `setting:launcher_sort`: The option labels 'Alphabetical' and 'Recent first' (and 'recent first' in tryIt) are not in the facts: the excerpt gives only the stored values ALPHABETICAL and RECENT_FIRST, and the displayed labels are unknown string resources.
- `setting:lookup_card_style`: The option label 'Sheet' is not in the facts: the manual names the Beside the word option but only describes the default as 'a short sheet', and the SHEET value's displayed label is not given.
- `setting:notes_editor`: technical gives the stored names as 'rich or Markdown', but the source stores value.name of NoteEditorKind, which is RICH or MARKDOWN; valueOf is case-sensitive, so a lowercase value written into an export would fall back to the default.
- `setting:notes_panel_layout`: technical gives the stored names as 'shelf or timeline', but the source stores value.name of NotesPanelLayout, which is SHELF or TIMELINE; valueOf is case-sensitive, so a lowercase value would fall back to the default.
- `setting:notes_panel_start`: technical gives the stored names as 'list or last note', but the source stores value.name of NotesPanelStart, which is LIST or LAST_NOTE; 'last note' is not a value that reads back, and valueOf is case-sensitive.
- `setting:notes_sticky_headings`: technical gives the stored names as 'off, lists or all', but the source stores value.name of NoteStickyHeadings, which is OFF, LISTS or ALL; valueOf is case-sensitive, so a lowercase value would fall back to the default.
- `setting:octopus_kinds`: The options list gives COMPLETION, CORRECTION and NEXT_WORD as if complete, but the source excerpt is cut off after NEXT_WORD, so there may be more kinds; the facts do not support presenting these three as the full set.
- `setting:octopus_suppress_hints`: The claim that the corner hint is hidden only 'while words show on the keys' (onOff and tryIt) is a condition not given in the facts, and the reason 'so it does not crowd the predicted words' is likewise unsupported; the facts give only the title and a boolean key.
- `setting:photo_rotate_sources`: The option name 'Photo collection' for the saved source is not stated in the facts; the source shows only a SAVED source kind with a string id, and 'Photo collection' is the app title of the whole row.
- `setting:photo_rotation_state`: The title 'Rotating photo record' is invented and does not match the given app title 'Offer the fingerprint first'; the conflict between the app title and the source needs resolving rather than a made-up title.
- `setting:pw_symbols`: The onOff text says the text row shown while Symbols is on is 'for them' (the symbols); the source cuts off at TextFieldSetting( with no label, so what that field holds is not given.
- `setting:pw_uppercase`: 'Turn it off for passwords in small letters only' is not supported: turning off capitals does not make the password letters only, since the Digits and Symbols switches are separate and can still add numbers and symbols.
- `setting:search_open_in_browser`: The off text says the default choice (the menu) applies, but that holds only while search_result_tap is unset; once search_result_tap has a value, that value applies whatever this key says.
- `setting:selection_macros_enabled`: Summary says tapping any button puts the result in place of the selection and Undo on the bar takes it back; the manual says this only of plugin actions, and other facts show actions that do not replace the selection (for example Add to calendar going to the calendar app).
- `setting:selection_macros_list_version`: Summary and tryIt describe picking which actions show as icons only, but this key is an int version number for the stored action list; it does not pick icon-only actions (that is selection_macros_icon_only).
- `setting:selection_macros_on`: Summary and tryIt describe picking which actions are drawn as icons only, but this key is the set of actions that are on; ticking an Icon only box does not write it (icon-only picks are stored in selection_macros_icon_only).
- `setting:selection_macros_order`: Summary and tryIt describe picking which actions are drawn as icons only, but this key stores the bar's order of actions; ticking an Icon only box does not write it.
- `setting:selection_macros_system_menu_off`: Technical says an empty or missing set means every chip shows; a missing key falls back to defaults.selectionMacros.systemMenuOff, whose value is not given, so that claim is unsupported.
- `setting:selection_mode_hold`: Summary claims the switch lets you mark text 'without first switching selection on another way'; nothing in the facts supports this comparison.
- `setting:selection_mode_multi_tap`: Summary says the presses must be 'quick'; no timing is given in the facts.
- `setting:send_downloads`: Summary says you pick 'from the counts the server offers', but the source takes the choices from SendServerConfig.DEFAULT, a fixed default server configuration, not from the server in use.
- `setting:send_keep_direct_link`: Summary claims the direct link is kept 'so the other device can still reach the file'; the facts give only the title and the visibility rule, and say nothing about what the direct link is for.
- `setting:share_sheet_enabled`: Summary, tryIt and onOff name the row revealed below as 'Show recent apps', but the item's excerpt cuts off before that row's title, so its name is not in the facts.
- `setting:share_sheet_recents`: Technical says a key can be dropped from the sheet's hold menu, but this item's excerpt has no removeShareRecent code.
- `setting:toolbar_bar_toolbox_gone`: tryIt has the person turn the Toolbox button switch off and on and watch the button leave and come back, but an ordinary off writes this flag as false; the facts do not show that the screen ever uses the only-one form, so the step does not show this key's effect.
- `setting:toolbar_greedy`: tryIt says to 'pick the other choice', which implies exactly two choices. The source shows a ChoiceSetting over ToolbarFit.entries without listing them, so the number of choices is not given.
- `setting:toolbar_swipe_up_floats`: The summary says only tools that can float respond to the swipe up. The facts show the 'can float' filter only on the tap-to-float list (toolbar_float_on_tap), not on the swipe-up setting.
- `setting:toolbar_tools`: The summary says turning on Comma key opens emoji takes the emoji tool off the stored toolbar_tools list. The facts only say it removes the emoji tool from the toolbar, and the source does not show comma_as_emoji writing to toolbar_tools.
- `setting:toolbox_back_lowers_keys`: onOff.on says a second Back then leaves the tool; nothing in the facts says what a second Back does.
- `setting:toolbox_columns`: The summary says more per row makes each tool smaller and shows more at once; the facts give only the 3 to 6 per-row range, not these visible effects.
- `setting:toolbox_converter_tabs`: The summary says the tabs let you move between the converters without going back to the toolbox; the facts give only the title and that one setting is shown on both converters' pages.
- `setting:toolbox_order`: technical says the list is completed with unnamed tools when read; the read path shown only calls decodeToolOrder, and completedToolOrder appears only inside the edit functions that place or add a tool.
- `setting:translate_live_delay_ms`: The summary names the other switch "Translate only when asked", but that label is not in this item's facts. The excerpt shows only `visible = !manualTranslate`, so the row is hidden while manual translation is on, and the other switch's title is not given.
- `setting:translate_manual`: The onOff.on text names the "Wait before translating" slider, but that label is not in this item's facts. The excerpt shows only that the next slider (a delay in ms) has `visible = !manualTranslate`, and its title is not given.
- `setting:translate_small_panel`: The summary says the smaller panel leaves "more of the screen free". Nothing in the facts supports this; the facts give only the title "Small panel while typing", and nothing about the effect on the screen.
- `setting:voice_enabled`: onOff.off says the screen shows only this switch; the source only shows that the rows after this group are skipped while it is off, not that nothing else is on the screen.
- `setting:voice_engine`: tryIt tells the person to change Voice typing mode to see the effect, but the manual says Voice typing mode picks One block at a time or Type while you speak, not the engine, so the step does not exercise voice_engine.
- `setting:voice_engine_pills`: technical says engines in voice_hidden_engines are left out of the chip and the pills; nothing in this item's facts says what voice_hidden_engines does.
- `setting:voice_keep_screen_on`: summary claims a long dictation would otherwise be cut off by the screen timeout; nothing in the facts says the screen timeout stops dictation.
- `setting:voice_pause_media`: summary gives a reason (so the microphone doesn't pick it up) that is not in the facts; only the title and source are given.
- `setting:voice_resume_on_show`: summary says the keyboard otherwise starts from the keys; the facts only give the title and the stored field, not what happens when it is off.
- `setting:voice_server_path`: "Change it only if your server listens somewhere other than its usual path" assumes the built-in default matches a server's usual path; the facts give no default value or any usual path.
- `setting:voice_server_prompt`: The summary says the prompt steers how the server writes out what you say, and the tryIt says putting names in it changes their spelling. Neither behaviour is in the facts, which only show a text field saved as typed.
- `setting:voice_smart_turn`: "Uses a small model": the facts say nothing about the model's size.
- `setting:voice_spoken_punctuation`: The on state says punctuation words become marks attached to the word before with no space. The manual says that only for the sentence marks: in English an opening mark closes up to the word after it, and an operator keeps a space on each side.
- `setting:voice_strip_language_chip`: "so you can see or change the dictation language" is unsupported; the entry's own basis says what the button does when pressed is not in the facts.
- `setting:voice_ui_mode`: The option names Panel, Strip and Bar are made up from the constants MODE_PANEL, MODE_STRIP and MODE_BAR. The facts do not give the app's labels (the basis admits it), and the rules allow naming options only when the facts list them.
- `setting:clipboard_hold_actions`: The summary says to drag the buttons into order, but the facts only show a reorder row with a dialog and never say how the reordering is done.
- `setting:clipboard_key_row`: The summary says the enter key lets you type a new line, but the facts say the Enter key shows the field's own action, and nothing says this panel's enter types a new line.

End-to-end failures seen before shipping tools (not in the known list, pushed anyway as agreed with the interface session):
- e2e/helpwin.spec.ts:43:1 › Follow sends the next help to the panel, Back returns, Lock holds it, and Stay opens a popover
- e2e/reading.spec.ts:109:1 › a greyed control says why in the bar, and Escape closes only the open panel

## theme

143 entries: 123 checked, 20 flagged. Not confirmed by the writer: 143. Left unwritten: none.

Flagged (first reason):
- `theme:backgroundPhoto`: technical says the field is empty when the theme has no photo; the facts do not say what the record holds or when it is empty.
- `theme:backgroundPhotoLandscape`: technical says the field is empty when no landscape photo is set; the facts do not say what the record holds or when it is empty.
- `theme:oneHandedPanelBackground`: summary and tryIt describe a panel shown beside the keys in one-handed mode; the facts only say one-handed mode shrinks the keyboard toward the left or right edge and never mention such a panel.
- `theme:oneHandedPanelIcon`: summary and tryIt describe icons on a panel shown beside the keys in one-handed mode; no such panel or its icons appear in the facts.
- `theme:keyShape`: The Cut option is described as having cut corners; the facts name the Cut shape and say it follows the corner radius, but do not describe what it looks like.
- `theme:keyTexture`: technical says the field is 'read when the keys are drawn'; no fact states when or how keyTexture is read.
- `theme:keyTextureOpacity`: summary says the texture is blended 'with the key colour'; the glossary only says the image is worn instead of a flat colour and blended with Texture opacity, and names no key colour it blends with.
- `theme:keyGradient`: technical says the JSON field 'holds the gradient's kind and colour stops'; the facts give only the type json and do not describe what the stored value contains.
- `theme:keyBorderColor`: tryIt says to pick a colour and look at the key edges, but the facts say nothing shows until the border width is raised above 0, so this step alone may show no change.
- `theme:accent`: technical says Auto rows derived from the accent are worked out when the theme is drawn; the facts only say Auto rows are derived from other theme colours, not when.
- `theme:chipBackground`: tryIt says typing makes chips appear above the keys; nothing in the facts says which chips this field colours or that typing alone brings them up, so the step is invented and not concrete.
- `theme:secondarySuggestionText`: tryIt has you compare the words on either side of the strip, which assumes the main suggestion sits in the middle; the facts only show Best suggestion in the middle as a separate setting, so this layout is not supported.
- `theme:chipText`: tryIt says typing makes chips appear above the keys; nothing in the facts says which chips this field colours or that typing alone brings them up, so the step is invented and not concrete.
- `theme:chipActiveBackground`: tryIt says to select a chip above the keys, but the facts name no selectable chip in the suggestion area, so the step is invented and not concrete.
- `theme:chipActiveText`: tryIt says to select a chip above the keys, but the facts name no selectable chip in the suggestion area, so the step is invented and not concrete.
- `theme:chipBorderColor`: tryIt says typing makes chips appear; nothing in the facts says which chips this field outlines or that typing alone brings them up, so the step is invented and not concrete.
- `theme:popupFloatingHeightDp`: The summary says the value is a height for 'floating popups', but no fact names a kind of popup called floating. The field name could just as well mean how high a popup floats above its key, so this reading is unsupported.
- `theme:keyEffectSize`: The summary claims 'Larger values make each burst easier to see'. No range, direction or visual outcome was given, so this behaviour is invented beyond what the field name supports.
- `theme:keyIcons`: The technical field describes the JSON as 'a value that maps icon slots to the theme's glyphs'. No source or manual section gives this structure, so the storage format is invented; only 'a JSON value' is supported.
- `theme:familyName`: tryIt says to type a family name and look at the card's label, but the facts say the group name is typed once a theme has two looks and a family card with its label is drawn only when Theme gallery style is Grouped; on a single-look theme the step shows nothing, and the entry does not state these conditions.

End-to-end failures seen before shipping theme (not in the known list, pushed anyway as agreed with the interface session):
- e2e/helpwin.spec.ts:43:1 › Follow sends the next help to the panel, Back returns, Lock holds it, and Stay opens a popover

