// The Typing feel wizard as data. Every step draws a canvas card as its stage (see CardStage.tsx) and lists the fields it edits.
import { helpId } from '../../../lib/help';
import type { Stop } from '../../../lib/tour';
import type { Step, Wizard } from '../../../lib/wizard';
import { REGISTRY } from '../../registry';
import { FIELDS as CURSOR } from '../../widgets/Cursor';
import { FIELDS as DISTANCES } from '../../widgets/Distances';
import { FIELDS as GLIDE_FIELDS } from '../../widgets/Glide';
import { FIELDS as SOUND_FIELDS } from '../../widgets/KeySound';
import { FIELDS as TRACKPAD } from '../../widgets/Trackpad';

const step = (id: string, title: string, card: string, fields: string[], more: Partial<Step> = {}): Step => ({
  id, title, card, fields, stage: 'fields', help: [...fields.map(helpId), `card:${card}`],
  skip: doc => !REGISTRY.find(e => e.id === card)?.when(doc), ...more,
});
const dflt = (fields: string[]) => ({ name: 'Default', values: Object.fromEntries(fields.map(f => [f, null])) });

const SOUND = ['key_sound', 'haptic', ...SOUND_FIELDS], GLIDE = ['gesture_typing', ...GLIDE_FIELDS];
const PRESS = ['long_press_delay', 'space_hold_delay_ms', 'multitap_timeout_ms'];
const REPEAT = ['key_repeat_start_delay', 'key_repeat_interval', 'text_edit_repeat_ms'];

const TOUR: Stop[] = [
  { card: 'timing', steps: ['press', 'repeat'], text: 'Drag the lime dots on the time line to set the same delays. Hold the test key to feel them pass.' },
  { card: 'distances', steps: ['flick'], text: 'The flick and swipe distances are here.' },
  { card: 'sound-and-haptics', steps: ['sound'], text: 'The key sound and the vibration are here.' },
  { card: 'glide-typing', steps: ['glide'], text: 'The glide trail and the glide tuning are here.' },
  { card: 'cursor-control', steps: ['cursor'], text: 'The cursor speed from the space bar and the backspace key is here.' },
  { card: 'trackpad', steps: ['trackpad'], text: 'The trackpad speed and step sizes are here.' },
];

export const TYPING_FEEL: Wizard = {
  id: 'typing-feel', title: 'Typing feel',
  goals: [
    { id: 'press', text: 'Fewer accidental long presses', steps: ['press', 'flick'] },
    { id: 'repeat', text: 'Change how fast keys repeat', steps: ['repeat'] },
    { id: 'sound', text: 'Change the key sound and vibration', steps: ['sound'] },
    { id: 'glide', text: 'Tune glide typing', steps: ['glide'] },
    { id: 'cursor', text: 'Tune the cursor and the trackpad', steps: ['cursor', 'trackpad'] },
  ],
  steps: [
    step('press', 'Long press timing', 'timing', PRESS, { starts: [
      { name: 'Quick', values: { long_press_delay: 200, multitap_timeout_ms: 600 } },
      dflt(PRESS),
      { name: 'Patient', values: { long_press_delay: 500, multitap_timeout_ms: 1500 } },
    ] }),
    step('repeat', 'Repeat', 'timing', REPEAT, { starts: [
      { name: 'Slow', values: { key_repeat_start_delay: 500, key_repeat_interval: 120, text_edit_repeat_ms: 120 } },
      dflt(REPEAT),
      { name: 'Fast', values: { key_repeat_start_delay: 200, key_repeat_interval: 30, text_edit_repeat_ms: 40 } },
    ] }),
    step('flick', 'Flick and swipe distance', 'distances', DISTANCES),
    step('sound', 'Sound and vibration', 'sound-and-haptics', SOUND, { starts: [
      { name: 'Quiet', values: { key_sound_volume: 0.2, haptic_strength: 8, haptic_amplitude: 100 } },
      dflt(SOUND),
      { name: 'Strong', values: { key_sound_volume: 1, haptic_strength: 40, haptic_amplitude: 255 } },
    ] }),
    step('glide', 'Glide', 'glide-typing', GLIDE),
    step('cursor', 'Cursor', 'cursor-control', CURSOR),
    step('trackpad', 'Trackpad', 'trackpad', TRACKPAD),
  ],
  tour: TOUR,
};
