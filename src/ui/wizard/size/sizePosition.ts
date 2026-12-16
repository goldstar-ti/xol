// The Size and position wizard as data. Every step draws a canvas card as its stage (see CardStage.tsx) and lists the same fields by number.
import { helpId } from '../../../lib/help';
import type { Stop } from '../../../lib/tour';
import type { Step, Wizard } from '../../../lib/wizard';
import { REGISTRY } from '../../registry';
import { FIELDS as PLACEMENT } from '../../widgets/Placement';
import { FIELDS as SPACING } from '../../widgets/Spacing';

const step = (id: string, title: string, card: string, fields: string[], more: Partial<Step> = {}): Step => ({
  id, title, card, fields, stage: 'fields', help: [...fields.map(helpId), `card:${card}`],
  skip: doc => !REGISTRY.find(e => e.id === card)?.when(doc), ...more,
});

const FLOATING = PLACEMENT.filter(f => /^(keyboard_width_percent|floating_)/.test(f)), SPLIT = [...PLACEMENT.filter(f => f.startsWith('split_')), 'split_gap_percent'];
const HEIGHTS = ['key_height', 'number_row_height', 'toolbar_height', 'bottom_row_height'];

const TOUR: Stop[] = [
  { card: 'keyboard', steps: ['height'], text: 'Drag the row handles on the keyboard to change the same heights.' },
  { card: 'placement', steps: ['placement', 'split', 'gesture'], text: 'The phone outline shows where the keyboard sits in each mode. Drag the lime dots to move or size it, or use the fields beside it.' },
  { card: 'spacing', steps: ['spacing'], text: 'The gaps between keys and the side margins are here.' },
  { card: 'landscape', steps: ['landscape'], text: 'This card shows the open layer at the landscape width. It only previews.' },
];

export const SIZE_POSITION: Wizard = {
  id: 'size-position', title: 'Size and position',
  goals: [
    { id: 'height', text: 'Make the keyboard taller or shorter', steps: ['height', 'spacing'] },
    { id: 'hands', text: 'Use it one-handed, floating or split', steps: ['placement', 'split'] },
    { id: 'landscape', text: 'Set it up for landscape', steps: ['landscape', 'height'] },
    { id: 'gesture', text: 'Keep it clear of the gesture bar', steps: ['gesture'] },
  ],
  steps: [
    step('height', 'Height', 'keyboard', HEIGHTS, { starts: [
      { name: 'Compact', values: { key_height: 40, number_row_height: 36, toolbar_height: 38 } },
      { name: 'Default', values: { key_height: 48, number_row_height: 42, toolbar_height: 44 } },
      { name: 'Tall', values: { key_height: 60, number_row_height: 52, toolbar_height: 52 } },
    ] }),
    step('placement', 'Placement', 'placement', FLOATING),
    step('split', 'Split halves', 'placement', SPLIT),
    step('spacing', 'Spacing', 'spacing', SPACING),
    step('landscape', 'Landscape', 'landscape', [], { note: 'The landscape settings are not confirmed on the phone, so this wizard shows the preview and does not change them. Set them from the settings list.' }),
    step('gesture', 'Gesture bar', 'placement', ['bottom_padding'], { starts: [
      { name: 'None', values: { bottom_padding: 0 } },
      { name: 'Small', values: { bottom_padding: 12 } },
      { name: 'Large', values: { bottom_padding: 32 } },
    ] }),
  ],
  tour: TOUR,
};
