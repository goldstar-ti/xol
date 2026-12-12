// Stickers on the keys. Click one to select it, then drag its lime dots to move, scale and turn it.
import { useState } from 'react';
import { addDecal, byteSize, decalKey, decalsOf, MAX_DECALS, removeDecal, sizeText, toUrl, type Decal } from '../../lib/assets';
import { cur, useStore } from '../../lib/store';
import { ARROWS, Handle } from '../wb';
import { Board, px, UNSURE } from './kit';
import { clampDecal, scaleBy } from './mapping';
import { Bar, Num, Pick, useTurn } from './themekit';

export const FIELDS = ['theme.decals'];
export const GRID = { w: 528, h: 206 }, SPIN = 26, CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
const pc = (v: number) => `${v * 100}%`;

export function Decals() {
  const s = useStore(), { theme: t, ti } = cur(s), ds = decalsOf(t), [at, pick] = useState(0), i = Math.min(at, ds.length - 1), d: Decal | undefined = ds[i];
  const upd = (patch: (d: Decal) => Partial<Decal>) => s.edit(doc => { const x = doc.themes[ti].decals[i]; if (x) Object.assign(x, clampDecal({ ...x, ...patch(x) })); });
  const turn = useTurn(d?.rotationDeg ?? 0, rotationDeg => upd(() => ({ rotationDeg })), (d?.scale ?? 0) * GRID.w / 2 + SPIN);
  const add = (b64: string) => s.edit(doc => { if (addDecal(doc.themes[ti], b64)) pick(ds.length); });
  const m = (key?: boolean) => key ? 5 : 1;
  const move = (dx: number, dy: number, k?: boolean) => upd(x => ({ x: x.x + dx * m(k) / GRID.w, y: x.y + dy * m(k) / GRID.h }));
  const nudge = (e: React.KeyboardEvent, j: number) => { const a = ARROWS[e.key]; if (!a || j !== i) return; e.preventDefault(); s.beginDrag(); move(...a, true); s.endDrag(); };
  return <div className="xo-tw xo-s-decals">
    <div className="xo-d-grid" style={{ width: px(GRID.w), height: px(GRID.h) }}>
      <Board at={{ inset: 0 }} rows={[11, 10, 9, 5]} />
      {ds.map((x, j) => <button key={x.id} className="xo-decal" aria-label={`Sticker ${j + 1}. Press the arrow keys to move it.`} aria-pressed={j === i} onFocus={() => pick(j)} onClick={() => pick(j)} onKeyDown={e => nudge(e, j)}
        style={{ left: pc(x.x), top: pc(x.y), width: pc(x.scale), opacity: x.opacity, transform: `translate(-50%, -50%) rotate(${x.rotationDeg}deg)` }}>
        <img alt="" src={toUrl(t?.assets[decalKey(x.id)] ?? '')} /></button>)}
      {!d && <p className="xo-d-empty">No stickers yet. Choose Add sticker to place a picture on the keys.</p>}
      {d && <div className="xo-dsel" style={{ left: pc(d.x), top: pc(d.y), width: pc(d.scale), aspectRatio: '1' }}>
        <div className="xo-dturn" style={{ transform: `rotate(${d.rotationDeg}deg)` }}>
          <span className="xo-dstem" style={{ height: px(SPIN) }} />
          {CORNERS.map(([sx, sy]) => <span key={`${sx}${sy}`} className="xo-spot" style={{ left: sx < 0 ? 0 : '100%', top: sy < 0 ? 0 : '100%' }}>
            <Handle label="Decal scale" onDrag={(dx, dy, k) => upd(x => ({ scale: x.scale + scaleBy(dx * m(k), dy * m(k), sx, sy, x.rotationDeg, GRID.w) }))} />
          </span>)}
          <span className="xo-spot" style={{ left: '50%', top: px(-SPIN) }}><Handle label="Decal rotation" onDrag={turn.drag} onEnd={turn.end} /></span>
          <span className="xo-spot" style={{ left: '50%', top: '50%' }}>
            <Handle label="Decal position" onDrag={move} /></span>
        </div>
        <span className="xo-ttag xo-d-scale"><Num label="Decal scale" hint={UNSURE} value={d.scale} show={`scale ${d.scale}`} on={r => Number.isFinite(+r) && upd(() => ({ scale: +r }))} /></span>
        <span className="xo-ttag xo-d-spin"><Num label="Decal rotation" hint={UNSURE} value={d.rotationDeg} show={`${d.rotationDeg}°`} on={r => Number.isFinite(+r) && upd(() => ({ rotationDeg: +r }))} /></span>
        <span className="xo-ttag xo-d-pos"><Num label="Decal position" hint={UNSURE} value={`${d.x}, ${d.y}`} show={`${d.x.toFixed(2)}, ${d.y.toFixed(2)}`}
          on={r => { const [a, b] = r.split(/[ ,]+/).map(Number); if (Number.isFinite(a) && Number.isFinite(b)) upd(() => ({ x: a, y: b })); }} /></span>
      </div>}
    </div>
    <div className="xo-d-foot">
      {d && <><span className="xo-tlabel">Opacity</span><Bar label="Decal opacity" hint={UNSURE} v={d.opacity} min={0} max={1} step={0.01} w={150} on={opacity => upd(() => ({ opacity }))} />
        <span className="xo-tvalue">{Math.round(d.opacity * 100)}%</span><span className="xo-note">Image {sizeText(byteSize(t?.assets[decalKey(d.id)]))}</span></>}
      <span className="xo-grow" /><span className="xo-note">{ds.length} of {MAX_DECALS}</span>
      <span className="wb-seg">
        {d && <button onClick={() => s.edit(doc => removeDecal(doc.themes[ti], d.id))}>Remove sticker</button>}
        <Pick label="Add sticker" onPick={add} disabled={ds.length >= MAX_DECALS} hint={ds.length >= MAX_DECALS ? `The phone draws ${MAX_DECALS} stickers at most. Remove one to add another.` : undefined}>Add sticker</Pick></span>
    </div>
  </div>;
}
