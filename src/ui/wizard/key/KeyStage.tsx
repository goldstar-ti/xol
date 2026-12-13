// The target key drawn large, with the editors that belong to a step: hints, long press and flicks.
import { FlickPad } from '../../widgets/FlickPad';
import { Hints } from '../../widgets/Hints';
import { LongPress } from '../../widgets/LongPress';
import { NoKey, useTarget } from './useTarget';

export function KeyStage({ parts }: { parts: ('hints' | 'press' | 'flick')[] }) {
  const t = useTarget();
  if (!t.key) return <NoKey />;
  const keys = [t.key];
  return <div className="xo-wiz-big">
    {parts.includes('hints') && <Hints keys={keys} look={t.look} shift={t.shift} />}
    {parts.includes('press') && <LongPress keys={keys} look={t.look} set={(f, list) => t.patch({ [f]: list })} />}
    {parts.includes('flick') && <FlickPad keys={keys} look={t.look} merge={t.merge} />}
  </div>;
}
