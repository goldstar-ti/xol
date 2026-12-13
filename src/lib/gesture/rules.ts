// The rule table. `test` names the Kotlin test a rule was ported from; null means it is not confirmed on the phone.
export type Rule = { id: string; text: string; test: string | null };

export const RULES: Rule[] = [
  { id: 'shift-on', text: 'Shift tapped with it off puts it on for one key.', test: 'ShiftPressTest.kt:57' },
  { id: 'shift-double', text: 'Shift tapped twice with nothing typed between locks it.', test: 'ShiftPressTest.kt:49' },
  { id: 'shift-lock-off', text: 'Shift tapped while locked turns it off.', test: null },
  { id: 'caps-lock-action', text: 'A caps lock key locks shift.', test: 'ShiftPressTest.kt:77' },
  { id: 'shift-off-action', text: 'A shift off key turns shift off.', test: null },
  { id: 'shift-capital', text: 'With shift on, a key with no shift text types its output or label in capitals.', test: 'ShiftStateFlowTest.kt:29' },
  { id: 'shift-fields', text: 'With shift on, a key types its shift text, or else its shift label, in place of its output.', test: null },
  { id: 'shift-ends', text: 'A one-shot shift ends after one key is typed.', test: 'ShiftStateFlowTest.kt:29' },
  { id: 'lock-stays', text: 'A locked shift stays on while you type.', test: 'ShiftStateFlowTest.kt:47' },
  { id: 'action-described', text: 'A key that is not a letter runs its action, which is described here and not performed.', test: null },
  { id: 'long-press-delay', text: 'The popup opens when a press lasts as long as the long press delay.', test: null },
  { id: 'plain-hold', text: 'A hold on a key with no popup types as a tap when you let go.', test: null },
  { id: 'popup-first', text: 'The popup opens with its first entry chosen.', test: 'AlternatesHoldTest.kt:40' },
  { id: 'popup-rest', text: 'Letting go without sliding types the first entry.', test: 'AlternatesHoldTest.kt:58' },
  { id: 'popup-pick', text: 'Sliding onto an entry and letting go types that entry.', test: 'AlternatesHoldTest.kt:47' },
  { id: 'popup-jitter', text: 'A small movement keeps the first entry chosen.', test: 'AlternatesHoldTest.kt:75' },
  { id: 'popup-step', text: 'A slide moves one entry at a time from the first, and one row at a time upward.', test: 'AlternatesHoldTest.kt:94' },
  { id: 'popup-away', text: 'Sliding well away from the popup and the key chooses nothing, so letting go types nothing.', test: 'AlternatesHoldTest.kt:170' },
  { id: 'popup-rows', text: 'Alternate columns sets how many entries fill each row.', test: 'AlternateRowsTest.kt:36' },
  { id: 'popup-auto', text: 'With alternate columns at 0, rows wrap to the popup width, which is a guess of six keys here.', test: null },
  { id: 'popup-order', text: 'Action alternates come after the characters, or before them, or at the set position.', test: null },
  { id: 'popup-values', text: 'The steering distance and the reach of the finger are the values the Kotlin tests use.', test: null },
];
