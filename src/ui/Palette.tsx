// Template keys to drag onto the keyboard, grouped by kind. The drop lands at the insertion marker.
import { Icon } from './Icon';
import { TEMPLATES, type Template } from '../schema/key.fields';

type Props = { onDrag(t: Template | null): void; onAdd(t: Template): void };

const GROUPS = [['letter', 'space'], ['shift', 'tab'], ['delete', 'enter'], ['emoji'], ['left', 'up', 'down', 'right'], ['spacer']];
const ICONS: Record<string, string> = { space: 'space', shift: 'shift', tab: 'tab', enter: 'enter' };
const TEXT: Record<string, string> = { delete: 'Del' };
const ARROWS = new Set(['left', 'up', 'down', 'right']);

export function Palette({ onDrag, onAdd }: Props) {
  const byId = new Map(TEMPLATES.map(t => [t.id, t]));
  const tile = (t: Template) => {
    const icon = ICONS[t.id];
    return <button key={t.id} draggable className="wb-btn" data-tip={`Drag ${t.name.toLowerCase()} onto the keyboard, or select it to add it after the selected key`} aria-label={t.name}
      onDragStart={e => { e.dataTransfer.setData('text/plain', t.id); e.dataTransfer.effectAllowed = 'copy'; onDrag(t); }} onDragEnd={() => onDrag(null)} onClick={() => onAdd(t)}>
      {icon ? <Icon id={`${icon}-icon`} /> : ARROWS.has(t.id) ? t.key.label : (TEXT[t.id] ?? t.name)}
    </button>;
  };
  const groups = GROUPS.map((ids, i) => <div className="xo-cluster" key={i}>{ids.map(id => tile(byId.get(id)!))}</div>);
  return <div className="xo-palette" role="group" aria-label="Key templates">
    {groups.flatMap((g, i) => i === 0 ? [g] : [<i key={`sep${i}`} className="xo-sep" aria-hidden="true" />, g])}
  </div>;
}
