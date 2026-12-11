// file: scripts/make-fixtures.mjs
// Builds small, non-personal fixtures in fixtures/public from the real exports in fixtures/private.
// Only layout structure, one theme without images and a short allowlist of settings are copied.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const dir = 'fixtures/private', find = ext => { const f = readdirSync(dir).find(n => n.endsWith(ext)); if (!f) throw new Error(`Put a ${ext} export in ${dir}`); return JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')); };
const cfg = find('.wmconfig.json'), bundle = find('.wmlayouts.json');
const SAFE = ['key_gap_scale', 'number_row_height', 'toolbar_height', 'theme_mode', 'haptic_style', 'board_corners', 'modes_enabled'];

const layout = bundle.layouts.find(l => l.id === 'builtin_qwerty') ?? bundle.layouts[0];
const mini = { ...layout, id: 'custom_1', name: 'Sample', basedOn: null, layers: { letters: layout.layers.letters, symbols: layout.layers.symbols } };
const src = cfg.sections.themes[0], theme = { ...src, id: 'custom_2', name: 'Sample theme', assets: {}, decals: [], variants: [], basedOn: null, keyEffectImages: [] };
for (const k in theme) if (/Base64$|^backgroundImage(Landscape)?$|^backgroundPhoto/.test(k)) theme[k] = null;
const settings = Object.fromEntries(SAFE.filter(k => cfg.sections.settings[k]).map(k => [k, cfg.sections.settings[k]]));
settings.keyboard_theme_id = { type: 'string', value: theme.id };
settings.custom_layouts = { type: 'string', value: JSON.stringify([mini]) };
const { sections: _sections, ...env } = cfg, { layouts: _layouts, icons, ...benv } = bundle;

mkdirSync('fixtures/public', { recursive: true });
const out = (name, v) => { writeFileSync(`fixtures/public/${name}`, JSON.stringify(v)); console.log(name, JSON.stringify(v).length, 'bytes'); };
out('mini.wmconfig.json', { ...env, sections: { settings, themes: [theme], statistics: { totalChars: 0, big: 1.5 } } });   // statistics stands in for opaque sections
out('mini.wmlayouts.json', { ...benv, layouts: [mini], icons });
out('mini.wmtheme.json', theme);
