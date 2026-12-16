// Entry ids per area, and the order areas are released in.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACTION_TYPES, BLANK_KEY } from '../../src/schema/key.fields.ts';

export const CONCEPTS = {
  'choose-action': { text: 'Choosing what a key does: the action and the extra values some actions need.', fields: ['action', 'holdAction'] },
  'press-kinds': { text: 'Long press versus hold versus multitap versus alternates, and which one a key uses.', fields: ['longPress', 'holdAction', 'multitap', 'actionAlternates', 'actionAlternatesFirst', 'actionAlternatesAt', 'repeatOnHold', 'holdAsLaidOut'] },
  flick: { text: 'The flick fields together: what each direction does, with shift, and on return.', fields: ['flick', 'flickShift', 'flickActions', 'flickReturn', 'flickScale', 'flickInsetDp'] },
  'shift-text': { text: 'Label, shift label, output and shift text: what shows on the key and what it types.', fields: ['label', 'shiftLabel', 'output', 'shiftText'] },
  'apply-to-keys': { text: 'How far an edit reaches when several keys are selected or a key is copied.', fields: [] },
};

export const ORDER = ['keys', 'actions', 'cards', 'look', 'feel', 'layout', 'text', 'tools', 'data', 'theme'];
const GROUPS = ['Look', 'Feel', 'Layout', 'Text', 'Tools', 'Data'];
const json = (repo, p) => JSON.parse(readFileSync(join(repo, p), 'utf8'));

export function areas(repo) {
  const map = json(repo, 'src/schema/help.map.json'), catalog = json(repo, 'src/schema/settings.catalog.json');
  const out = {
    keys: [...Object.keys(BLANK_KEY).map(k => `key:${k}`), ...Object.keys(CONCEPTS).map(c => `concept:${c}`)],
    theme: json(repo, 'src/schema/theme.fields.json').map(t => `theme:${t.k}`),
    actions: ACTION_TYPES.map(a => `action:${a}`),
    cards: json(repo, 'src/schema/help.cards.json').map(c => `card:${c.id}`),
  };
  for (const g of GROUPS) out[g.toLowerCase()] = catalog.filter(e => e.g === g && map[e.k]?.cls === 'yours').map(e => `setting:${e.k}`);
  return out;
}
