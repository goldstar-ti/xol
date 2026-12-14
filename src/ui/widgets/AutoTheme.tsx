// A day on one strip, midnight to midnight. Drag either edge to set when the day theme and the night theme take over.
import { helpId } from '../../lib/help';
import { css } from '../../lib/colour';
import { usePreview } from '../../lib/preview';
import { useStore } from '../../lib/store';
import type { Theme } from '../../lib/types';
import { Field } from '../Field';
import { Spot, useSlide } from './kit';
import { DAY, hhmm, parseTime, segments } from './mapping';
import { Num } from './themekit';

export const FIELDS = ['auto_theme_enabled', 'auto_theme_day_start', 'auto_theme_night_start', 'auto_theme_light_id', 'auto_theme_dark_id'];
const STRIP = 516, HOURS = Array.from({ length: 9 }, (_, i) => i * 3), KEYS_PER_PX = 25;
const pc = (m: number) => `${m / DAY * 100}%`;

function ThemePick({ f, label, themes }: { f: string; label: string; themes: Theme[] }) {
  const p = usePreview(), id: string = p.get(f).value ?? 'default', known = id === 'default' || themes.some(t => t.id === id);
  const pairs = [['default', 'Default theme'] as const, ...themes.map(t => [t.id, t.name] as const), ...(known ? [] : [[id, id] as const])];
  return <label className="xo-at-pick"><span>{label}</span>
    <span className="xo-at-sel"><Field compact name={label} f={{ k: f, t: 'enum', g: '', opts: [] }} pairs={pairs} value={id} onChange={v => p.put(f, v)} /></span></label>;
}

export function AutoTheme() {
  const p = usePreview(), themes = useStore(s => s.doc?.themes ?? []), k = DAY / STRIP;
  const day = useSlide('auto_theme_day_start', k), night = useSlide('auto_theme_night_start', k);
  const look = (id: string) => themes.find(t => t.id === p.get(id).value);
  const [lit, dark] = [look('auto_theme_light_id'), look('auto_theme_dark_id')];
  const time = (f: string, s: typeof day, name: string) => <span className="xo-ttag xo-at-tag" style={{ left: pc(s.shown) }}>
    <Num label={name} help={helpId(f)} value={hhmm(s.shown)} show={`${s.from === 'yours' ? '' : 'Default, '}${hhmm(s.shown)}`} on={raw => { const m = parseTime(raw); if (m != null) p.put(f, m); }} /></span>;
  return <div className="xo-tw xo-s-auto">
    <div className="xo-at-top">
      <span>Drag either edge. The strip is one day, midnight to midnight.</span>
      <label className="xo-at-on"><input className="wb-toggle" type="checkbox" checked={!!p.get('auto_theme_enabled').value} onChange={e => p.put('auto_theme_enabled', e.target.checked)} />Switch themes automatically</label>
    </div>
    <div className="xo-at-strip">
      {segments(day.shown, night.shown).map(s => {
        const th = s.day ? lit : dark, n = Math.max(1, Math.round((s.to - s.from) / DAY * STRIP / KEYS_PER_PX));
        return <div key={s.from} className="xo-at-seg" data-day={s.day} style={{ left: pc(s.from), width: pc(s.to - s.from), ...(th && { '--at-bg': css(th.boardBackground), '--at-key': css(th.keyBackground) }) } as React.CSSProperties}>
          {[0, 1, 2].map(r => <div key={r} className="xo-at-row">{Array.from({ length: n }, (_, i) => <span key={i} />)}</div>)}</div>;
      })}
      {time('auto_theme_day_start', day, 'Day starts at')}{time('auto_theme_night_start', night, 'Night starts at')}
      <span className="xo-at-tick" style={{ left: pc(day.shown) }} /><span className="xo-at-tick" style={{ left: pc(night.shown) }} />
      <Spot label="Day starts" at={[pc(day.shown), '50%']} a={day} /><Spot label="Night starts" at={[pc(night.shown), '50%']} a={night} />
      <div className="xo-at-hours" aria-hidden="true">{HOURS.map(h => <span key={h} data-end={h === 0 ? 0 : h === 24 ? 1 : 'mid'} style={{ left: `${h / 24 * 100}%` }}>{String(h).padStart(2, '0')}</span>)}</div>
    </div>
    <div className="xo-at-themes"><ThemePick f="auto_theme_light_id" label="Day theme" themes={themes} /><ThemePick f="auto_theme_dark_id" label="Night theme" themes={themes} /></div>
  </div>;
}
