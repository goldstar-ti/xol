# Help content run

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

