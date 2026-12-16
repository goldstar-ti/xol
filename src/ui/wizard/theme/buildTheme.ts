// The Build a theme wizard as data. Every step draws a canvas card as its stage (see CardStage.tsx) and lists the theme fields it edits. The Colours, Text and Pressed steps show the contrast check below.
import { helpId } from '../../../lib/help';
import type { Stop } from '../../../lib/tour';
import type { Step, Wizard } from '../../../lib/wizard';
import { FIELDS as PHOTO } from '../../widgets/BackgroundImage';
import { FIELDS as FONTS } from '../../widgets/Fonts';
import { FIELDS as GRADIENT } from '../../widgets/Gradient';
import { FIELDS as STATE_FIELDS, STATES } from '../../widgets/KeyStates';

const step = (id: string, title: string, card: string, fields: string[], more: Partial<Step> = {}): Step => ({
  id, title, card, fields, stage: 'fields', help: [...fields.map(helpId), `card:${card}`], skip: doc => doc.themes.length === 0, ...more,
});

const COLOURS = ['theme.boardBackground', ...new Set(STATES.flatMap(s => [`theme.${s.face}`, `theme.${s.letter}`]))];
const SHAPE = ['theme.keyShape', 'theme.keyCornerRadiusDp', 'theme.modifierKeyCornerRadiusDp', 'theme.actionKeyCornerRadiusDp'];
const scheme = (name: string, board: number, rows: [number, number][]) => ({
  name, values: Object.fromEntries([['theme.boardBackground', board], ...STATES.flatMap((s, i) => [[`theme.${s.face}`, rows[i][0]], [`theme.${s.letter}`, rows[i][1]]])]),
});
const shape = (name: string, key: string) => ({ name, values: { 'theme.keyShape': key } });

const TOUR: Stop[] = [
  { card: 'background-image', steps: ['photo'], text: 'The photo behind the keys, and how bright and blurred it is, are here.' },
  { card: 'theme-panel', steps: ['colours'], text: 'The board and key colours are here, in groups.' },
  { card: 'gradient', steps: ['gradient'], text: 'The board and key gradients are here.' },
  { card: 'corners', steps: ['shape'], text: 'The key corner radii are here.' },
  { card: 'fonts', steps: ['text'], text: 'The label size, font and bold labels are here.' },
  { card: 'key-states', steps: ['states'], text: 'Select a state, then its face, letter or edge to change that colour.' },
];

export const BUILD_THEME: Wizard = {
  id: 'build-theme', title: 'Build a theme',
  goals: [
    { id: 'photo', text: 'Start from a photo', steps: ['photo', 'colours'] },
    { id: 'colour', text: 'Start from a colour', steps: ['colours', 'gradient'] },
    { id: 'shape', text: 'Change the key shape', steps: ['shape'] },
    { id: 'text', text: 'Change the text', steps: ['text'] },
    { id: 'states', text: 'Change pressed and special keys', steps: ['states'] },
  ],
  steps: [
    step('photo', 'Photo', 'background-image', PHOTO.filter(f => !f.endsWith('Base64'))),
    step('colours', 'Colours', 'theme-panel', COLOURS, { below: 'contrast', starts: [
      scheme('Light', 0xfff2f2f7, [[0xffffffff, 0xff1c1c1e], [0xffd1d1d6, 0xff1c1c1e], [0xff0a57d0, 0xffffffff], [0xffc7c7cc, 0xff000000], [0xffffffff, 0xff1c1c1e]]),
      scheme('Dark', 0xff121214, [[0xff303338, 0xffe9e9ee], [0xff222428, 0xffe9e9ee], [0xff4c8df6, 0xff0b1220], [0xff4a4e55, 0xffffffff], [0xff3a3d42, 0xffffffff]]),
      scheme('High contrast', 0xff000000, [[0xff1a1a1a, 0xffffffff], [0xff1a1a1a, 0xffffffff], [0xffffff00, 0xff000000], [0xffffffff, 0xff000000], [0xffffffff, 0xff000000]]),
    ] }),
    step('gradient', 'Gradient', 'gradient', GRADIENT),
    step('shape', 'Key shape', 'corners', SHAPE, { starts: [shape('Rounded', 'ROUNDED'), shape('Sharp', 'SHARP'), shape('Pill', 'PILL')] }),
    step('text', 'Text', 'fonts', FONTS, { below: 'contrast' }),
    step('states', 'Pressed and special keys', 'key-states', STATE_FIELDS, { below: 'contrast' }),
  ],
  tour: TOUR,
};
