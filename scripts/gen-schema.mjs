// file: scripts/gen-schema.mjs
// Builds src/schema/settings.catalog.json and src/schema/theme.fields.json from the keyboard source.
// Usage: node scripts/gen-schema.mjs <path to a sparse checkout of goldstar-ti/wmkeyboard>
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const labels = JSON.parse(readFileSync(new URL('labels.json', import.meta.url), 'utf8'));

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
  [/^(contrast|color_vision|screen_reader|key_(corner|font|label|outlines)|dynamic_color|legacy_font|custom_(bengali_)?font|custom_script_font|full_width_bars|hide_composing|panel_motion|show_all_popup)/, 'Look', 'appearance'],
  [/^(custom_themes)/, 'Look', 'themes'],
  [/^(custom_(arrow|number|symbol|buttons)|bar_order|top_row|hide_system|field_button|full_bleed|panel_(height|layouts|over|tool)|level_show)/, 'Layout', 'rows'],
  [/^(enabled_modes|keyboard_modes|input_mode|manual_mode|semantic_mode)/, 'Layout', 'modes'],
  [/^(show_globe|swap_comma|other_languages|picker_hidden|secondary_languages|full_width_space|os_language|switcher|native_letters|rtl|reverse_toolbar)/, 'Layout', 'languages'],
  [/^(alternates|back_|edge_swipe|forward_delete|letter_swipe|layer_drag|modifier_drag|key_debounce|morse|address_bar|web_backspace|adapt_to_taps|alternate_picks)/, 'Feel', 'keypress'],
  [/^(pp_|pin_|spd_|flashlight|fiat|hijri|unit_convert|built_in_file|brave|tavily|telegram|hf_token|copy_cut)/, 'Tools', 'tools'],
  [/^frequent_backup/, 'Data', 'backup'],
  [/^(typing_stats|confirm_metered|verify_checksums)/, 'Data', 'statistics'],
  [/^(add_words|use_system|expand_user|ask_before|block_offensive|carry_word|context_|continue_lists|corrections_|default_wordlist|fit_more|grammar|hug_punctuation|inline_|lm_|neural|no_letter|number_prediction|offer_near|open_folds|phrase_|raw_|recapitalize|recent_word|register_|remember_|rest_|retype|semantic_tag|shortcuts_while|show_suggestions|skip_typed|slip_|synonym|system_smart|wrap_selection)/, 'Text', 'typing'],
];
const SECTIONS = { ai: 'AI', clip: 'Clipboard', clipboard: 'Clipboard', voice: 'Voice', whisper: 'Voice', toolbar: 'Toolbar', toolbox: 'Toolbar', tool: 'Toolbar', tools: 'Toolbar', disabled: 'Toolbar', floating: 'Floating button', summon: 'Floating button', gallery: 'Gallery', photo: 'Gallery', camera: 'Gallery', notes: 'Notes', todo: 'Notes', calendar: 'Notes', contact: 'Notes', kde: 'KDE Connect', ha: 'Home Assistant', send: 'Share', share: 'Share', translate: 'Translate', deepl: 'Translate', handwriting: 'Handwriting', ocr: 'Handwriting', lookup: 'Search', search: 'Search', wiki: 'Search', media: 'Media', music: 'Media', spd: 'Speed test', pp: 'Passphrase', pw: 'Passphrase', password: 'Passphrase', pin: 'Passphrase', otp: 'Passphrase', qr: 'Utilities', currency: 'Utilities', weather: 'Utilities', calc: 'Utilities', compass: 'Utilities', moon: 'Utilities', crypto: 'Utilities', doc: 'Utilities', files: 'Utilities', paperless: 'Utilities', brave: 'Search', tavily: 'Search', hf: 'AI', telegram: 'Share', built: 'Utilities', copy: 'Utilities', fiat: 'Utilities', hijri: 'Utilities', unit: 'Utilities', flashlight: 'Utilities' };
const A11Y = /contrast|color_vision|reduce_motion|large_(text|font|key)|magnifier|braille|talkback|screen_reader/;
const seen = new Map();
for (const f of walk(join(src, 'core/settings/src/main')))
  for (const [, t, k] of readFileSync(f, 'utf8').matchAll(/\b(boolean|int|long|float|string|stringSet)PreferencesKey\("([a-z0-9_]+)"\)/g)) seen.set(k, t);
const catalog = [...seen].sort().map(([k, t]) => { const r = RULES.find(([re]) => re.test(k)); const w = k.split('_')[0]; return { k, t, g: r?.[1] ?? 'Other', p: r?.[2] ?? '', s: SECTIONS[w] ?? w[0].toUpperCase() + w.slice(1), ...(labels[k] && { l: labels[k] }), ...(A11Y.test(k) && { a11y: true }) }; });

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
