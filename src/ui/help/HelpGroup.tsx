// The Help group in the top bar: hover help, the manual, the wizards and the help settings.
import { useState, type ReactNode } from 'react';
import { useHelp } from '../../lib/helpstate';
import { hooks } from '../../lib/shortcuts';
import { Icon } from '../Icon';
import { HelpSettings } from './HelpSettings';

type Tool = (label: string, id: string, run: () => void, disabled?: boolean, pressed?: boolean) => ReactNode;

export function HelpGroup({ tool, hasDoc }: { tool: Tool; hasDoc: boolean }) {
  const { hover, setHover } = useHelp(), [settings, setSettings] = useState(false);
  return <div className="xo-helpgroup" role="group" aria-label="Help">
    {tool('Hover help (h)', 'hover-help', () => setHover(!hover), false, hover)}
    <a className="wb-icon" href="https://wmkeyboard.pages.dev/" target="_blank" rel="noreferrer" aria-label="Open the manual in a new tab"><Icon id="documentation-icon" /></a>
    {tool('Wizards (w)', 'wizard', () => hooks.wizards(), !hasDoc)}
    {tool('Help settings', 'help-settings', () => setSettings(true))}
    <HelpSettings open={settings} onClose={() => setSettings(false)} />
  </div>;
}
