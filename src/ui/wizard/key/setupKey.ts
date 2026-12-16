// The Set up a key wizard as data. Each step draws its own stage (see STAGES in StepFrame.tsx) and edits the one selected key.
import { BLANK_KEY } from '../../../schema/key.fields';
import type { Stop } from '../../../lib/tour';
import type { Wizard } from '../../../lib/wizard';
import type { Key } from '../../../lib/types';

const step = (id: string, title: string, help: string[], stage = id) => ({ id, title, help, fields: [] as string[], stage });

// Where the controls the wizard used live on the cards. Steps name the wizard steps that make a stop worth showing.
export const KEY_TOUR: Stop[] = [
  { card: 'selected-keys', steps: ['typing'], text: 'The label, the typed text and the shifted label for the selected key are here, under the typing group.' },
  { card: 'selected-keys', steps: ['presses'], text: 'Long press, multi-tap and hold action are here, under the press group.' },
  { card: 'selected-keys', steps: ['flick'], text: 'Flicks are here, under the flick group.' },
  { card: 'selected-keys', steps: ['action'], text: 'The key action is here, under the action group.' },
  { card: 'selected-keys', steps: ['look'], text: 'Label size, hint and icon are here, under the look group.' },
  { card: 'keyboard', text: 'Click a key on the keyboard to choose which key the Selected keys card edits.' },
  { card: 'keys', text: 'The same key has a row in the Keys table, where you can scan every key at once.' },
];

export const SETUP_KEY: Wizard = {
  id: 'setup-key', title: 'Set up a key',
  goals: [
    { id: 'types', text: 'Change what a key types', steps: ['typing', 'spread'] },
    { id: 'press', text: 'Add a long press or flicks', steps: ['presses', 'try', 'flick', 'spread'] },
    { id: 'action', text: 'Make a key do an action', steps: ['action', 'spread'] },
    { id: 'look', text: 'Change how one key looks', steps: ['look', 'spread'] },
  ],
  steps: [
    step('typing', 'What it types', ['key:label', 'key:output', 'key:shiftLabel', 'key:shiftText', 'concept:shift-text']),
    step('presses', 'Long press', ['key:longPress', 'key:multitap', 'key:holdAction', 'key:actionAlternates', 'concept:press-kinds']),
    step('flick', 'Flicks', ['key:flickShift', 'key:flickActions', 'key:flickReturn', 'concept:flick']),
    step('action', 'Action', ['key:action', 'concept:choose-action']),
    step('look', 'Look', ['key:labelScale', 'key:hintScale', 'key:hint', 'key:icon']),
    step('try', 'Try the key', ['concept:try-key']),
    { ...step('spread', 'Apply to', ['concept:apply-to-keys']), last: true },
  ],
  tour: KEY_TOUR,
};


// Starting points for the What it types step: the fields each one sets, from the key as it is now.
export const STARTS: { name: string; set(k: Key): Partial<Key> }[] = [
  { name: 'a letter', set: () => ({ output: null, shiftLabel: null, shiftText: null }) },
  { name: 'a letter with a different shifted letter', set: k => ({ output: null, shiftLabel: k.label?.toUpperCase() ?? null, shiftText: null }) },
  { name: 'a word or phrase', set: k => ({ output: k.label, shiftLabel: null, shiftText: null }) },
];

// MADE UP for tests and the worked example. It is not a real export. It is replaced by fixtures/public/example.key.json when that file exists.
export const MADE_UP_KEY: Key = { ...BLANK_KEY, label: 'q', shiftLabel: 'Q', longPress: ['1', '!'], flick: { up: 'Q' }, hint: '1' };
