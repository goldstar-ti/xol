// Android key codes the Send key action can name. Each entry records where its number is confirmed.
// SRC is the WM Keyboard IME service (feature/ime/.../WMKeyboardService.kt) and KEY is the public android.view.KeyEvent constant.
export type Code = { name: string; code: number; source: string };

const SRC = 'WMKeyboardService.kt', KEY = 'android.view.KeyEvent public constant';
const c = (name: string, code: number, source = KEY): Code => ({ name, code, source });
const range = (n: number, base: number, make: (i: number) => string, source: string) => Array.from({ length: n }, (_, i) => c(make(i), base + i, source));

export const CODES: Code[] = [
  ...range(26, 29, i => String.fromCharCode(65 + i), `${SRC}:14778 (KEYCODE_A plus an offset)`),
  ...range(10, 7, i => String(i), `${SRC}:14779 (KEYCODE_0 plus an offset)`),
  c('Tab', 61, 'src/schema/key.fields.ts TEMPLATES, tab'), c('Space', 62), c('Enter', 66, `${SRC}:23558`), c('Backspace', 67, `${SRC}:20396 (KEYCODE_DEL)`),
  c('Forward delete', 112, `${SRC}:21279`), c('Escape', 111, `${SRC}:13022`),
  c('Up arrow', 19, `${SRC}:14704 (KEYCODE_DPAD_UP)`), c('Down arrow', 20, `${SRC}:14704 (KEYCODE_DPAD_DOWN)`),
  c('Left arrow', 21, `${SRC}:16478 (KEYCODE_DPAD_LEFT)`), c('Right arrow', 22, `${SRC}:16479 (KEYCODE_DPAD_RIGHT)`),
  c('Home', 122, `${SRC}:16482 (KEYCODE_MOVE_HOME)`), c('End', 123, `${SRC}:16483 (KEYCODE_MOVE_END)`), c('Page up', 92), c('Page down', 93), c('Insert', 124),
  ...range(12, 131, i => `F${i + 1}`, KEY),
  c('Comma', 55), c('Period', 56), c('Minus', 69), c('Equals', 70), c('Left bracket', 71), c('Right bracket', 72), c('Backslash', 73),
  c('Semicolon', 74), c('Apostrophe', 75), c('Slash', 76), c('Grave', 68), c('Caps lock', 115),
  c('Left Ctrl', 113, `${SRC}:14718`), c('Right Ctrl', 114), c('Left Alt', 57, `${SRC}:14719`), c('Right Alt', 58),
  c('Left Shift', 59, `${SRC}:14721`), c('Right Shift', 60), c('Left Meta', 117, `${SRC}:14720`), c('Right Meta', 118),
  c('Cut', 277, `${SRC}:14656`), c('Copy', 278, `${SRC}:14655`), c('Paste', 279, `${SRC}:14654`),
];

// KeyboardEvent.code to the Android code. Escape is left out: it closes the wizard, so it is chosen by name.
const BY_EVENT: Record<string, string> = {
  Tab: 'Tab', Space: 'Space', Enter: 'Enter', NumpadEnter: 'Enter', Backspace: 'Backspace', Delete: 'Forward delete', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow',
  ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', Home: 'Home', End: 'End', PageUp: 'Page up', PageDown: 'Page down', Insert: 'Insert', Comma: 'Comma',
  Period: 'Period', Minus: 'Minus', Equal: 'Equals', BracketLeft: 'Left bracket', BracketRight: 'Right bracket', Backslash: 'Backslash', Semicolon: 'Semicolon',
  Quote: 'Apostrophe', Slash: 'Slash', Backquote: 'Grave', CapsLock: 'Caps lock', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt',
  AltRight: 'Right Alt', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', MetaLeft: 'Left Meta', MetaRight: 'Right Meta',
  ...Object.fromEntries(Array.from({ length: 26 }, (_, i) => [`Key${String.fromCharCode(65 + i)}`, String.fromCharCode(65 + i)])),
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`Digit${i}`, String(i)])),
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, `F${i + 1}`])),
};
export const EVENT_CODES: Record<string, number> = Object.fromEntries(Object.entries(BY_EVENT).map(([e, n]) => [e, CODES.find(x => x.name === n)!.code]));

export const nameOf = (code: number | undefined) => CODES.find(x => x.code === code)?.name;
export const findCodes = (q: string) => { const t = q.trim().toLowerCase(); return CODES.filter(x => !t || x.name.toLowerCase().includes(t) || String(x.code) === t); };
