// Template keys to drag onto the keyboard. The drop lands at the insertion marker.
import { TEMPLATES, type Template } from '../schema/key.fields';

type Props = { onDrag(t: Template | null): void; onAdd(t: Template): void };

export function Palette({ onDrag, onAdd }: Props) {
  return <div className="xo-cluster" role="group" aria-label="Key templates">
    {TEMPLATES.map(t => <button key={t.id} draggable className="ng-btn ng-btn-quiet ng-btn-sm" title={`Drag ${t.name.toLowerCase()} onto the keyboard, or select it to add it after the selected key`}
      onDragStart={e => { e.dataTransfer.setData('text/plain', t.id); e.dataTransfer.effectAllowed = 'copy'; onDrag(t); }} onDragEnd={() => onDrag(null)} onClick={() => onAdd(t)}>{t.name}</button>)}
  </div>;
}
