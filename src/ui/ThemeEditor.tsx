// file: src/ui/ThemeEditor.tsx
import fields from '../schema/theme.fields.json';
import { write } from '../lib/preview';
import { cur, useStore } from '../lib/store';
import type { Field as F } from '../lib/types';
import { useView } from '../lib/view';
import { Field } from './Field';
import { Keyboard } from './Keyboard';
import { Phone } from './Phone';

const ALL = fields as F[], GROUPS = [...new Set(ALL.map(f => f.g))];
const OVERRIDE: F[] = ['background', 'text', 'border'].map(k => ({ k, t: 'colour', g: 'Key', nullable: true }));
const Missing = () => <p className="wb-empty">Open a theme file or a backup that contains themes.</p>;

export function ThemePreview() {
  const s = useStore(), { layout, theme } = cur(s), layer = layout?.layers[s.layer], doc = s.doc;
  if (!doc || !theme) return <Missing />;
  return <>
    <div className="xo-cluster">
      <select className="wb-select" value={s.themeId} onChange={e => s.set({ themeId: e.target.value })}>{doc.themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
    </div>
    {layer && <Phone key={s.layoutId} layer={layer} theme={theme} settings={doc.settings}>{(m, zoom) => <Keyboard layer={layer} theme={theme} m={m} sel={s.sel} zoom={zoom} onSel={sel => s.set({ sel })} />}</Phone>}
  </>;
}

export function ThemePanel() {
  const s = useStore(), { layout, theme, ti } = cur(s), { group, set } = useView(), layer = layout?.layers[s.layer];
  if (!s.doc || !theme) return <Missing />;
  const labels = layer ? [...new Set(s.sel.map(a => { const [r, i] = a.split(':').map(Number); return (r < 0 ? layer.numberRow! : layer.rows[r])[i]?.label; }).filter(Boolean))] as string[] : [];
  return <>
    <div className="xo-cluster" role="group" aria-label="Theme groups">
      {GROUPS.map(g => <button key={g} className="wb-btn" aria-pressed={g === group} onClick={() => set({ group: g })}>{g}</button>)}
    </div>
    {!!labels.length && <><h2>Selected keys: {labels.join(' ')}</h2>
      {OVERRIDE.map(f => <Field key={f.k} f={f} value={theme.keyOverrides[labels[0]]?.[f.k]}
        onChange={v => s.edit(d => labels.forEach(l => write(d, `key.${f.k}`, v, { key: d.themes[ti].keyOverrides[l] ??= {} })))} />)}</>}
    <h2>{group}</h2>
    {ALL.filter(f => f.g === group).map(f => <Field key={f.k} f={f} help={`theme:${f.k}`} value={theme[f.k]} onChange={v => s.edit(d => write(d, `theme.${f.k}`, v, { theme: d.themes[ti] }))} />)}
  </>;
}
