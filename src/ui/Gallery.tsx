// file: src/ui/Gallery.tsx
// One of every Workbench primitive, shown at `?gallery`. The audit fails when a wb- class has no element here.
import { useState } from 'react';
import { Icon } from './Icon';
import { Handle, Head, IconBtn, Row, Seg, Tag } from './wb';

export default function Gallery() {
  const [mode, setMode] = useState('Long press');
  const [ms, setMs] = useState(300);
  const [on, setOn] = useState(true);
  const at = `${Math.min(100, Math.max(0, ms / 10))}%`;
  return <main className="xo-gallery" data-gallery>
    <section className="wb-card" aria-label="Controls">
      <header className="wb-card-bar">
        <span><Icon id="grip-icon" /></span><h2>Controls</h2><span>one of each</span>
        <IconBtn bare icon="pin" label="Pin Controls" /><IconBtn bare icon="eye-off" label="Hide Controls" />
      </header>
      <Head title="Buttons" note="icons need a tooltip"><Tag>3</Tag></Head>
      <Row label="Actions"><IconBtn icon="undo" label="Undo" /><IconBtn icon="reset" label="Reset" /><button className="wb-btn" aria-pressed={on} onClick={() => setOn(!on)}>Pressed</button><button className="wb-btn wb-btn-primary">Save backup</button><button className="wb-btn" disabled>Disabled</button></Row>
      <Row label="Mode" set><Seg label="Mode" options={['Long press', 'Multitap']} value={mode} onChange={setMode} /></Row>
      <Head title="Fields" />
      <Row label="Output"><input className="wb-input" aria-label="Output" placeholder="Default" /></Row>
      <Row label="Width" set><IconBtn bare icon="narrower" label="Decrease Width" /><input className="wb-step" aria-label="Width" defaultValue="1" /><IconBtn bare icon="wider" label="Increase Width" /></Row>
      <Row label="Sticky"><input className="wb-toggle" type="checkbox" aria-label="Sticky" defaultChecked /></Row>
      <Row label="Colour"><span className="wb-swatch" style={{ background: 'var(--wb-accent)' }} /><span>#7fffd4</span></Row>
      <Row label="Border"><span className="wb-swatch-unset" /><span>Default</span></Row>
      <Row label="Learn more"><button className="wb-help" aria-label="Help for Learn more">?</button></Row>
    </section>
    <section className="wb-card" aria-label="Timing">
      <header className="wb-card-bar"><span><Icon id="grip-icon" /></span><h2>Timing</h2><span>1 delay</span></header>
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
