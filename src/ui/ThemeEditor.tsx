// file: src/ui/ThemeEditor.tsx
import { useState } from 'react';
import fields from '../schema/theme.fields.json';
import { DEVICES, metrics } from '../lib/geom';
import { cur, useStore } from '../lib/store';
import type { Field as F } from '../lib/types';
import { BoardFrame, Canvas, Widget } from './Canvas';
import { Field } from './Field';
import { Keyboard } from './Keyboard';

const ALL = fields as F[], GROUPS = [...new Set(ALL.map(f => f.g))];
const OVERRIDE: F[] = ['background', 'text', 'border'].map(k => ({ k, t: 'colour', g: 'Key', nullable: true }));

export function ThemeEditor() {
  const s = useStore(), { layout, theme, ti } = cur(s), [group, setGroup] = useState('Keys');
  const layer = layout?.layers[s.layer];
  const doc = s.doc;
  if (!doc || !theme) return <p className="ng-empty">Open a theme file or a backup that contains themes.</p>;
  const labels = layer ? [...new Set(s.sel.map(a => { const [r, i] = a.split(':').map(Number); return (r < 0 ? layer.numberRow! : layer.rows[r])[i]?.label; }).filter(Boolean))] as string[] : [];

  const m = metrics(doc.settings, theme, DEVICES.portrait.W);

  return <Canvas id="themes">
    <Widget id="preview" title={theme.name} w={820} h={560} minW={360} minH={260}>{box => <>
      <div className="ng-toolbar">
        <select className="ng-select" value={s.themeId} onChange={e => s.set({ themeId: e.target.value })}>{doc.themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        {GROUPS.map(g => <button key={g} className={`ng-btn ng-btn-sm ${g === group ? 'ng-btn-primary' : 'ng-btn-quiet'}`} aria-pressed={g === group} onClick={() => setGroup(g)}>{g}</button>)}
      </div>
      {layer && <BoardFrame box={box} W={m.W}>{zoom => <Keyboard layer={layer} theme={theme} m={m} sel={s.sel} zoom={zoom} onSel={sel => s.set({ sel })} />}</BoardFrame>}
    </>}</Widget>
    <Widget id="panel" title="Properties" w={340} h={560} minW={260} minH={200}>{() => <>
      {!!labels.length && <><h2>Selected keys: {labels.join(' ')}</h2>
        {OVERRIDE.map(f => <Field key={f.k} f={f} value={theme.keyOverrides[labels[0]]?.[f.k]}
          onChange={v => s.edit(d => labels.forEach(l => ((d.themes[ti].keyOverrides[l] ??= {})[f.k] = v)))} />)}</>}
      <h2>{group}</h2>
      {ALL.filter(f => f.g === group).map(f => <Field key={f.k} f={f} value={theme[f.k]} onChange={v => s.edit(d => { d.themes[ti][f.k] = v; })} />)}
    </>}</Widget>
  </Canvas>;
}
