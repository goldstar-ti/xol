// The five state keys in the theme's colours. Select one, then its face, letter or edge to open that colour.
import { useState } from 'react';
import { css, hex } from '../../lib/colour';
import { usePreview } from '../../lib/preview';
import type { Field as F, Theme } from '../../lib/types';
import { Field } from '../Field';

type State = { id: string; name: string; glyph: string; face: string; letter: string; edge: string };
export const STATES: State[] = [
  { id: 'key', name: 'Key', glyph: 'a', face: 'keyBackground', letter: 'keyText', edge: 'keyBorderColor' },
  { id: 'modifier', name: 'Modifier', glyph: '⇧', face: 'modifierKeyBackground', letter: 'modifierKeyText', edge: 'keyBorderColor' },
  { id: 'enter', name: 'Enter', glyph: '↵', face: 'enterKeyBackground', letter: 'enterKeyText', edge: 'keyBorderColor' },
  { id: 'pressed', name: 'Pressed', glyph: 'a', face: 'pressedKeyBackground', letter: 'pressedKeyText', edge: 'keyBorderColor' },
  { id: 'popup', name: 'Popup', glyph: '@', face: 'popupBackground', letter: 'popupText', edge: 'popupBorderColor' },
];
export const FIELDS = [...new Set(STATES.flatMap(s => [s.face, s.letter, s.edge]))].map(k => `theme.${k}`);
const PARTS = [['face', 'Face'], ['letter', 'Letter'], ['edge', 'Edge']] as const;

// The face and letter colours of a state, with the key's own colours standing in for an unset one.
export const look = (t: Theme | undefined, s: State) => ({ '--key-bg': css(t?.[s.face] ?? t?.keyBackground, 'var(--wb-hud)'), '--key-fg': css(t?.[s.letter] ?? t?.keyText, 'var(--wb-panel)') }) as React.CSSProperties;

export function KeyStates() {
  const p = usePreview(), t = p.theme, [id, pick] = useState('key'), [part, open] = useState<(typeof PARTS)[number][0]>('face'), s = STATES.find(x => x.id === id)!;
  if (!t) return <p className="ng-empty">Open a theme, or a backup that contains one, to set key colours.</p>;
  const k = s[part], f: F = { k, t: 'colour', g: 'Keys', nullable: true }, v = t[k] as number | null | undefined;
  return <div className="xo-pane">
    <div className="xo-states">{STATES.map(x =>
      <div key={x.id}><button className="wb-key xo-state" aria-label={`${x.name} colours`} aria-pressed={x.id === id} style={look(t, x)} onClick={() => pick(x.id)}>{x.glyph}</button>{x.name}</div>)}</div>
    <div className="xo-parts" role="group" aria-label={`${s.name} colours`}>
      <b>{s.name}</b>
      {PARTS.map(([n, name]) => { const c = t[s[n]] as number | null | undefined; return <button key={n} className="xo-part" aria-pressed={n === part} onClick={() => open(n)}>
        <span>{name}</span><i className="wb-swatch" style={{ background: css(c) }} /><code>{c == null ? 'Default' : hex(c)}</code></button>; })}
    </div>
    <Field row f={f} value={v} onChange={x => p.put(`theme.${k}`, x)} />
  </div>;
}
