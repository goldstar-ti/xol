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

