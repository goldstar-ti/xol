// What a right click offers, from a plain description of the target. Pure: ContextMenu.tsx reads the page and runs the actions.
import { SHORTCUTS } from './shortcuts';

export type Target = {
  id?: string; name: string; field?: string; yours?: boolean; card?: { id: string; title: string; advice?: boolean };
  canUndo: boolean; canRedo: boolean; hover: boolean; pinned: boolean; clipboard: boolean;
};
export type Item = { id: string; label: string; keys?: string; disabled?: string };

const entry = (id: string, label: string, o: { key?: string; off?: string | false } = {}): Item => {
  const keys = SHORTCUTS.find(s => s.id === o.key)?.keys;
  return { id, label, ...(keys && { keys }), ...(o.off && { disabled: o.off }) };
};

export function menuFor(t: Target): Item[][] {
  const name = t.name.charAt(0).toUpperCase() + t.name.slice(1);
  const help = t.name ? [entry('help', `Open help for ${t.name}`, { key: 'help' }), ...(t.id ? [entry('pin', `Pin help for ${t.name}`)] : [])] : [];
  const field = t.field ? [
    entry('reset', `Reset ${t.name} to the default`, { off: !t.yours && `${name} already uses the default.` }),
    entry('copy', 'Copy the stored name', { off: !t.clipboard && 'The clipboard is not available here.' }),
  ] : [];
  const card = t.card ? [entry('hide', `Hide the ${t.card.title} card`), ...(t.card.advice ? [entry('advice', 'Hide the advice on this card')] : []), entry('tidy', 'Reset the arrangement', { key: 'tidy' })] : [];
  const app = [
    entry('undo', 'Undo', { key: 'undo', off: !t.canUndo && 'There is nothing to undo.' }),
    entry('redo', 'Redo', { key: 'redo', off: !t.canRedo && 'There is nothing to redo.' }),
    entry('hover', t.hover ? 'Turn hover help off' : 'Turn hover help on', { key: 'hover-help' }),
    entry('wizards', 'Open the wizards', { key: 'wizards' }),
    entry('sheet', 'Show the keyboard shortcuts', { key: 'sheet' }),
  ];
  return [help, field, card, app].filter(g => g.length);
}

// The next enabled entry from `from` in direction `dir`, wrapping; `from` itself when none is enabled.
export function next(items: Item[], from: number, dir: 1 | -1): number {
  const n = items.length;
  for (let i = 1; i <= n; i++) { const at = (((from + dir * i) % n) + n) % n; if (!items[at].disabled) return at; }
  return from;
}
