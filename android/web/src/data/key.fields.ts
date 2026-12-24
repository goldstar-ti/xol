// Key fields from docs/SCHEMA.md (Keys and Actions). Types follow the Kotlin declarations.
import type { Field, Key, Obj } from '../core/types';

const f = (k: string, t: Field['t'], g: string, nullable = true): Field => ({ k, t, g, nullable });
export const GROUPS = ['Basics', 'Hints', 'Icons', 'Long press', 'Flick', 'Advanced'];
const e = (k: string, g: string, opts: string[], nullable = true): Field => ({ k, t: 'enum', g, nullable, opts });
export const KEY_FIELDS: Field[] = [
  f('label', 'text', 'Basics'), f('output', 'text', 'Basics'), f('shiftLabel', 'text', 'Basics'), f('shiftText', 'text', 'Basics'),
  f('width', 'float', 'Basics', false), f('rowSpan', 'int', 'Basics', false), f('alternateColumns', 'int', 'Basics', false),
  ...['labelScale', 'hintScale', 'hintShiftXDp', 'hintShiftYDp', 'labelShiftY'].map(k => f(k, 'float', 'Hints')),
  f('hint', 'text', 'Hints'), f('hideHint', 'bool', 'Hints', false), f('forceHint', 'bool', 'Hints', false), f('bendsVowels', 'bool', 'Hints', false),
  f('icon', 'text', 'Icons'), f('iconHint', 'text', 'Icons'), f('iconBesideLabel', 'bool', 'Icons', false),
  f('multitap', 'json', 'Long press', false), f('repeatOnHold', 'bool', 'Long press', false), f('holdAction', 'json', 'Long press'),
  f('holdAsLaidOut', 'bool', 'Long press', false), f('actionAlternates', 'json', 'Long press', false), f('actionAlternatesFirst', 'bool', 'Long press', false),
  f('flickScale', 'float', 'Flick'), f('flickInsetDp', 'float', 'Flick'),
  f('flickShift', 'json', 'Flick', false), f('flickActions', 'json', 'Flick', false), f('flickReturn', 'json', 'Flick', false),
  f('actionAlternatesAt', 'int', 'Advanced'), f('spaceCycle', 'json', 'Advanced', false),
  e('showOn', 'Advanced', ['ALWAYS', 'PORTRAIT', 'LANDSCAPE'], false), e('role', 'Advanced', ['Period', 'Comma', 'Plain']),
  e('clipboardAction', 'Advanced', ['SELECT_ALL', 'COPY', 'PASTE', 'CUT', 'UNDO', 'REDO']), f('letters', 'text', 'Advanced'),
  f('kanaVariantWhileComposing', 'bool', 'Advanced', false),
];
export const DIRECTIONS = ['left', 'up', 'right', 'down', 'up_left', 'up_right', 'down_left', 'down_right'];

const id = [f('id', 'text', 'Action', false)];
const one = (k: string, t: Field['t'] = 'text') => [f(k, t, 'Action', false)];
export const ACTION_EXTRA: Record<string, Field[]> = {
  switch_input_method: id, layout: id, mode: id, plugin: id, layer: one('layer'), mod: one('key'), broadcast: one('action'), field: one('kind'), edit: one('op'),
  tool: [f('tool', 'text', 'Action', false), f('custom', 'text', 'Action')],
  send_key: [f('keyCode', 'int', 'Action', false), f('meta', 'int', 'Action', false)],
  braille_dot: [f('dot', 'int', 'Action', false), f('release', 'bool', 'Action', false)],
  keyman_key: [f('vkey', 'int', 'Action', false), f('modifiers', 'int', 'Action', false), ...['nextLayer', 'id', 'text'].map(k => f(k, 'text', 'Action')),
    ...['longPress', 'flick', 'multitap'].map(k => f(k, 'json', 'Action'))],
  edit_sequence: one('ops', 'json'),
};
export const ACTION_TYPES = ['text', 'shift', 'caps_lock', 'shift_off', 'delete', 'forward_delete', 'space', 'enter', 'newline', 'editor_action', 'symbols', 'letters',
  'language_switch', 'input_method_picker', 'emoji', 'toolbox', 'numpad', 'fn', 'kana_variant', 'add_stroke', 'double_consonant', 'reading_column', 'han_script',
  'morse_dot', 'morse_dash', 'none', ...Object.keys(ACTION_EXTRA)].sort();

// A key with all 40 fields present, as K/KeyboardLayout.kt writes it.
export const BLANK_KEY: Key = {
  label: null, output: null, shiftLabel: null, action: { type: 'text' }, width: 1, rowSpan: 1, showOn: 'ALWAYS', longPress: [], actionAlternates: [],
  actionAlternatesFirst: false, alternateColumns: 0, clipboardAction: null, role: null, icon: null, iconHint: null, hint: null, hideHint: false, forceHint: false,
  flick: {}, bendsVowels: false, flickShift: {}, flickActions: {}, flickReturn: {}, spaceCycle: [], labelScale: null, hintScale: null, hintShiftXDp: null,
  hintShiftYDp: null, labelShiftY: null, flickScale: null, flickInsetDp: null, letters: null, iconBesideLabel: false, repeatOnHold: false,
  kanaVariantWhileComposing: false, multitap: [], actionAlternatesAt: null, holdAction: null, shiftText: null, holdAsLaidOut: false,
};

export type Template = { id: string; name: string; key: Partial<Key> };
const t = (id: string, name: string, label: string | null, width: number, action: Obj): Template => ({ id, name, key: { label, width, action: action as Key['action'] } });
export const TEMPLATES: Template[] = [
  t('letter', 'Letter', 'a', 1, { type: 'text' }), t('space', 'Space', 'space', 4, { type: 'space' }), t('shift', 'Shift', null, 1.5, { type: 'shift' }),
  t('delete', 'Delete', null, 1.5, { type: 'delete' }), t('enter', 'Enter', null, 1.5, { type: 'enter' }),
  t('tab', 'Tab', 'Tab', 1.25, { type: 'send_key', keyCode: 61, meta: 0 }), t('emoji', 'Emoji', null, 1, { type: 'emoji' }),
  t('left', 'Left arrow', '←', 1, { type: 'send_key', keyCode: 21, meta: 0 }), t('up', 'Up arrow', '↑', 1, { type: 'send_key', keyCode: 19, meta: 0 }),
  t('down', 'Down arrow', '↓', 1, { type: 'send_key', keyCode: 20, meta: 0 }), t('right', 'Right arrow', '→', 1, { type: 'send_key', keyCode: 22, meta: 0 }),
  t('spacer', 'Spacer', null, 1, { type: 'none' }),
];
