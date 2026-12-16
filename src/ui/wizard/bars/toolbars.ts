// The Toolbars wizard as data. Every step draws a canvas card as its stage (see CardStage.tsx) and lists the fields it edits.
import { helpId } from '../../../lib/help';
import type { Stop } from '../../../lib/tour';
import type { Step, Wizard } from '../../../lib/wizard';
import { REGISTRY } from '../../registry';
import { FIELDS as FLOATING } from '../../widgets/FloatingButton';
import { FIELDS as NUMBER } from '../../widgets/NumberRow';
import { FIELDS as SUGGESTIONS } from '../../widgets/SuggestionBar';
import { FIELDS as TOOLBAR } from '../../widgets/Toolbar';

const step = (id: string, title: string, card: string, fields: string[], more: Partial<Step> = {}): Step => ({
  id, title, card, fields, stage: 'fields', help: [...fields.map(helpId), `card:${card}`],
  skip: doc => !REGISTRY.find(e => e.id === card)?.when(doc), ...more,
});

const ROWS = ['arrow_row', 'toolbar_second_row'];
const rows = (name: string, number: boolean, arrow: boolean) => ({ name, values: { number_row: number, arrow_row: arrow, toolbar_second_row: false } });

const TOUR: Stop[] = [
  { card: 'rows', steps: ['tools'], text: 'Tick the tools to show and drag the grips, or press the up and down arrow keys on a grip, to set their order.' },
  { card: 'toolbar', steps: ['size'], text: 'The toolbar height and the size of each tool are here.' },
  { card: 'suggestion-bar', steps: ['suggest'], text: 'The suggestion bar and its text and colours are here.' },
  { card: 'number-row', steps: ['rows'], text: 'Click the dashed strip on a keyboard to turn its number row on or off.' },
  { card: 'floating-button', steps: ['floating'], text: 'Drag the lime dots to size or fade the floating button.' },
];

export const TOOLBARS: Wizard = {
  id: 'toolbars', title: 'Toolbars',
  goals: [
    { id: 'tools', text: "Choose and order the toolbar's tools", steps: ['tools', 'size'] },
    { id: 'suggest', text: 'Change the suggestion bar', steps: ['suggest'] },
    { id: 'rows', text: 'Add or remove extra rows (number, arrow, bottom)', steps: ['rows'] },
    { id: 'floating', text: 'Set up the floating button', steps: ['floating'] },
  ],
  steps: [
    step('tools', 'Tools', 'rows', ['toolbox_order', 'disabled_tools']),
    step('size', 'Toolbar size', 'toolbar', TOOLBAR, { starts: [
      { name: 'Compact', values: { toolbar_height: 36, toolbar_tool_height: 32, toolbar_tool_width: 38 } },
      { name: 'Default', values: { toolbar_height: null, toolbar_tool_height: null, toolbar_tool_width: null } },
      { name: 'Large', values: { toolbar_height: 56, toolbar_tool_height: 48, toolbar_tool_width: 52 } },
    ] }),
    step('suggest', 'Suggestion bar', 'suggestion-bar', ['suggestions', ...SUGGESTIONS]),
    step('rows', 'Extra rows', 'number-row', [...NUMBER, ...ROWS, 'bottom_row_height', 'arrow_row_height', 'toolbar_second_row_height'], {
      note: 'The order of the arrow keys is not confirmed on the phone, so this wizard does not change it.',
      starts: [rows('None', false, false), rows('Number row', true, false), rows('Number and arrow rows', true, true)],
    }),
    step('floating', 'Floating button', 'floating-button', FLOATING),
  ],
  tour: TOUR,
};
