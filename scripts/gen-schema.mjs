// file: scripts/gen-schema.mjs
// Builds src/schema/settings.catalog.json and src/schema/theme.fields.json from the keyboard source.
// Usage: node scripts/gen-schema.mjs <path to a sparse checkout of goldstar-ti/wmkeyboard>
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2], pkg = 'java/com/wasimaster/wmkeyboard/core';
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.kt') ? [join(d, e.name)] : []));

// ---- settings: every DataStore key and its type; group and manual page come from ordered prefix rules
const RULES = [ // [key pattern, group, manual page under /reference/settings/]
  [/^(keyboard_theme|theme|themes|auto_theme|follow_wallpaper)/, 'Look', 'themes'],
  [/^(font|emoji_font|bold|label|hint|shift_hints)/, 'Look', 'fonts'],
  [/^(icon|key_popup|popup|board|color|colored|high_contrast|reduce|large|magnifier|braille)/, 'Look', 'appearance'],
  [/^(key_height|key_gap|number_row|keyboard_(width|scale|alignment)|split|one_hand|side|landscape|portrait|full_height|extend_edge|bottom)/, 'Layout', 'layout'],
  [/^(active_layout|enabled_layout|recent_layout|custom_layout|layout|language|languages|subtype|script|hw|hardware)/, 'Layout', 'languages'],
  [/^(rows|symbol|symbols|arrow|numpad|toolbar_height|strip|persistent|mode|modes|per_app)/, 'Layout', 'rows'],
  [/^(haptic|key_sound|feedback|key_repeat|long|hold|double|multitap|timing)/, 'Feel', 'keypress'],
  [/^(gesture|flick|swipe|space|spacebar|backspace|delete|cursor|trackpad|volume|glide|shift|enter|globe|comma)/, 'Feel', 'typing'],
  [/^(auto|autocorrect|suggestion|suggestions|smart|next|word|learn|learned|punctuation|capital|capitals|recase|spell|spelling|mistype|typed|undo|redo|revert|curly|compound)/, 'Text', 'typing'],
  [/^(dictionary|lexicon|vocab|imported|custom_dict|pinyin|phonetic|cjk|kana|mozc|rime|chewing|jyutping|hanja|bengali|burmese|vi|tt|khipro|transliteration|conjunct|numeral)/, 'Text', 'dictionaries'],
  [/^(emoji|kaomoji|sticker|dynsticker|gif|giphy|klipy|snippet|snippets|text|fancy)/, 'Text', 'emoji'],
  [/^(floating|summon)/, 'Tools', 'floating-button'],
  [/^selection/, 'Tools', 'selection-actions'],
  [/^(share|send)/, 'Tools', 'share-sheet'],
  [/^(extensions|addon)/, 'Tools', 'extensions'],
  [/^(clipboard|clip|voice|whisper|ai|translate|deepl|toolbar|toolbox|tool|tools|disabled_tools|notes|todo|calendar|calc|currency|weather|gallery|photo|camera|qr|ocr|doc|handwriting|launcher|music|media|lookup|wiki|search|kde|ha|octopus|paperless|files|contact|compass|moon|crypto|otp|pw|password)/, 'Tools', 'tools'],
  [/^data_saver/, 'Data', 'data-saver'],
  [/^(privacy|incognito|secure|location|permission)/, 'Data', 'privacy'],
  [/^(backup|export|cloud|sync)/, 'Data', 'backup'],
  [/^(stats|statistics|status|power|network|offline|download|provider|settings|onboarding|advanced|app|invite|self|new)/, 'Data', 'about'],
];
const seen = new Map();
for (const f of walk(join(src, 'core/settings/src/main')))
  for (const [, t, k] of readFileSync(f, 'utf8').matchAll(/\b(boolean|int|long|float|string|stringSet)PreferencesKey\("([a-z0-9_]+)"\)/g)) seen.set(k, t);
const catalog = [...seen].sort().map(([k, t]) => { const r = RULES.find(([re]) => re.test(k)); return { k, t, g: r?.[1] ?? 'Other', p: r?.[2] ?? '' }; });

// ---- theme fields: the constructor of `data class ThemeSpec` gives every field's exact Kotlin type
const kt = readFileSync(join(src, `core/theme/src/main/${pkg}/theme/ThemeSpec.kt`), 'utf8');
const enums = Object.fromEntries([...kt.matchAll(/enum class (\w+)[^{]*\{([^}]*)\}/g)].map(([, n, b]) => [n, b.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').split(';')[0].match(/\b[A-Z][A-Z0-9_]+\b/g) ?? []]));
const body = kt.slice(kt.indexOf('data class ThemeSpec('));
const GROUPS = [[/^(board|background|navigationBar|followWallpaper|wallpaper|frost|decals)/, 'Board'], [/^(popup|menu)/, 'Popups'], [/^(tool|oneHanded)/, 'Toolbar'], [/^(chip|card|suggestion|secondary|primary|divider|emoji|clipboard)/, 'Suggestions'], [/^(keyEffect|animation|touchBloom|glideTrail|gestureTrail|sound)/, 'Effects'], [/^(font|scriptFont|bold|hintFont)/, 'Fonts'], [/^(key|modifier|enter|pressed|action|hint|honeycomb|accent|side|numberRow|textureSlices)/, 'Keys']];
const AS = { keyEffect: 'KeyEffectKind', keyEffectColor: 'KeyEffectColorMode', keyTextureScale: 'KeyTextureScale' };   // strings that hold an enum name
const fields = [];
for (const [, k, type, opt] of body.slice(0, body.search(/\n\)/)).matchAll(/^\s+(?:@\w+(?:\([^)]*\))?\s+)*val (\w+): ([\w<>, ]+?)(\?)?(?: =|,)/gm)) {
  const opts = enums[AS[k] ?? type];
  const t = opts ? 'enum' : { Long: 'colour', Float: 'float', Int: 'int', Boolean: 'bool', String: 'text' }[type] ?? 'json';
  if (['id', 'variants', 'assets', 'keyOverrides'].includes(k) || /Base64$/.test(k)) continue;      // edited by dedicated panels
  fields.push({ k, t, g: GROUPS.find(([re]) => re.test(k))?.[1] ?? 'Other', ...(opts && { opts }), ...(opt && { nullable: true }) });
}

mkdirSync('src/schema', { recursive: true });
writeFileSync('src/schema/settings.catalog.json', JSON.stringify(catalog));
writeFileSync('src/schema/theme.fields.json', JSON.stringify(fields));
const tally = a => Object.entries(a.reduce((m, x) => ((m[x.g] = (m[x.g] ?? 0) + 1), m), {})).map(([g, n]) => `${g} ${n}`).join(', ');
console.log(`settings: ${catalog.length} (${tally(catalog)})\ntheme fields: ${fields.length} (${tally(fields)})`);
