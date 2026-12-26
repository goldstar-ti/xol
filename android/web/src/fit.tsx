// How big this app draws itself. The bar sits above whatever screen you are on, so you judge the size on the real thing.
import { useEffect, useState } from 'react';
import { bridge } from './bridge';
import { Icon, Seg } from './bits';
import { Slide } from './settings';
import { FITS, LIMITS, setFit, ui, useUi } from './state';

const ROWS = [['text', 'Text size'], ['pad', 'Button padding'], ['gap', 'Spacing']] as const;
export function FitBar() {
  const { fit, tab } = useUi(), [n, setN] = useState(0), like = FITS.find(([, f]) => f.text === fit.text && f.pad === fit.pad && f.gap === fit.gap)?.[0] ?? '';
  // Settings you will see whole once this bar closes, counted on the screen itself.
  useEffect(() => { const t = window.setTimeout(() => { const l = document.querySelector('.find-tab .list')?.getBoundingClientRect(), more = document.querySelector<HTMLElement>('.fitbar')?.offsetHeight ?? 0; setN(l ? [...document.querySelectorAll('.find-tab .s')].filter(e => { const r = e.getBoundingClientRect(); return r.top >= l.top - 1 && r.bottom <= l.bottom + more + 1; }).length : 0); }, 80); return () => clearTimeout(t); }, [fit, tab]);
  return <section className="fitbar" aria-label="Size of this app">
    <div className="top"><Seg label="Density" value={like} onPick={v => { bridge.buzz(); const { text, pad, gap } = FITS.find(f => f[0] === v)![1]; setFit({ text, pad, gap }); }} items={FITS.map(([x]) => [x, x] as const)} /><button className="sq" aria-label="Done" onClick={() => ui().set({ fitting: false })}><Icon id="check" /></button></div>
    {ROWS.map(([k, name]) => <div key={k} className="one"><span>{name}</span><Slide name={name} value={fit[k]} range={[LIMITS[k][0], LIMITS[k][1], 1, '']} onChange={v => setFit({ [k]: v })} /><output>{fit[k]}</output></div>)}
    <div className="last"><span>Line of help</span><div className="onoff" role="group" aria-label="Line of help under each setting"><button aria-pressed={fit.help} onClick={() => setFit({ help: true })}>On</button><button aria-pressed={!fit.help} onClick={() => setFit({ help: false })}>Off</button></div>{tab === 'settings' && <b>{n === 1 ? '1 setting fits' : `${n} settings fit`} once closed</b>}</div>
  </section>;
}
