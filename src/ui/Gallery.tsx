// file: src/ui/Gallery.tsx
// One of every Workbench primitive, shown at `?gallery`. The audit fails when a wb- class has no element here.
import { useState } from 'react';
import type { Field as F } from '../lib/types';
import { Field } from './Field';
import { Handle, Head, IconBtn, Row, Seg, Tag } from './wb';

const RADIUS: F = { k: 'keyCornerRadiusDp', t: 'int', g: 'Keys', nullable: true };

export default function Gallery() {
  const [mode, setMode] = useState('Long press');
  const [ms, setMs] = useState(300);
  const [on, setOn] = useState(true);
  const [radius, setRadius] = useState<number | null>(8);
  const at = `${Math.min(100, Math.max(0, ms / 10))}%`;
  return <main className="xo-gallery" data-gallery>
    <section className="wb-card" aria-label="Controls">
      <header className="wb-card-bar">
        <IconBtn bare icon="grip" label="Move Controls" /><h2>Controls</h2><span>one of each</span>
        <IconBtn bare icon="pin" label="Pin Controls" /><IconBtn bare icon="eye-off" label="Hide Controls" />
      </header>
      <Head title="Buttons" note="icons need a tooltip"><Tag>3</Tag></Head>
      <Row label="Actions"><IconBtn icon="undo" label="Undo" /><IconBtn icon="reset" label="Reset" /><button className="wb-btn" aria-pressed={on} onClick={() => setOn(!on)}>Pressed</button><button className="wb-btn wb-btn-primary">Save backup</button><button className="wb-btn" disabled>Disabled</button></Row>
      <Row label="Mode" set><Seg label="Mode" options={['Long press', 'Multitap']} value={mode} onChange={setMode} /></Row>
      <Head title="Fields" />
      <div className="wb-row wb-row-wide"><label>Output</label><div><input className="wb-input" aria-label="Output" placeholder="Default" /></div></div>
      <Row label="Opens a widget"><button className="wb-name">Corners</button><span className="wb-wmark" aria-hidden="true" /></Row>
      <div className="xo-cluster xo-inset">
        <input className="wb-text" aria-label="Filter" placeholder="Filter settings" />
        <select className="wb-select" aria-label="Case"><option>Sentence case</option><option>Title case</option></select>
        <button className="wb-btn wb-btn-danger">Delete layout</button>
      </div>
      <Row label="Radius" set={radius != null}><Field compact f={RADIUS} value={radius} onChange={setRadius} /></Row>
      <Row label="Sticky"><input className="wb-toggle" type="checkbox" aria-label="Sticky" defaultChecked /></Row>
      <Row label="Colour"><span className="wb-swatch" style={{ background: 'var(--wb-accent)' }} /><span>#7fffd4</span></Row>
      <Row label="Border"><span className="wb-swatch-unset" /><span>Default</span></Row>
      <Row label="Learn more"><button className="wb-help" aria-label="Help for Learn more">?</button></Row>
    </section>
    <section className="wb-card" aria-label="Timing">
      <header className="wb-card-bar"><IconBtn bare icon="grip" label="Move Timing" /><h2>Timing</h2><span>1 delay</span></header>
      <div className="wb-stage">
        <div className="wb-lane">
          <label>Long press</label>
          <div className="wb-track">
            <div className="wb-bar" style={{ left: 0, width: at }} />
            <Handle label="Long press" left={at} onDrag={dx => setMs(v => Math.min(1000, Math.max(0, v + dx * 3)))} />
          </div>
          <span className="wb-note">{ms} ms</span>
        </div>
        <button className="wb-key" aria-label="Test key" style={{ '--key-bg': '#303849', '--key-fg': '#e9e9ee' } as React.CSSProperties}>a</button>
      </div>
    </section>
  </main>;
}
