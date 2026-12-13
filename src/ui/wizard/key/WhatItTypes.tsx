import { STARTS } from './setupKey';
import { KeyFields, NoKey, useTarget } from './useTarget';

export function WhatItTypes() {
  const { key, look, patch } = useTarget();
  if (!key) return <NoKey />;
  const face = (title: string, text: string | null, typed: string | null) => <div className="xo-wiz-face">
    <h4>{title}</h4><span className="wb-key" style={look}>{text}</span><span className="wb-note">Types: {typed ?? '(not set)'}</span></div>;
  return <>
    <div className="xo-wiz-big"><div className="xo-wiz-faces">{face('Not shifted', key.label, key.output)}{face('Shifted', key.shiftLabel, key.shiftText)}</div></div>
    <div className="xo-cluster" role="group" aria-label="Starting points">{STARTS.map(x =>
      <button key={x.name} className="wb-btn" onClick={() => patch(x.set(key))}>Start from {x.name}</button>)}</div>
    <KeyFields names={['label', 'output', 'shiftLabel', 'shiftText']} />
  </>;
}
