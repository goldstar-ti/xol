// The Help group in the top bar: hover help, the manual, the Ask box, the wizards and the help settings.
import { useState, type ReactNode } from 'react';
import { useHelp } from '../../lib/helpstate';
import { openAsk } from '../../lib/askopen';
import { hooks } from '../../lib/shortcuts';
import { HelpSettings } from './HelpSettings';

type Tool = (label: string, id: string, run: () => void, disabled?: boolean, pressed?: boolean) => ReactNode;

export function HelpGroup({ tool, hasDoc }: { tool: Tool; hasDoc: boolean }) {
  const { hover, setHover } = useHelp(), [settings, setSettings] = useState(false);
  return <div className="xo-helpgroup" role="group" aria-label="Help">
    {tool('Hover help (h)', 'hover-help', () => setHover(!hover), false, hover)}
    {tool('Manual (g)', 'documentation', () => hooks.manual())}
    {tool('Ask (a)', 'ask', openAsk)}
    {tool('Wizards (w)', 'wizard', () => hooks.wizards(), !hasDoc)}
    {tool('Help settings', 'help-settings', () => setSettings(true))}
    <HelpSettings open={settings} onClose={() => setSettings(false)} />
  </div>;
}
