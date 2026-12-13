import { KeyStage } from './KeyStage';
import { KeyFields } from './useTarget';

export const LookStep = () => <>
  <KeyStage parts={['hints']} />
  <KeyFields names={['labelScale', 'hintScale', 'hintShiftXDp', 'hintShiftYDp', 'labelShiftY', 'hint', 'hideHint', 'forceHint', 'icon', 'iconHint', 'iconBesideLabel']} />
</>;
