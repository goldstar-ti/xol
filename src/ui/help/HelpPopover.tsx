// Rich help beside a control: the generated entry, or one built from the app's own text when none has been written. Reads the same HelpEntry the manual uses.
import { useEffect, useState } from 'react';
import { toApp } from '../../lib/display';
import { findEntry, type Found } from '../../lib/helpfallback';
import type { Rect } from '../../lib/helpplace';
import { HelpEntry } from './HelpEntry';
import { Floating } from './HelpTip';

const MAX_VIEW = 0.7;

export function HelpPopover({ id, anchor }: { id: string; anchor: Rect }) {
  const [found, setFound] = useState<Found | 'failed'>();
  useEffect(() => { let live = true; findEntry(id).then(f => live && setFound(f), () => live && setFound('failed')); return () => { live = false; }; }, [id]);
  return <Floating key={typeof found === 'object' ? found.entry.id : String(found)} role="region" aria-label="Help" className="xo-help-pop" anchor={anchor} maxH={toApp(innerHeight) * MAX_VIEW}>
    {!found && <p>Loading help.</p>}
    {found === 'failed' && <p>Help could not load. Check your connection, then hover the control again.</p>}
    {typeof found === 'object' && <>
      {found.fallback && <p className="xo-help-note">No help has been written for this yet, so this is built from the app's own text.</p>}
      <HelpEntry entry={found.entry} />
    </>}
  </Floating>;
}
