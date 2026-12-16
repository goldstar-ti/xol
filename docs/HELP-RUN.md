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

