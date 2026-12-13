import { useState } from 'react';
import { KeyStage } from './KeyStage';
import { KeyFields, NoKey, useTarget } from './useTarget';

const KINDS = [
  { id: 'popup', name: 'Long press', text: 'Hold the key and a popup list of characters opens.' },
  { id: 'hold', name: 'Hold action', text: 'Hold the key to run one action, with no popup.' },
  { id: 'multitap', name: 'Multitap', text: 'Tap the key again and again to step through a list.' },
  { id: 'alternates', name: 'Alternates', text: 'A list of actions that sit with the key.' },
] as const;

export function PressKinds() {
  const { key } = useTarget(), [kind, setKind] = useState<(typeof KINDS)[number]['id']>('popup');
  if (!key) return <NoKey />;
  const used = (id: string) => id === 'popup' ? !!key.longPress?.length : id === 'hold' ? !!key.holdAction : id === 'multitap' ? !!key.multitap?.length : !!key.actionAlternates?.length;
  return <>
    <div className="xo-wiz-cards">{KINDS.map(k => <section key={k.id} className="xo-wiz-card" data-on={k.id === kind || undefined}>
      <h4>{k.name}</h4><p>{k.text}</p><span className="wb-note">{used(k.id) ? 'This key has one.' : 'This key has none.'}</span>
      <button className="wb-btn" aria-pressed={k.id === kind} onClick={() => setKind(k.id)}>Edit {k.name.toLowerCase()}</button></section>)}</div>
    {(kind === 'popup' || kind === 'multitap') && <KeyStage parts={['press']} />}
    {kind === 'hold' && <KeyFields names={['holdAction', 'holdAsLaidOut', 'repeatOnHold']} />}
    {kind === 'alternates' && <KeyFields names={['actionAlternates', 'actionAlternatesFirst', 'alternateColumns', 'actionAlternatesAt']} />}
  </>;
}
