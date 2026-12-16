// The Set up several keys wizard as data. Its stages are registered in STAGES in StepFrame.tsx; the selection is the reach.
import { useRun } from '../../../lib/wizardrun';
import type { Stop } from '../../../lib/tour';
import type { Wizard } from '../../../lib/wizard';
import { resetMany } from './useMany';

const step = (id: string, title: string) => ({ id, title, help: ['concept:apply-to-keys'], fields: [] as string[], stage: id });

export const MANY_TOUR: Stop[] = [
  { card: 'keyboard', text: 'The selection bar above the keyboard chooses several keys at once: row, column, invert and add.' },
  { card: 'selected-keys', text: 'With several keys chosen, this card edits what they share.' },
];

export const SETUP_MANY: Wizard = {
  id: 'setup-many', title: 'Set up several keys',
  goals: [
    { id: 'same', text: 'Give several keys the same thing', steps: ['shared', 'grid'] },
    { id: 'own', text: 'Give each key its own version of one thing', steps: ['pattern', 'grid'] },
  ],
  steps: [step('shared', 'Shared'), step('pattern', 'Pattern'), step('grid', 'Grid')],
  tour: MANY_TOUR,
};
export const startMany = () => { resetMany(); useRun.getState().begin(SETUP_MANY); };
