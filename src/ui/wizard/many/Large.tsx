// One key opened large inside the grid step: the Set up a key steps for that key, in the same wizard run and the same undo group.
import { useState } from 'react';
import { useStore } from '../../../lib/store';
import { ActionStep } from '../key/ActionStep';
import { FlickStep } from '../key/FlickStep';
import { LookStep } from '../key/LookStep';
import { PressKinds } from '../key/PressKinds';
import { WhatItTypes } from '../key/WhatItTypes';
import { useMany } from './useMany';

const PARTS = [['What it types', WhatItTypes], ['Long press', PressKinds], ['Flicks', FlickStep], ['Action', ActionStep], ['Look', LookStep]] as const;

export function Large() {
  const [n, setN] = useState(0), Part = PARTS[n][1];
  const close = () => { const { saved } = useMany.getState(); useStore.getState().set({ sel: saved }); useMany.setState({ open: null }); };
  return <section className="xo-wiz-step" aria-label="Key open large">
    <div className="xo-cluster"><button className="wb-btn" onClick={close}>Back to the grid</button>
      <div className="xo-cluster" role="group" aria-label="Part of the key">{PARTS.map(([t], i) => <button key={t} className="wb-btn" aria-pressed={i === n} onClick={() => setN(i)}>{t}</button>)}</div></div>
    <Part />
  </section>;
}
