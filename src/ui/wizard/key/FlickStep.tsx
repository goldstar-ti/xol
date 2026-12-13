import { KeyStage } from './KeyStage';
import { KeyFields } from './useTarget';

export const FlickStep = () => <>
  <KeyStage parts={['flick']} />
  <KeyFields names={['flickShift', 'flickActions', 'flickReturn', 'flickScale', 'flickInsetDp']} />
</>;
