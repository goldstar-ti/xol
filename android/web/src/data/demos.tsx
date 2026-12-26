// Every action a key can have in WM Keyboard (its editor's list, its text-editing commands and its tools, at 8fec630), with a line on what it does and the frames that show it.
// Checked against the keyboard's own code, not against the names. See demo.tsx for what a frame holds.
import type { F, Pan } from '../demo';
import type { Obj } from '../core/types';

export type Act = { id: string; g: string; name: string; say: string; face: string; icon?: string; action: Obj; f: F[]; needs?: string; ask?: boolean };
// Each state follows one press of the key.
const T = (...xs: (string | F)[]): F[] => xs.flatMap((x, i) => { const f = typeof x === 'string' ? { x } : x; return i ? [{ press: true }, f] : [f]; });
const on = (id: string) => ({ type: id });
const send = (keyCode: number) => ({ type: 'send_key', keyCode, meta: 0 });
const out: Act[] = [];
let g = '';
const add = (id: string, name: string, say: string, face: string, action: Obj, f: F[], more: Partial<Act> = {}) => { out.push({ id, g, name, say, face, action, f, ...more }); };

/* ---- typing ---- */
g = 'Typing';
add('text', 'Types text', 'Types what the key shows, or something else you set.', 'é', on('text'), T('Caf|', 'Café|'));
add('shift', 'Shift', 'One press for one capital. Two quick presses lock capitals on.', '⇧', on('shift'), [{ x: '|' }, { press: true, kb: 'ABC', on: true }, { k: 'S', x: 'S|', kb: 'abc', on: false }, { k: 'u', x: 'Su|', ms: 420 }, { k: 'r', x: 'Sur|', ms: 420 }, { k: 'e', x: 'Sure|' },
  { x: '|', note: 'Now press twice' }, { press: true, kb: 'ABC', on: true, ms: 260 }, { ms: 200 }, { press: true, note: 'Locked on' }, { k: 'Y', x: 'Y|', ms: 420 }, { k: 'E', x: 'YE|', ms: 420 }, { k: 'S', x: 'YES|' }], { icon: 'shift' });
add('caps_lock', 'Caps lock', 'One press turns capitals on until you press it again.', '⇪', on('caps_lock'), [{ x: '|' }, { press: true, kb: 'ABC', on: true, note: 'Capitals on' }, { k: 'Y', x: 'Y|', ms: 450 }, { k: 'E', x: 'YE|', ms: 450 }, { k: 'S', x: 'YES|' }, { press: true, kb: 'abc', on: false, note: 'Capitals off' }, {}]);
add('shift_off', 'Shift off', 'Turns Shift or caps lock off. It never turns them on.', '⇩', on('shift_off'), [{ x: 'YES |', kb: 'ABC', note: 'Capitals are on' }, { press: true }, { kb: 'abc', note: 'Capitals off' }, { k: 'w', x: 'YES w|', ms: 500 }, { k: 'e', x: 'YES we|' }]);
add('delete', 'Delete', 'Deletes the character before the cursor. Hold to keep deleting.', '⌫', on('delete'), [{ x: 'Hello{oo}|' }, { press: true }, { x: 'Hello{o}|' }, { press: true }, { x: 'Hello|' }, { hold: true, x: 'Hel|' }, { hold: true, x: 'H|', ms: 700 }, { x: '|' }], { icon: 'delete' });
add('forward_delete', 'Forward delete', 'Deletes the character after the cursor. Hold to keep deleting.', '⌦', on('forward_delete'), T('Good |{x}{y}morning', 'Good |{y}morning', 'Good |morning'));
add('space', 'Space', 'Types a space. Swiping along it can move the cursor.', ' ', on('space'), [{ x: 'See|' }, { press: true, x: 'See |' }, { k: 'y', x: 'See y|', ms: 450 }, { x: 'See you|' }, { note: 'Swipe left', at: [140, 298] }, { at: [70, 298], x: 'Se|e you' }, { at: [20, 298], x: '|See you' }], { icon: 'space' });
add('enter', 'Enter', 'Does what the app asks for: send, search, done or a new line.', '⏎', on('enter'), [{ x: 'On my way|', btn: 'Send' }, { press: true }, { x: '', bub: 'On my way' }, {}], { icon: 'enter' });
add('newline', 'New line', 'Always starts a new line, even where Enter would send.', '⏎', on('newline'), [{ x: 'Milk|', btn: 'Send' }, { press: true }, { x: 'Milk\n|' }, { x: 'Milk\nEggs|', note: 'Nothing was sent' }], { icon: 'enter' });
add('editor_action', 'Send', 'Always sends or searches, even with Shift on.', '➤', on('editor_action'), [{ x: 'Beach photos|', btn: 'Search', kb: 'ABC', note: 'Shift is on' }, { press: true }, { over: { t: 'Beach photos', g: ['🏖️', '🌊', '🐚', '🌅'] }, note: 'Searched' }]);
add('kana_variant', 'Kana marks', 'Changes the last Japanese kana to its marked or small form.', '小゛゜', on('kana_variant'), T('は|', 'ば|', 'ぱ|', 'は|'));
add('add_stroke', 'Add a stroke', 'Adds a stroke to the last Korean letter, then goes back round.', '획추가', on('add_stroke'), T('ㄴ|', 'ㄷ|', 'ㅌ|', 'ㄴ|'));
add('double_consonant', 'Double consonant', 'Doubles the last Korean consonant, or undoes it.', '쌍자음', on('double_consonant'), T('ㄱ|', 'ㄲ|', 'ㄱ|'));
add('reading_column', 'Scrolling list', 'Turns the key into a list you scroll. Tap a character to type it.', '≡', on('reading_column'), [{ x: '24|', col: 0, kb: 'sym1' }, { at: [60, 280] }, { at: [60, 190], col: 2 }, { at: [60, 190], ms: 300 }, { x: '24×|', at: [60, 190] }, { k: '7', x: '24×7|' }]);
add('han_script', 'Simplified or Traditional', 'Switches Chinese suggestions between the two scripts.', '简/繁', on('han_script'), [{ x: 'hanyu|', strip: ['汉语', '韩语', '寒雨'] }, { press: true }, { strip: ['漢語', '韓語', '寒雨'], note: null }, { chip: 0, x: '漢語|' }]);

/* ---- pages ---- */
g = 'Pages and keyboards';
add('symbols', 'Symbols', 'Opens the symbols, then swaps between their two pages.', '?123', on('symbols'), [{ x: '|' }, { press: true }, { kb: 'sym1', face: '=\\<' }, { press: true }, { kb: 'sym2', face: '?123' }, { press: true }, { kb: 'sym1', face: '=\\<' }]);
add('symbols_1', 'Symbols page 1', 'Goes straight to the first symbols page.', '?123', { type: 'layer', layer: 'symbols' }, [{ x: 'me|' }, { press: true }, { kb: 'sym1' }, { k: '@', x: 'me@|' }]);
add('symbols_2', 'Symbols page 2', 'Goes straight to the second symbols page.', '=\\<', { type: 'layer', layer: 'symbols2' }, [{ x: '|' }, { press: true }, { kb: 'sym2' }, { k: '€', x: '€|' }]);
add('letters', 'Letters', 'Goes back to the letters.', 'ABC', on('letters'), [{ x: '42 |', kb: 'sym1' }, { press: true }, { kb: 'abc' }, { k: 'd', x: '42 d|' }]);
add('emoji', 'Emoji', 'Opens the emoji.', '😀', on('emoji'), [{ x: 'Well done |' }, { press: true }, { pan: { t: 'Emoji', g: ['😀', '😂', '🥰', '👍', '🎉', '🌻', '🍕', '🚚', '🏖️', '❤️'] } }, { pick: 4 }, { pick: 4, x: 'Well done 🎉|' }], { icon: 'emoji' });
add('toolbox', 'Toolbox', 'Opens the grid of every tool.', '▦', on('toolbox'), [{ x: '|' }, { press: true }, { pan: { t: 'Every tool', cols: 6, s: 32, g: ['📋', '🎤', '🌐', '🧮', '📷', '🔦', '📝', '📅', '🎵', '⏰', '📍', '🔒'] } }, { at: [240, 300] }, { at: [240, 190] }], { icon: 'grid' });
add('language_switch', 'Next layout', 'Changes to the next layout you turned on.', '🌐', on('language_switch'), [{ x: '|', note: 'English' }, { press: true }, { kb: 'fr', note: 'Français' }, { press: true }, { kb: 'abc', note: 'English' }], { icon: 'language_switch' });
add('input_method_picker', 'Choose a keyboard', "Opens the phone's list of keyboards, to change to another one.", '⌨', on('input_method_picker'), [{ x: '|' }, { press: true }, { over: { full: true, from: 'bottom', t: 'Choose a keyboard', l: ['◉  WM Keyboard', '○  Another keyboard', '○  Voice typing'] } }, { at: [300, 240] }]);
add('switch_input_method', 'Go to one keyboard', 'Goes straight to one other keyboard, with no list.', '⌨→', { type: 'switch_input_method', id: '' }, [{ x: '|' }, { press: true }, { kb: 'other', note: 'Your other keyboard' }, {}], { ask: true });
add('fn', 'Fn', 'Shows F1 to F12, Esc and the like for one key, then goes back.', 'Fn', on('fn'), [{ x: '|' }, { press: true }, { kb: 'fn', on: true }, { k: 'F5', note: 'F5 pressed' }, { kb: 'abc', on: false }]);
add('layout', 'Open one of your layouts', 'Shows a second layout of yours. Press again to go back.', '★', { type: 'layout', id: '' }, [{ x: 'Done |' }, { press: true }, { kb: 'mine', on: true }, { k: '✓', x: 'Done ✓|' }, { press: true }, { kb: 'abc', on: false }], { ask: true });
add('mode', 'Keyboard mode', 'Turns one of your modes on. Press again to go back to automatic.', 'Mode', { type: 'mode', id: '' }, [{ x: '|', strip: ['the', 'and', 'you'] }, { press: true }, { on: true, strip: ['📎', '📅', '✅'], note: null }, {}, { press: true }, { on: false, strip: ['the', 'and', 'you'] }], { ask: true });
add('plugin', 'Open a plugin', 'Opens one of the plugins you installed.', '🧩', { type: 'plugin', id: '' }, [{ x: '|' }, { press: true }, { pan: { t: 'Your plugin', b: '🧩', cap: 'Opens in place of the keys' } }, {}], { ask: true });

/* ---- keys from a computer ---- */
g = 'Computer keys';
add('ctrl', 'Ctrl', 'Works with the next key. Two quick presses lock it.', 'Ctrl', { type: 'mod', key: 'CTRL' }, [{ x: 'Good morning|' }, { press: true, on: true }, { k: 'a', note: 'Ctrl + A' }, { x: '[Good morning|]', on: false }]);
add('alt', 'Alt', 'Works with the next key. Two quick presses lock it.', 'Alt', { type: 'mod', key: 'ALT' }, [{ x: '|' }, { press: true, on: true }, { k: 'f', note: 'Alt + F' }, { on: false, over: { t: 'File', g: ['New', 'Open', 'Save'] } }]);
add('meta', 'Meta', 'The Windows key. It works with the next key.', '⊞', { type: 'mod', key: 'META' }, [{ x: '|' }, { press: true, on: true }, { k: 'd', note: 'Meta + D' }, { on: false, note: 'The app gets both keys' }]);
add('tab', 'Tab', 'Sends a real Tab. Many forms jump to the next box.', 'Tab', send(61), T('Name  Sam|\nCity  ', 'Name  Sam\nCity  |', { x: 'Name  Sam\nCity  Perth|' }).filter((_, i) => i !== 3), { icon: 'tab' });
add('escape', 'Escape', 'Sends a real Esc. Many apps close a menu with it.', 'Esc', send(111), [{ x: '|', over: { t: 'Menu', g: ['New', 'Open', 'Save'] } }, { press: true }, { over: null, x: 'Closed|' }]);
add('up', 'Arrow up', 'Moves the cursor up a line.', '↑', send(19), T('Milk\nBrea|d', 'Milk|\nBread'), { icon: 'up' });
add('down', 'Arrow down', 'Moves the cursor down a line.', '↓', send(20), T('Mi|lk\nBread', 'Milk\nBr|ead'), { icon: 'dn' });
add('left', 'Arrow left', 'Moves the cursor left.', '←', send(21), T('Good day|', 'Good da|y', 'Good d|ay', 'Good |day'), { icon: 'left' });
add('right', 'Arrow right', 'Moves the cursor right.', '→', send(22), T('|Good day', 'G|ood day', 'Go|od day', 'Goo|d day'), { icon: 'right' });

/* ---- text editing ---- */
const E: Record<string, F[]> = {
  UP: T('Milk\nBrea|d', 'Milk|\nBread'), DOWN: T('Mi|lk\nBread', 'Milk\nBr|ead'), LEFT: T('Good day|', 'Good da|y', 'Good d|ay', 'Good |day'), RIGHT: T('|Good day', 'G|ood day', 'Go|od day', 'Goo|d day'),
  HOME: T('See you at five|', '|See you at five'), END: T('|See you at five', 'See you at five|'),
  PAGE_UP: T('Page 3, first line\nPage 3, next line|', 'Page 2, first line\nPage 2, next line|', 'Page 1, first line\nPage 1, next line|'), PAGE_DOWN: T('Page 1, first line\nPage 1, next line|', 'Page 2, first line\nPage 2, next line|', 'Page 3, first line\nPage 3, next line|'),
  WORD_LEFT: T('Fresh bread today|', 'Fresh bread |today', 'Fresh |bread today', '|Fresh bread today'), WORD_RIGHT: T('|Fresh bread today', 'Fresh| bread today', 'Fresh bread| today', 'Fresh bread today|'),
  SELECT_WORD: T('Fresh bre|ad today', 'Fresh [bread|] today'), SELECT_LINE: T('Fresh bre|ad\nand some milk', '[Fresh bread|]\nand some milk'), SELECT_ALL: T('Fresh bread\nand some mi|lk', '[Fresh bread\nand some milk|]'),
  SELECT: [{ x: '|Fresh bread', kb: 'nav' }, { press: true, on: true, note: 'Selecting is on' }, { k: '→', x: '[F|]resh bread', ms: 600 }, { k: '→', x: '[Fr|]esh bread', ms: 600 }, { k: '→', x: '[Fre|]sh bread' }, { press: true, on: false, note: 'Selecting is off' }],
  COPY: [{ x: 'Fresh [bread|] today' }, { press: true }, { strip: ['📋 bread'], note: null, chip: 0 }, { x: 'Fresh bread| today' }], CUT: [{ x: 'Fresh [bread|] today' }, { press: true }, { x: 'Fresh | today', strip: ['📋 bread'] }, {}],
  PASTE: [{ x: 'Fresh |', strip: ['📋 bread'] }, { press: true }, { x: 'Fresh bread|' }],
  BACKSPACE: [{ x: 'Hello{oo}|' }, { press: true }, { x: 'Hello{o}|' }, { press: true }, { x: 'Hello|' }, { hold: true, x: 'Hel|' }, { hold: true, x: 'H|', ms: 700 }, { x: '|' }], FORWARD_DELETE: T('Good |{x}{y}morning', 'Good |{y}morning', 'Good |morning'),
  DOC_START: T('Milk\nBread\nEggs|', '|Milk\nBread\nEggs'), DOC_END: T('|Milk\nBread\nEggs', 'Milk\nBread\nEggs|'),
  SWAP_SELECTION_END: [{ x: 'One two [three|]', kb: 'nav' }, { press: true, note: 'Now the left end moves' }, { x: 'One two [|three]' }, { k: '←', x: 'One two[| three]', ms: 700 }, { k: '←', x: 'One tw[|o three]', ms: 700 }, { k: '←', x: 'One t[|wo three]' }],
  RETYPE_WORD: [{ x: 'I like {tacks}|' }, { press: true }, { x: 'I like |', strip: ['tacks', 'tacos', 'takes'] }, { chip: 1, x: 'I like tacos|' }],
  NO_SPACE: [{ x: 'sun{ }|' }, { press: true }, { x: 'sun|', note: 'The space is gone' }, { x: 'sunflower|', note: 'The next word joins on' }], NO_SPACE_NEXT: [{ x: 'github|' }, { press: true, on: true, note: 'For the next key' }, { k: '.', x: 'github.|', on: false }, { x: 'github.com|', note: 'No space after the dot' }],
  DELETE_WORD: T('Fresh bread {today}|', 'Fresh {bread }|', '{Fresh }|', '|'), DELETE_WORD_FORWARD: T('Fresh|{ bread} today', 'Fresh|{ today}', 'Fresh|'),
  DELETE_LINE: T('Milk\n{Fresh bread}|', '{Milk\n}|', '|'), DELETE_LINE_FORWARD: T('Milk |{and honey}\nBread', 'Milk |\n{Bread}', 'Milk |'),
  CLEAR_FIELD: T('{Milk\nBread\nEggs}|', '|'), DELETE_TO_START: T('{Milk\nFresh }|bread', '|bread'), DELETE_TO_END: T('Milk\nFresh|{ bread\nEggs}', 'Milk\nFresh|'),
  TYPE_CLIPBOARD: [{ x: '|', strip: ['📋 hello'], note: null }, { press: true }, ...['h', 'he', 'hel', 'hell'].map(x => ({ x: x + '|', ms: 260 })), { x: 'hello|', note: 'Typed, not pasted' }],
  CASE_UP: T('perth|', 'Perth|', 'PERTH|'), CASE_DOWN: T('PERTH|', 'Perth|', 'perth|'),
};
g = 'Text editing';
const ops: [string, string, string, string][] = [
  ['LEFT', 'Left', 'Moves the cursor left one character.', '←'], ['RIGHT', 'Right', 'Moves the cursor right one character.', '→'], ['UP', 'Up', 'Moves the cursor up a line.', '↑'], ['DOWN', 'Down', 'Moves the cursor down a line.', '↓'],
  ['WORD_LEFT', 'Word left', 'Jumps left a whole word.', '⇠'], ['WORD_RIGHT', 'Word right', 'Jumps right a whole word.', '⇢'], ['HOME', 'Start of the line', 'Jumps to the start of the line.', '⇤'], ['END', 'End of the line', 'Jumps to the end of the line.', '⇥'],
  ['PAGE_UP', 'Page up', 'Jumps up a screenful of text.', '⇞'], ['PAGE_DOWN', 'Page down', 'Jumps down a screenful of text.', '⇟'], ['DOC_START', 'Start of the text', 'Jumps to the very start.', '⇱'], ['DOC_END', 'End of the text', 'Jumps to the very end.', '⇲'],
  ['SELECT', 'Select', 'While it is on, moving the cursor selects.', 'Sel'], ['SELECT_WORD', 'Select the word', 'Selects the word the cursor is in.', 'Word'], ['SELECT_LINE', 'Select the line', 'Selects the line the cursor is in.', 'Line'], ['SELECT_ALL', 'Select all', 'Selects everything.', 'All'],
  ['SWAP_SELECTION_END', 'Swap the selection end', 'Lets you move the other end of what is selected.', '⇄'], ['COPY', 'Copy', 'Copies what is selected.', '⎘'], ['CUT', 'Cut', 'Copies what is selected and takes it out.', '✂'], ['PASTE', 'Paste', 'Puts in what you copied.', '⎗'],
  ['TYPE_CLIPBOARD', 'Type the clipboard', 'Types what you copied, for boxes that refuse a paste.', '⌨📋'], ['BACKSPACE', 'Delete', 'Deletes the character before the cursor. Hold to keep deleting.', '⌫'], ['FORWARD_DELETE', 'Forward delete', 'Deletes the character after the cursor. Hold to keep deleting.', '⌦'],
  ['DELETE_WORD', 'Delete word', 'Deletes the word before the cursor.', '^⌫'], ['DELETE_WORD_FORWARD', 'Delete word forward', 'Deletes the word after the cursor.', '^⌦'], ['DELETE_LINE', 'Delete line before', 'Deletes back to the start of the line, then the line above.', '↑⌫'], ['DELETE_LINE_FORWARD', 'Delete line after', 'Deletes to the end of the line, then the line below.', '↓⌦'],
  ['DELETE_TO_START', 'Delete everything before', 'Deletes everything before the cursor.', '⇱⌫'], ['DELETE_TO_END', 'Delete everything after', 'Deletes everything after the cursor.', '⇲⌦'], ['CLEAR_FIELD', 'Delete everything', 'Empties the whole box.', '⌫⌫'],
  ['CASE_UP', 'Bigger case', 'Steps the word up: lower, Title, UPPER.', 'Aa↑'], ['CASE_DOWN', 'Smaller case', 'Steps the word down: UPPER, Title, lower.', 'Aa↓'], ['RETYPE_WORD', 'Retype word', 'Takes the last word out and suggests others.', '↺'],
  ['NO_SPACE', 'No space', 'Takes back the last space, so the next swiped word joins on.', '⁀'], ['NO_SPACE_NEXT', 'No space next', 'The next key gets no automatic space after it.', '⁀›'],
];
for (const [op, name, say, face] of ops) add(`edit:${op}`, name, say, face, { type: 'edit', op }, E[op]);
add('edit_sequence', 'Several in a row', 'One press runs a list of these, in order.', '1·2·3', { type: 'edit_sequence', ops: [] }, [{ x: 'Fresh bread today|' }, { press: true }, { x: '|Fresh bread today', note: '1. Start of the line' }, { x: '[Fresh|] bread today', note: '2. Select the word' }, { note: '3. Copy' }], { ask: true });

/* ---- braille, morse, rest ---- */
g = 'Braille and Morse';
add('braille_dot', 'Braille dot', 'One dot of six. Press dots together, then lift to type.', '⠁ 1', { type: 'braille_dot', dot: 1 }, [{ x: '|', kb: 'dots' }, { press: true, k: '4', note: 'Dots 1 and 4', ms: 1200 }, { x: 'c|' }], { ask: true });
add('morse_dot', 'Morse dot', 'A short signal. The letter types after a pause.', '·', on('morse_dot'), [{ x: '|', kb: 'morse' }, { press: true, note: '·' }, { k: '–', note: '·  –' }, { ms: 800 }, { x: 'a|', note: null }]);
add('morse_dash', 'Morse dash', 'A long signal. The letter types after a pause.', '–', on('morse_dash'), [{ x: '|', kb: 'morse2' }, { press: true, note: '–' }, { k: '·', note: '–  ·' }, { ms: 800 }, { x: 'n|', note: null }]);
g = 'Other';
add('broadcast', 'Signal an app', 'Tells an automation app, such as Tasker, to do its job.', '📡', { type: 'broadcast', action: '' }, [{ x: '|' }, { press: true, note: 'Signal sent' }, { over: { t: 'Your automation app', b: '💡', cap: 'Runs what you set up' } }], { ask: true });
add('none', 'Nothing', 'An empty gap. Pressing it does nothing.', '', on('none'), [{ x: 'Hello|' }, { press: true }, { note: 'Nothing happens' }]);

/* ---- tools ---- */
const tool = (id: string, name: string, say: string, face: string, f: F[], needs?: string) => add(`tool:${id}`, name, say, face, { type: 'tool', tool: id }, f, needs ? { needs } : {});
type Opt = { x?: string; pick?: number; out?: string; pic?: string; p2?: Partial<Pan>; after?: F[] };
// A tool that opens a panel over the keys: the press, the panel, a tap in it, and what that does.
const P = (p: Pan, o: Opt = {}): F[] => [{ x: o.x ?? '|' }, { press: true }, { pan: p }, ...(o.pick !== undefined ? [{ pick: o.pick }] : []), ...(o.p2 ? [{ pan: { ...p, ...o.p2 }, pick: o.pick }] : []), ...(o.out !== undefined || o.pic ? [{ ...(o.out !== undefined ? { x: o.out } : {}), ...(o.pic ? { pic: o.pic } : {}), pick: o.pick }] : []), ...(o.after ?? [])];
// A tool that is only ever on or off.
const S = (name: string, a: F, b: F, back = true): F[] => [a, { press: true, on: true }, { note: `${name} on`, ...b }, {}, ...(back ? [{ press: true, on: false }, { note: `${name} off`, ...a }] : [])];

g = 'Tools: words and typing';
tool('CLIPBOARD', 'Clipboard', 'Shows what you copied lately. Tap one to put it in.', '📋', P({ t: 'Clipboard', l: ['See you at 5', '12 King Street', 'Milk, eggs, bread'] }, { x: 'Meet at |', pick: 1, out: 'Meet at 12 King Street|' }));
tool('CLIPBOARD_SEARCH', 'Clipboard search', 'Opens the clipboard ready for you to search it.', '🔎', [{ x: '|' }, { press: true }, { pan: { t: 'Search: |', l: ['See you at 5', '12 King Street', 'Milk, eggs, bread'] } }, { pan: { t: 'Search: king|', l: ['12 King Street'] } }, { pick: 0, x: '12 King Street|' }]);
tool('RECENT_COPIES', 'Recent copies', 'Puts your last few copies in a row above the keys.', '🗂️', [{ x: '|', strip: ['the', 'and', 'you'] }, { press: true }, { strip: ['📋 bread', '📋 12 King', '📋 5 pm'] }, { chip: 1, x: '12 King|' }]);
tool('TYPE_CLIPBOARD', 'Type the clipboard', 'Types what you copied, for boxes that refuse a paste.', '⌨📋', E.TYPE_CLIPBOARD);
tool('SNIPPETS', 'Snippets', 'Shows text you saved. Tap one to put it in.', '✂️', P({ t: 'Snippets', l: ['Address', 'Thanks for your email', 'Running late, sorry'] }, { pick: 2, out: 'Running late, sorry|' }));
tool('TEXT_EDIT', 'Editing pad', 'Swaps the keys for big arrows, Select, Copy and Paste.', '✥', P({ t: 'Text editing', cols: 4, s: 24, g: ['←', '↑', '↓', '→', 'Select', 'Copy', 'Cut', 'Paste'] }, { x: 'Good day|', pick: 0, out: 'Good da|y' }));
tool('TRACKPAD', 'Trackpad', 'Drag on the keys to move the cursor.', '🖐️', [{ x: 'Good day|' }, { press: true }, { pan: { t: 'Trackpad', cap: 'Drag here' } }, { at: [360, 260] }, { at: [230, 260], x: 'Good| day' }, { at: [90, 260], x: '|Good day' }]);
tool('VOICE', 'Voice typing', 'Types what you say.', '🎤', [{ x: '|' }, { press: true }, { pan: { t: 'Listening', b: '🎤', cap: '“See you at five”' } }, { x: 'See you|', ms: 700 }, { x: 'See you at five|' }]);
tool('HANDWRITING', 'Handwriting', 'Write with a finger or S Pen and it types the word.', '✍️', [{ x: '|' }, { press: true }, { pan: { t: 'Handwriting' } }, { at: [90, 270] }, { at: [360, 220], pan: { t: 'Handwriting', n: <em className="d-ink">hello</em> } }, { x: 'hello|' }]);
tool('TRANSLATE', 'Translate', 'Translates what you type as you write.', '🌏', P({ t: 'Translate to French', l: ['Good morning'] }, { p2: { l: ['Good morning', '→  Bonjour'] }, out: 'Bonjour|' }));
tool('GRAMMAR', 'Grammar check', 'Finds grammar slips and offers a fix. Works offline.', '✅', P({ t: '1 thing to fix', l: ['me and him  →  he and I'] }, { x: '{Me and him} went|', pick: 0, out: 'He and I went|' }));
tool('AI', 'AI writing tools', 'Rewrites, shortens or fixes your text.', '✨', P({ t: 'What should it do?', cols: 3, s: 22, g: ['Rewrite', 'Shorten', 'Fix'] }, { x: 'hey can u come over at like 5|', pick: 0, out: 'Could you come over at five?|' }), 'Your own AI key or a local AI server.');
tool('AI_REPLY', 'AI reply', 'Drafts answers to a message someone sent you.', '💬', P({ t: '“Free for lunch?”', l: ['Yes, what time?', 'Sorry, not today', 'How about Friday?'] }, { pick: 2, out: 'How about Friday?|' }), 'Your own AI key or a local AI server.');
tool('DICTIONARY', 'Dictionary', 'Gives the meaning, sound and other words for a word.', '📖', P({ t: 'gentle', l: ['Kind, mild or soft', 'Also: tender, calm'] }, { x: 'gentle|' }));
tool('VOCABULARY', 'Vocabulary', 'Teaches you words with cards.', '🎓', P({ t: 'Word card', b: '🃏', cap: 'serene' }, { p2: { rot: 360, cap: 'calm and peaceful' }, after: [{}] }), 'A word pack you download.');
tool('LEARN_FROM_TEXT', 'Learn from text', 'Lists words it does not know, so you can add them.', '➕', P({ t: 'New words', l: ['☐  Kewdale', '☐  Joondalup'] }, { x: 'Kewdale to Joondalup|', pick: 0, p2: { l: ['☑  Kewdale', '☐  Joondalup'] } }));
tool('FIND_REPLACE', 'Find and replace', 'Finds words in your text and swaps them.', '🔁', P({ t: 'Find and replace', l: ['Find: Monday', 'Replace with: Friday'] }, { x: '{Monday} at 3, not {Monday} at 4|', pick: 1, out: 'Friday at 3, not Friday at 4|' }));
tool('TEXT_REPEAT', 'Text repeat', 'Writes the same thing many times.', '♾️', P({ t: 'Repeat', l: ['Text: ha', 'Times: 8'] }, { pick: 1, out: 'hahahahahahahaha|' }));
tool('READ_BACK', 'Read back', 'Reads your text aloud. Press again to stop.', '🔊', [{ x: 'See you at five|' }, { press: true, on: true }, { x: '[See] you at five|', note: '🔊 See' }, { x: 'See [you] at five|', note: '🔊 you' }, { x: 'See you [at] five|', note: '🔊 at' }, { x: 'See you at [five]|', note: '🔊 five', on: false }]);
tool('FANCY', 'Fancy text', 'Swaps in a keyboard of fancy letters. Press again to go back.', '𝓐', [{ x: '|' }, { press: true, on: true }, { kb: 'fancy' }, { k: '𝔂', x: '𝔂|', ms: 450 }, { k: '𝓮', x: '𝔂𝓮|', ms: 450 }, { k: '𝓼', x: '𝔂𝓮𝓼|' }, { press: true, on: false }, { kb: 'abc' }]);
tool('SYMBOLS', 'Special symbols', 'Fractions, maths signs, Greek letters and arrows.', 'Ω', P({ t: 'Special symbols', cols: 6, s: 30, g: ['½', '¾', '±', '≈', '°', 'π', 'Ω', 'α', 'β', '→', '★', '✓'] }, { x: '1|', pick: 0, out: '1½|' }));
tool('HOMOPHONES', 'Same sound', 'Lists Chinese or Japanese characters that sound alike.', '同音', [{ x: '他|' }, { press: true }, { strip: ['她', '它', '塔'] }, { chip: 0, x: '她|' }]);
tool('PASSWORD_GEN', 'Password maker', 'Makes a strong password on your phone.', '🔑', P({ t: 'New password', b: '🎲', cap: 'Kite7-Plum-Rx92' }, { p2: { rot: 360, cap: 'Moss4-Lamp-Tq61' }, out: 'Moss4-Lamp-Tq61|' }));
tool('TIMESTAMP', 'Date and time', 'Types the date and time now.', '🕒', T('Started |', 'Started 24 Dec 2026, 2:15 pm|'));
tool('QUICK_NOTE', 'Quick note', 'Starts a new note. The keys type straight into it.', '🗒️', [{ x: '|' }, { press: true }, { over: { t: 'New note', cap: ' ' } }, { k: 'r', over: { t: 'New note', cap: 'r' }, ms: 420 }, { k: 'e', over: { t: 'New note', cap: 're' }, ms: 420 }, { over: { t: 'New note', cap: 'return library book' } }]);
tool('NOTES', 'Notes', 'Keeps notes inside the keyboard.', '📝', P({ t: 'Notes', l: ['📌  Shopping', 'Gift ideas', 'Book list'] }, { pick: 0, p2: { t: 'Shopping', l: ['☑  Milk', '☐  Bread', '☐  Eggs'] } }));
tool('TODO', 'To-do list', 'Keeps a to-do list inside the keyboard.', '☑️', P({ t: 'To do', l: ['☐  Water plants', '☐  Call the bank', '☐  Pay the bill'] }, { pick: 0, p2: { l: ['☑  Water plants', '☐  Call the bank', '☐  Pay the bill'] } }));

g = 'Tools: pictures and looking things up';
tool('EMOJI', 'Emoji', 'Opens the emoji, with a search.', '😀', P({ t: 'Emoji', g: ['😀', '😂', '🥰', '👍', '🎉', '🌻', '🍕', '🚚', '🏖️', '❤️'] }, { x: 'Lunch? |', pick: 6, out: 'Lunch? 🍕|' }));
tool('GIF', 'GIFs', 'Finds a moving picture to send.', '🎞️', P({ t: 'GIFs: happy', cols: 3, s: 58, g: ['🕺', '🐶', '🎈'] }, { pick: 1, pic: '🐶' }));
tool('STICKER', 'Stickers', 'Finds a sticker to send.', '🌟', P({ t: 'Stickers', cols: 4, s: 50, g: ['🐨', '🦘', '🐧', '🦜'] }, { pick: 0, pic: '🐨' }));
tool('EMOJI_MIX', 'Emoji mixes', 'Blends two emoji into one sticker.', '🧪', P({ t: 'Mix two', cols: 3, s: 50, g: ['🐱', '＋', '🍩'] }, { pick: 2, pic: '🐱🍩' }), 'A mix source you add.');
tool('GALLERY', 'Gallery', 'Shows your photos, to pick and send.', '🖼️', P({ t: 'Your photos', cols: 4, s: 48, g: ['🏖️', '🌅', '🐕', '🎂'] }, { pick: 1, pic: '🌅' }));
tool('CAMERA', 'Camera', 'Takes a photo and sends it.', '📷', [{ x: '|' }, { press: true }, { pan: { t: 'Camera', cam: <span style={{ fontSize: 84 }}>🌻</span> } }, { at: [240, 300] }, { pic: '🌻', at: [240, 300] }]);
tool('OCR', 'Scan text', 'Point the camera at print, pick the words and it types them.', '🔤', [{ x: '|' }, { press: true }, { pan: { t: 'Scan text', cam: 'OPEN 9 TO 5', scan: true } }, { ms: 1500 }, { x: 'OPEN 9 TO 5|', at: [240, 240] }]);
tool('QR_SCAN', 'Scan a code', 'Reads a QR code or barcode and types what it says.', '🔳', [{ x: '|' }, { press: true }, { pan: { t: 'Scan a code', cam: <QR />, scan: true } }, { ms: 1500 }, { x: 'www.example.com|' }]);
tool('DOC_SCAN', 'Scan a document', 'Scans a page and sends it as a picture.', '📄', [{ x: '|' }, { press: true }, { over: { full: true, dark: true, t: 'Scan a document', b: '📄', cap: 'Hold over the page' } }, {}, { over: null, pic: '📄' }]);
tool('QR_GEN', 'Make a QR code', 'Turns your text into a QR code to send.', '🔲', [{ x: 'www.example.com|' }, { press: true }, { pan: { t: 'QR code', cam: <QR /> } }, { x: '|', pic: <QR s={76} />, note: null }]);
tool('WEB_SEARCH', 'Web search', 'Searches the web and puts in a link.', '🌐', P({ t: 'Search: beach walks', l: ['Ten easy beach walks', 'Best walks near Perth'] }, { pick: 1, out: 'Best walks near Perth: example.com|' }));
tool('IMAGE_SEARCH', 'Image search', 'Searches the web for a picture to send.', '🏞️', P({ t: 'Pictures: beach', cols: 4, s: 48, g: ['🏖️', '🌊', '🐚', '⛱️'] }, { pick: 1, pic: '🌊' }));
tool('WIKIPEDIA', 'Wikipedia', 'Looks something up and puts in a summary or link.', '𝐖', P({ t: 'Quokka', l: ['A small wallaby from', 'Western Australia', '⤵  Insert summary'] }, { pick: 2, out: 'A small wallaby from Western Australia|' }));

g = 'Tools: everyday';
tool('CALCULATOR', 'Calculator', 'Works out a sum and types the answer.', '🧮', P({ t: '48 × 12', cols: 5, s: 28, g: ['7', '8', '9', '÷', 'C', '4', '5', '6', '×', '='] }, { x: 'Total $|', pick: 9, p2: { t: '48 × 12 = 576' }, out: 'Total $576|' }));
tool('NUMPAD', 'Number pad', 'Opens a big number pad.', '123', P({ t: 'Number pad', cols: 4, s: 27, g: ['1', '2', '3', '−', '4', '5', '6', '.', '7', '8', '9', '0'] }, { pick: 5, out: '5|' }));
tool('UNIT_CONVERT', 'Unit converter', 'Changes miles to kilometres, and much more.', '📏', P({ t: 'Length', l: ['5 miles', '=  8.05 kilometres'] }, { pick: 1, out: '8.05 km|' }));
tool('CURRENCY', 'Currency converter', 'Changes one money to another at today’s rate.', '💱', P({ t: 'Currency', l: ['100 Australian dollars', '=  ? euros'] }, { p2: { l: ['100 Australian dollars', '=  the amount in euros'] }, pick: 1 }));
tool('CALENDAR', 'Calendar', 'Shows the month and your events.', '📅', P({ t: 'December', cols: 7, s: 24, g: ['21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '1', '2', '3'] }, { pick: 4, p2: { t: '25 December: Christmas lunch' } }));
tool('CLOCK', 'Clock', 'World clocks, alarms, timers and a stopwatch.', '⏰', P({ t: 'Timer', b: '⏳', cap: '10:00' }, { p2: { rot: 180, cap: '9:59' }, after: [{ pan: { t: 'Timer', b: '⏳', rot: 360, cap: '9:58' } }] }));
tool('WEATHER', 'Weather', 'Shows the weather for a place you saved.', '⛅', P({ t: 'Perth', b: '☀️', cap: '31°, sunny' }, { p2: { rot: 90 } }));
tool('MOON_PHASE', 'Moon phase', 'Shows tonight’s moon and the next full moon.', '🌙', [{ x: '|' }, { press: true }, ...['🌒 Crescent', '🌓 First quarter', '🌔 Nearly full', '🌕 Full moon'].map((m): F => ({ pan: { t: 'Moon', b: m.slice(0, 2), cap: m.slice(3) }, ms: 850 }))]);
tool('COMPASS', 'Compass', 'Shows which way you are facing.', '🧭', P({ t: 'Compass', b: <Needle />, rot: 0, cap: 'North, 0°' }, { p2: { rot: 45, cap: 'North-east, 45°' }, after: [{ pan: { t: 'Compass', b: <Needle />, rot: 90, cap: 'East, 90°' } }] }));
tool('LEVEL', 'Bubble level', 'Shows whether something is flat.', '🟢', [{ x: '|' }, { press: true }, { pan: { t: 'Bubble level', b: '🟢', dx: -140, cap: 'Tilted' } }, { pan: { t: 'Bubble level', b: '🟢', dx: 90, cap: 'Tilted' } }, { pan: { t: 'Bubble level', b: '🟢', dx: 0, cap: 'Flat' } }]);
tool('FLASHLIGHT', 'Torch', 'Turns the phone’s torch on or off.', '🔦', [{ x: '|', over: null }, { press: true, on: true }, { over: { b: '🔦', cap: 'Torch on', t: ' ' } }, {}, { press: true, on: false }, { over: null, note: 'Torch off' }]);
tool('LOCATION', 'Location', 'Puts in where you are, or a place you saved.', '📍', P({ t: 'Location', l: ['📍  Where I am now', '🏠  Home', '🏢  Work'] }, { x: 'I’m at |', pick: 2, out: 'I’m at 12 King Street, Perth|' }));
tool('MEDIA_CONTROL', 'Music controls', 'Play, pause and skip what is playing.', '⏯️', P({ t: '♪  Song one', cols: 3, s: 54, g: ['⏮️', '⏸️', '⏭️'] }, { pick: 2, p2: { t: '♪  Song two' } }));
tool('MUSIC_ID', 'Name that song', 'Listens for ten seconds and names the song.', '🎵', P({ t: 'Listening', b: '👂', cap: '♪ ♫ ♪' }, { p2: { t: 'Found it', b: '🎵', cap: 'Song name, by the band' }, out: 'Song name, by the band|' }), 'A song-naming service with your key.');
tool('SPEED_TEST', 'Internet speed test', 'Measures your internet and sends the result as a picture.', '🚀', P({ t: 'Speed test', b: '🚀', dx: -150, cap: 'Testing' }, { p2: { dx: 150, cap: '92 down, 38 up' }, pic: '📊' }));
tool('TYPING_TEST', 'Typing speed test', 'Times how fast you type and keeps your best score.', '⏱️', P({ t: 'Type: the great tree', b: '⏱️', cap: '0 words a minute' }, { p2: { rot: 360, cap: '42 words a minute' }, after: [{}] }));
tool('HOME_ASSISTANT', 'Smart home', 'Runs your lights, switches and blinds.', '🏠', P({ t: 'Living room', cols: 3, s: 24, g: ['💡 Off', '🪟 Open', '🌡️ 22°'] }, { pick: 0, p2: { g: ['💡 On', '🪟 Open', '🌡️ 22°'] } }), 'A smart home system you sign in to.');
tool('REMOTE', 'TV remote', 'Makes the phone a TV remote.', '📺', P({ t: 'TV remote', cols: 4, s: 40, g: ['⏻', '🔉', '🔊', '🔇'] }, { pick: 2, after: [{ over: { t: 'TV', b: '📺', cap: 'Volume up' }, pick: 2 }] }), 'A TV you pair first.');

g = 'Tools: apps, files and sharing';
tool('APP_LAUNCHER', 'App launcher', 'Opens an app from the keyboard.', '🟦', P({ t: 'Apps', g: ['🗺️', '🎧', '📷', '🧾', '🎮'] }, { pick: 0, after: [{ over: { full: true, from: 'bottom', t: 'Maps', b: '🗺️' } }] }));
tool('PLUGINS', 'Plugins', 'Lists the small tools you installed.', '🧩', P({ t: 'Plugins', l: ['🎲  Dice', '🧾  Tip helper'] }, { pick: 0, p2: { t: 'Dice', l: ['You rolled a 5'] } }), 'Plugins you install.');
tool('FILES', 'Files', 'Browse, send, rename and move files.', '📁', P({ t: 'Files', l: ['📁  Documents', '📄  Invoice.pdf', '🖼️  Beach.jpg'] }, { pick: 1, pic: '📄' }));
tool('SEND_FILES', 'Send files', 'Sends a file as a private link, or to a phone nearby.', '📤', P({ t: 'Send Invoice.pdf', cols: 2, s: 24, g: ['🔗 Link', '📱 Nearby'] }, { pick: 0, out: 'example.com/private-link|' }));
tool('KDE_CONNECT', 'KDE Connect', 'Runs a paired computer: mouse, keys, media and files.', '🖥️', [{ x: '|' }, { press: true }, { pan: { t: 'Computer mouse', cap: 'Drag here' }, over: { t: 'Your computer', b: '🖱️' } }, { at: [100, 270] }, { at: [380, 230] }], 'A computer you pair first.');
tool('WM_PASS', 'WM Pass', 'Types a login from the WM Pass app.', '🔐', P({ t: 'WM Pass', l: ['🔐  Library', '🔐  Council'] }, { pick: 0, out: 'sam@example.com|' }), 'The WM Pass app.');
tool('WM_CHROMA', 'WM Chroma', 'Types a colour from your palettes or the screen.', '🎨', P({ t: 'WM Chroma', cols: 4, s: 46, g: ['🟥', '🟩', '🟦', '🟨'] }, { pick: 1, out: '#7FFFD4|' }), 'The WM Chroma app.');
tool('PASSWORD_MANAGER', 'Fill password', 'Asks your password manager to fill the box.', '🔏', [{ x: '|', note: 'Password box' }, { press: true, on: true }, { over: { full: true, from: 'bottom', t: 'Your password manager', l: ['Use saved login'] } }, { at: [240, 170] }, { over: null, x: '••••••••|' }]);

g = 'Tools: how the keyboard looks and acts';
const abc = { x: 'Hello|' };
tool('ONE_HANDED', 'One-handed', 'Shrinks the keys to one side, for one thumb.', '👍', [abc, { press: true, on: true }, { form: 'one' }, {}, { press: true, on: false }, { form: '' }]);
tool('SPLIT', 'Split keyboard', 'Splits the keys in two, for two thumbs.', '⇹', [abc, { press: true, on: true }, { form: 'split' }, {}, { press: true, on: false }, { form: '' }]);
tool('FLOATING', 'Floating keyboard', 'Makes the keyboard a small window you can move.', '🪟', [abc, { press: true, on: true }, { form: 'float' }, {}, { press: true, on: false }, { form: '' }]);
tool('RESIZE', 'Resize', 'Drag the keyboard to make it taller or shorter.', '↕', [abc, { press: true, on: true }, { note: 'Drag the top edge', at: [240, 158] }, { form: 'tall', note: null, at: [240, 110] }, {}, { form: '', at: [240, 158], on: false }]);
tool('HIDE_KEYBOARD', 'Hide keyboard', 'Puts the keyboard away.', '⌄', [{ x: 'Hello|' }, { press: true }, { form: 'hide', x: 'Hello' }, {}], undefined);
tool('PERSISTENT', 'Keep on screen', 'Keeps the keyboard up even with no box to type in.', '📌', [{ x: 'Hello|' }, { press: true, on: true, note: 'Keep on screen: on' }, { over: { t: 'No box here', b: '📰', cap: 'The keyboard stays' }, note: null }, {}]);
tool('SUGGESTION_BAR', 'Show or hide suggestions', 'Shows or hides the row of suggested words.', '💡', [{ x: 'Hel|', strip: ['Hello', 'Help', 'Held'] }, { press: true }, { strip: null }, {}, { press: true }, { strip: ['Hello', 'Help', 'Held'] }]);
tool('PRIVACY_SHADE', 'Privacy shade', 'Covers the app above, so nobody can read it.', '🕶️', [{ x: 'Our secret plan|' }, { press: true, on: true }, { over: { dark: true, from: 'top', b: '🕶️' } }, {}, { press: true, on: false }, { over: null }]);
tool('CUSTOM_LAYOUT', 'Second layout', 'Shows a second layout you chose. Press again to go back.', '★', [{ x: '|' }, { press: true, on: true }, { kb: 'mine' }, { k: '★', x: '★|' }, { press: true, on: false }, { kb: 'abc' }], 'A second layout you choose.');
tool('LANGUAGE', 'Next language', 'Switches to the next language, as the globe key does.', '🌐', [{ x: '|', note: 'English' }, { press: true }, { kb: 'fr', note: 'Français' }, { press: true }, { kb: 'abc', note: 'English' }]);
tool('MODES', 'Keyboard modes', 'Changes between set-ups for different apps.', '🎚️', P({ t: 'Modes', l: ['Automatic', 'Work', 'Gaming'] }, { pick: 1, after: [{ pan: null, strip: ['📎', '📅', '✅'], note: null }] }));
tool('THEMES', 'Appearance', 'Changes the theme from the keyboard.', '🖌️', [{ x: '|' }, { press: true }, { pan: { t: 'Themes', cols: 4, s: 50, g: ['⬜', '🟩', '🟦', '⬛'] } }, { pick: 3 }, { pan: null, kb: 'dark', note: 'New theme' }]);
tool('SOUND_HAPTICS', 'Sound and vibration', 'Sets how keys sound and buzz.', '🔔', P({ t: 'Sound and vibration', l: ['🔔  Sound  ▮▮▮▯▯', '📳  Vibration  ▮▮▯▯▯'] }, { pick: 0, p2: { l: ['🔔  Sound  ▮▮▮▮▮', '📳  Vibration  ▮▮▯▯▯'] } }));
tool('AUTOCORRECT', 'Autocorrect', 'Turns autocorrect on or off.', 'A✓', [{ x: 'teh|', on: true, note: 'Autocorrect on' }, { x: 'the |' }, { press: true, on: false, note: 'Autocorrect off' }, { x: 'the teh|', note: null }, { x: 'the teh |', note: 'Left as you typed it' }]);
tool('PHONETIC_ENGLISH', 'English words', 'In Bengali and Hindi phonetic typing, keeps English words in English.', 'En', [{ x: 'phone|', note: 'English words off' }, { x: 'ফোন |' }, { x: 'phone|', press: true, on: true, note: 'English words on' }, { x: 'phone |' }]);
tool('SELECTION_ACTIONS', 'Selection actions', 'Turns the row of buttons for selected text on or off.', '▤', [{ x: 'Fresh [bread|]', strip: ['Copy', 'Cut', 'Search'] }, { press: true }, { strip: null, note: 'Selection actions off' }, { note: null }, { press: true }, { strip: ['Copy', 'Cut', 'Search'] }]);
tool('INCOGNITO', 'Incognito', 'Stops it learning your words or keeping what you copy.', '🥸', S('Incognito', { x: 'Hello|' }, { x: 'a surprise party|' }));
tool('POWER_SAVING', 'Power saving', 'Turns off extras that use battery.', '🔋', S('Power saving', { x: 'Hello|', strip: ['✨', '🎞️', '🔊'] }, { strip: null }));

g = 'Tools: the phone itself';
const phone = 'Turned on once in Android’s accessibility settings. Not in the Play Store version.';
tool('SYSTEM_BACK', 'Back', 'Presses Android’s Back.', '◁', [{ over: { t: 'Page two', b: '📰' } }, { press: true }, { over: { t: 'Page one', b: '🏠', from: 'side' } }, {}], phone);
tool('SYSTEM_HOME', 'Home screen', 'Presses Android’s Home.', '◯', [{ x: 'Hello|' }, { press: true }, { over: { full: true, t: ' ', g: ['📞', '💬', '📷', '🗺️', '🎵', '📅', '⚙️', '🌐'], from: 'rise' } }, {}], phone);
tool('SYSTEM_RECENTS', 'Recent apps', 'Opens the recent apps, to switch between them.', '▢', [{ x: 'Hello|' }, { press: true }, { over: { full: true, dark: true, from: 'side', t: 'Recent apps', g: ['💬', '📷', '🗺️'] } }, { at: [370, 100] }, { at: [110, 100] }], phone);
tool('SYSTEM_NOTIFICATIONS', 'Notifications', 'Pulls down your notifications.', '🔔↓', [{ x: 'Hello|' }, { press: true }, { over: { full: true, from: 'top', t: 'Notifications', l: ['💬  Sam: On my way', '📦  Parcel delivered', '📅  Lunch at 12'] } }, {}], phone);
tool('SYSTEM_QUICK_SETTINGS', 'Quick settings', 'Pulls down the quick settings.', '⚙↓', [{ x: 'Hello|' }, { press: true }, { over: { full: true, from: 'top', dark: true, t: 'Quick settings', g: ['📶', '🔦', '🔕', '✈️', '🔋', '🌙'] } }, {}], phone);
tool('SCREENSHOT', 'Screenshot', 'Puts the keyboard away, then takes a screenshot.', '📸', [{ x: 'Hello|' }, { press: true }, { form: 'hide', x: 'Hello' }, { over: { full: true, t: ' ', b: '📸' }, ms: 300 }, { over: { full: true, dark: true, t: 'Screenshot saved', b: '🖼️' } }], phone);
tool('LEAVE_FIELD', 'Leave the box', 'Leaves the text box, then hides the keyboard.', '⎋', [{ x: 'example.com|' }, { press: true }, { x: 'example.com', note: 'Out of the box' }, { form: 'hide', note: null }]);
tool('SETTINGS', 'Settings', 'Opens WM Keyboard’s settings.', '⚙️', [{ x: '|' }, { press: true }, { over: { full: true, from: 'side', t: 'WM Keyboard settings', l: ['🎨  Appearance', '⌨  Layouts', '🛠  Tools'] } }, {}]);
tool('STATISTICS', 'Statistics', 'Shows your typing level, awards and where you tap.', '📊', [{ x: '|' }, { press: true }, { over: { full: true, from: 'side', t: 'Statistics', g: ['🏆', '🔥', '⌨'], cap: 'Level, awards and tap map' } }, {}]);
tool('RESOURCES', 'Resources', 'Shows the memory and power the keyboard is using.', '🧠', [{ x: '|' }, { press: true }, { over: { full: true, from: 'side', t: 'Resources', l: ['Memory  ▮▮▮▯▯▯', 'Processor  ▮▯▯▯▯▯', 'Models  ▮▮▯▯▯▯'] } }, {}]);
tool('DEBUG_INFO', 'Debug info', 'Shows technical details for a bug report, never your text.', '🐞', [{ x: 'Hello|' }, { press: true }, { over: { full: true, from: 'side', t: 'Debug info', l: ['Field: text, multi-line', 'Screen: 500 wide', '⎘  Copy'] } }, {}]);

g = 'Tools: cursor and clipboard';
const same: [string, string, string, string, string][] = [
  ['CURSOR_LEFT', 'Cursor left', 'Moves the cursor left one character.', '←', 'LEFT'], ['CURSOR_RIGHT', 'Cursor right', 'Moves the cursor right one character.', '→', 'RIGHT'], ['CURSOR_UP', 'Cursor up', 'Moves the cursor up a line.', '↑', 'UP'], ['CURSOR_DOWN', 'Cursor down', 'Moves the cursor down a line.', '↓', 'DOWN'],
  ['CURSOR_WORD_LEFT', 'Word left', 'Jumps left a whole word.', '⇠', 'WORD_LEFT'], ['CURSOR_WORD_RIGHT', 'Word right', 'Jumps right a whole word.', '⇢', 'WORD_RIGHT'], ['CURSOR_HOME', 'Line start', 'Jumps to the start of the line.', '⇤', 'HOME'], ['CURSOR_END', 'Line end', 'Jumps to the end of the line.', '⇥', 'END'],
  ['PAGE_UP', 'Page up', 'Jumps up a screenful of text.', '⇞', 'PAGE_UP'], ['PAGE_DOWN', 'Page down', 'Jumps down a screenful of text.', '⇟', 'PAGE_DOWN'], ['SELECT_WORD', 'Select word', 'Selects the word the cursor is in.', 'Word', 'SELECT_WORD'], ['SELECT_LINE', 'Select line', 'Selects the line the cursor is in.', 'Line', 'SELECT_LINE'],
  ['SELECT_ALL', 'Select all', 'Selects everything.', 'All', 'SELECT_ALL'], ['SELECT_MODE', 'Selection mode', 'While it is on, moving the cursor selects.', 'Sel', 'SELECT'], ['COPY', 'Copy', 'Copies what is selected.', '⎘', 'COPY'], ['CUT', 'Cut', 'Copies what is selected and takes it out.', '✂', 'CUT'], ['PASTE', 'Paste', 'Puts in what you copied.', '⎗', 'PASTE'], ['CLEAR_FIELD', 'Delete everything', 'Empties the whole box. Undo brings it back.', '⌫⌫', 'CLEAR_FIELD'],
];
for (const [id, name, say, face, op] of same) tool(id, name, say, face, E[op]);
tool('UNDO', 'Undo', 'Takes back the last change.', '↶', T('Fresh bread|', 'Fresh |'));
tool('REDO', 'Redo', 'Puts back what you undid.', '↷', T('Fresh |', 'Fresh bread|'));

export const ACTIONS: readonly Act[] = out;
/** The two things a key can do besides its press. Not actions, so they are kept apart from the count. */
export const GESTURES: readonly Act[] = [
  { id: 'gesture:hold', g: 'Holding and swiping', name: 'Hold a key', say: 'Hold the key, slide to a character and let go.', face: 'e', action: {}, f: [{ x: 'Caf|' }, { hold: true, strip: ['é', 'è', '3'] }, { hold: true, ms: 500 }, { chip: 0 }, { strip: null, x: 'Café|' }] },
  { id: 'gesture:swipe', g: 'Holding and swiping', name: 'Swipe from a key', say: 'Press the key and flick. Each direction can type something else.', face: 'e', action: {}, f: [{ x: '|' }, { press: true }, { at: [84, 210], note: '↑' }, { x: '3|', note: null }, { press: true }, { at: [190, 298], note: '→' }, { x: '3é|', note: null }] },
];

function QR({ s = 104 }: { s?: number }) { const on = '1110111 1010101 1110111 0001000 1110110 1010011 1110101'.split(' '); return <svg viewBox="0 0 7 7" width={s} height={s} style={{ background: '#fff', padding: 6 }}>{on.flatMap((r, y) => [...r].map((c, x) => c === '1' && <rect key={`${x}${y}`} x={x} y={y} width="1.03" height="1.03" />))}</svg>; }
function Needle() { return <svg viewBox="0 0 40 40" width="104" height="104"><circle cx="20" cy="20" r="18.500" fill="#fff" stroke="#0e1a1f" strokeWidth="2.500" /><path d="M20 4 26 20H14Z" fill="#c0271f" /><path d="M20 36 26 20H14Z" fill="#42525c" /></svg>; }

/** The entry for a key's action, or none for one this app does not know. */
export function actOf(a: Obj | undefined): Act | undefined {
  if (!a) return undefined;
  if (a.type === 'numpad') return ACTIONS.find(x => x.id === 'tool:NUMPAD');
  if (a.type === 'tool') return a.custom ? undefined : ACTIONS.find(x => x.action.tool === a.tool && x.action.type === 'tool');
  return ACTIONS.find(x => x.action.type === a.type && (a.type === 'edit' ? x.action.op === a.op : a.type === 'layer' ? x.action.layer === a.layer : a.type === 'mod' ? x.action.key === a.key : a.type === 'send_key' ? x.action.keyCode === a.keyCode && !a.meta : true));
}
