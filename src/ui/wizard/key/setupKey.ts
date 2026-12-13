// The Set up a key wizard as data. Each step draws its own stage (see STAGES in StepFrame.tsx) and edits the one selected key.
import { BLANK_KEY } from '../../../schema/key.fields';
import type { Wizard } from '../../../lib/wizard';
import type { Key } from '../../../lib/types';

const step = (id: string, title: string, help: string[], stage = id) => ({ id, title, help, fields: [] as string[], stage });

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
};

// Starting points for the What it types step: the fields each one sets, from the key as it is now.
export const STARTS: { name: string; set(k: Key): Partial<Key> }[] = [
  { name: 'a letter', set: () => ({ output: null, shiftLabel: null, shiftText: null }) },
  { name: 'a letter with a different shifted letter', set: k => ({ output: null, shiftLabel: k.label?.toUpperCase() ?? null, shiftText: null }) },
  { name: 'a word or phrase', set: k => ({ output: k.label, shiftLabel: null, shiftText: null }) },
];

// MADE UP for tests and the worked example. It is not a real export. It is replaced by fixtures/public/example.key.json when that file exists.
export const MADE_UP_KEY: Key = { ...BLANK_KEY, label: 'q', shiftLabel: 'Q', longPress: ['1', '!'], flick: { up: 'Q' }, hint: '1' };
