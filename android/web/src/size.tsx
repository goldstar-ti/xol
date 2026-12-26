import { Slider } from './bits';
import { num, RANGE, ROW, view } from './core/doc';
import { place, metrics } from './core/geom';
import { useStore } from './core/store';
import { barHeight } from './dock';
import { AllOf } from './home';
import { editTheme, layoutNow, put, themeNow } from './state';

// Each setting, and the theme field that wins over it when the theme sets one.
const LIST: [string, string?][] = [['key_height', 'keyHeightDp'], ['number_row_height', 'numberRowHeightDp'], ['bottom_padding'], ['key_gap_scale', 'keyGapScale'], ['font_scale'], ['hint_font_scale'], ['toolbar_height', 'toolbarHeightDp']];
const SCREEN = 1083;   // S26 Ultra: 3120 px at 2.88 px per dp
export function SizePanel({ width }: { width: number }) {
  const s = useStore(), d = s.doc!, t = themeNow(d, s.themeId), lo = layoutNow(d, s.layoutId), m = metrics(d.settings, t, width);
  const H = place(view(d, lo, s.layer).layer, m).H + barHeight(d, t) + num(d, 'bottom_padding'), part = H / SCREEN, own = d.themes.some(x => x.id === t.id);
  return <div className="panel two">
    <div className="cover"><div className="phone"><div style={{ height: `${part * 100}%`, background: 'var(--accent)' }}><b>{Math.round(part * 100)}%</b></div></div><p>{Math.round(H)} dp tall.<br />{Math.round(SCREEN - H)} dp left for the app.</p></div>
    <div>{LIST.map(([k, f]) => { const r = RANGE[k], fixed = f && typeof t[f] === 'number', v = fixed ? t[f!] : num(d, k);
      return <Slider key={k} name={ROW.get(k)?.n ?? k} min={r.min ?? 0} max={r.max ?? 100} step={r.step} unit={r.unit === 'x' ? '' : r.unit} fmt={r.unit === 'x' || k === 'key_gap_scale' ? x => `${Math.round(x * 100)}%` : undefined} value={v} note={fixed && !own ? 'Set by this theme' : undefined}
        onChange={x => fixed ? editTheme(y => { y[f!] = x; }) : put(k, ROW.get(k)!.t, x)} begin={s.beginDrag} end={s.endDrag} />; })}</div>
    <AllOf part="size" name="Every size option" />
  </div>;
}
