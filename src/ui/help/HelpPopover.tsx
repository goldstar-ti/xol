// Rich help beside a control: the generated entry, or one built from the app's own text when none has been written. Pinning, or dragging or resizing it, turns it into a panel where it stands.
import { toApp } from '../../lib/display';
import type { Rect } from '../../lib/helpplace';
import { useHelp } from '../../lib/helpstate';
import { IconBtn } from '../wb';
import { useTakeFocus } from './helpfocus';
import { Floating } from './HelpTip';
import { boxOf, HelpWindow, useFound } from './HelpWindow';

const MAX_VIEW = 0.7;

export function HelpPopover({ id, anchor }: { id: string; anchor: Rect }) {
  const found = useFound(id), { pin, show, open } = useHelp();
  useTakeFocus(found);
  return <Floating key={typeof found === 'object' ? found.entry.id : String(found)} className="xo-help-pop" anchor={anchor} maxH={toApp(innerHeight) * MAX_VIEW}>
    <HelpWindow found={found} onOpen={next => open && show({ ...open, id: next })} onDrop={b => pin(id, b)} onPin={b => pin(id, b)} bar={<>
      <IconBtn bare icon="pin" label="Pin help" onClick={e => pin(id, boxOf(e.currentTarget.closest('.xo-help-win')!))} />
      <IconBtn bare icon="close" label="Close help" onClick={() => show(null)} />
    </>} />
  </Floating>;
}
