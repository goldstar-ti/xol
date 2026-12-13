// A two-step wizard over two settings, for tests and the e2e run only. It is not in the list of wizards.
import type { Wizard } from '../../lib/wizard';

export const DEMO: Wizard = {
  id: 'demo', title: 'Demo wizard',
  goals: [{ id: 'press', text: 'Change how long a press takes', steps: ['delay'] }, { id: 'both', text: 'Change both settings', steps: ['delay', 'height'] }],
  steps: [
    { id: 'delay', title: 'Long press delay', help: ['long_press_delay'], fields: ['long_press_delay'], stage: 'fields', starts: [{ name: 'Quick', values: { long_press_delay: 200 } }, { name: 'Relaxed', values: { long_press_delay: 600 } }] },
    { id: 'height', title: 'Key height', help: ['key_height'], fields: ['key_height'], stage: 'fields' },
  ],
};
