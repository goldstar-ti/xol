// Packages: settings and models chosen to go together. Each says what it is for, what it changes and why, and what it leaves alone.
// Figures come from WM Keyboard's own source: its model lists, and the tests its authors ran.
import { num } from './core/doc';
import type { Doc } from './core/types';
import { val } from './find';

/** `least` only ever raises a number, so a keyboard you have already made bigger stays that way. */
export type Set = { k: string; v: string | number | boolean; why: string; least?: true; off?: true;
  /** v is names to have in a list WM Keyboard keeps as one line, whose own list is `own`. */ add?: true; own?: string;
  /** What the line says, where a setting has no row or its stored word says little. */ n?: string; to?: string };
/** where: runs on the phone, or online. need: what only you can do first. */
export type Get = { id: string; n: string; mb: number; why: string; where: 'phone' | 'online'; at: string; need?: string; off?: true };
export type Part = { t: string; icon: string; about: string; sets?: Set[]; gets?: Get[]; /** Has the box for your own words. */ words?: true };
export type Pack = { id: string; n: string; icon: string; line: string; net: string; parts: Part[]; not: [string, string][]; jobs: [string, string][] };

const FINGERS: Part = { t: 'Room for big fingers', icon: 'letters', about: 'Works offline', sets: [
  { k: 'mistype_tolerance', v: 130, least: true, why: 'A tap well inside the next key still counts as a slip. WM Keyboard suggests more than 100 for big fingers.' },
  { k: 'autopilot_strength', v: 8, least: true, why: 'The letter you’re likely to want next reaches further over its neighbour.' },
  { k: 'smart_hit_detection', v: true, why: 'What makes likely letters easier to hit.' },
  { k: 'adapt_to_taps', v: true, why: 'Learns where your taps really land on each key.' },
  { k: 'extend_edge_keys', v: true, why: 'Blank space at a row’s end, and under the bottom row, types the nearest key.' },
  { k: 'key_height', v: 54, least: true, why: 'Taller keys. The keyboard grows by about 6 dp a row.' },
  { k: 'number_row_corrections', v: true, why: 'Fixes a digit you hit while reaching for the top row.' },
  { k: 'key_popup', v: true, why: 'Shows the letter above your finger, where you can see it.' },
] };
const CORRECT: Part = { t: 'Correct words', icon: 'text', about: 'Works offline', sets: [
  { k: 'autocorrect', v: true, why: 'Everything else here builds on it.' },
  { k: 'neural_context', v: true, why: 'Reads the whole sentence to pick the right word.' },
  { k: 'autocorrect_learned_gate', v: true, why: 'Weighs every clue before it changes a word.' },
  { k: 'autocorrect_spacebar_preview', v: true, why: 'The spacebar shows the word that space will put in, before you press it.' },
  { k: 'context_revision', v: true, why: 'Looks back at the last word once the next one shows what you meant.' },
  { k: 'autocorrect_whole_phrases', v: true, why: 'Untangles a phrase with its spaces missed.' },
  { k: 'offer_near_miss_corrections', v: true, why: 'Offers a close call as a chip, so the choice is yours.' },
  { k: 'undo_correction_chip', v: true, why: 'One tap puts your own word back.' },
  { k: 'undo_chip_obviousness', v: 0.8, least: true, why: 'Shows that chip more often.' },
  { k: 'learn_from_corrections', v: true, why: 'Typos you fix by hand teach it.' },
  { k: 'smart_punctuation', v: true, why: 'The full stop key turns into ? or ! when the sentence is heading there. Needs its model, below.' },
] };
const GET = {
  context: { id: 'context', n: 'Larger sentence model', mb: 17, why: 'Guesses the next word right first time a little more often than the 11 MB one, 21.4% against 20.3%.', where: 'phone', at: 'typing/corrections?setting=typing_neural_context_title' },
  swipe: { id: 'swipe', n: 'FUTO swipe typing', mb: 4, why: 'Got 96% of 5,000 test swipes right first time. The built-in one got 80%.', where: 'phone', at: 'typing/gestures/glide?setting=typing_glide_engine_title', need: 'Read its licence and accept it' },
  marks: { id: 'marks', n: 'Smart punctuation, large', mb: 10, why: 'Works out which mark the sentence is heading for.', where: 'phone', at: 'typing/writing?setting=typing_smart_punctuation_title' },
  whisper: { id: 'whisper', n: 'Whisper Small', mb: 264, why: 'The backup on the phone, and WM Keyboard’s own pick. It also finishes a phrase you had already spoken when the internet dropped.', where: 'phone', at: 'provider/voice/whisper' },
  turbo: { id: 'turbo', n: 'Whisper Turbo', mb: 574, why: 'More accurate, but each phrase takes several seconds.', where: 'phone', at: 'provider/voice/whisper' },
  parakeet: { id: 'parakeet', n: 'Parakeet Ultra', mb: 719, why: 'Shows the words as you speak, with punctuation. One of the most accurate for its size. Add it as a voice engine and put it first.', where: 'phone', at: 'provider/voice/parakeet' },
  base: { id: 'base', n: 'Whisper Base', mb: 82, why: 'Quick and light. Fine for short messages.', where: 'phone', at: 'provider/voice/whisper' },
  points: { id: 'points', n: 'Dictation punctuation, English', mb: 8, why: 'Adds full stops, commas and capitals when dictation comes back as bare words. It changes no word.', where: 'phone', at: 'voice?setting=voice_punctuation_choice_title' },
  gemma: { id: 'gemma', n: 'Gemma 4 E4B', mb: 3660, why: 'The best writer in the phone list, and it can read pictures.', where: 'phone', at: 'provider/ai/on_device_ai', need: 'A phone with 8 GB of memory or more' },
  trans: { id: 'trans', n: 'Languages for Translate', mb: 30, why: 'About 30 MB each. Sinhala isn’t among them.', where: 'phone', at: 'tool/TRANSLATE?setting=tooldetail_translate_engine_title' },
  nllb: { id: 'nllb', n: 'Sinhala without the internet', mb: 630, why: 'Takes over when the internet drops. NLLB is the one translator here that knows Sinhala and runs on the phone. Each sentence takes seconds, and it needs about 1 GB of memory while Translate is open.', where: 'phone', at: 'tool/TRANSLATE?setting=tooldetail_translate_engine_title', need: 'Its licence allows non-commercial use only, and is yours to accept' },
  gemini: { id: 'gemini', n: 'Gemini dictation, free tier', mb: 0, why: 'About 300 phrases a day. Paste your own key from Google AI Studio into this row, then move the row to the top of the voice list.', where: 'online', at: 'provider/voice/gemini_transcribe', need: 'On the free tier Google may use what you say to improve its products' },
  compact: { id: 'compact', n: 'Compact QWERTY', mb: 0, why: 'Two letters share a key, so keys are twice as wide, and the keyboard works out which one you meant. In WM Keyboard’s own test the right word went in 97.8% of the time. Add it under your language and switch to it when you like.', where: 'phone', at: 'languages', need: 'It takes some getting used to' },
} satisfies Record<string, Get>;
const opt = (g: Get): Get => ({ ...g, off: true });
const TRY: Part = { t: 'Worth a try', icon: 'rows', about: 'A different keyboard', gets: [opt(GET.compact)] };

const SINHALA: Part = { t: 'English to Sinhala', icon: '_lang', about: 'One tap from the toolbar', sets: [
  { k: 'translate_target_lang', v: 'si', n: 'Translate into', to: 'Sinhala', why: 'Type English and Sinhala comes out. It works out the English by itself.' },
  { k: 'toolbar_tools', v: 'TRANSLATE', add: true, own: 'EMOJI,CLIPBOARD,SETTINGS', n: 'Translate on the toolbar', to: 'Added', why: 'One tap opens it, with your English above. Studio Keyboard also spells the Sinhala out in English letters below.' },
] };
const ONLINE: Set = { k: 'translate_engine', v: 'ONLINE', n: 'Where translation comes from', to: 'Online', why: 'Google Translate, which needs no key. The text you translate goes to Google.' };
const VOICE: Set[] = [
  { k: 'voice_ai_tidy', v: false, why: 'Studio Keyboard then types what you said, word for word. Turn it on and AI takes out the ums and rewords.' },
  { k: 'voice_punctuate', v: true, why: 'Full stops, commas and capitals still go in.' },
  { k: 'voice_bias_personal_words', v: true, why: 'Sends the names and words you type with each phrase, so they’re heard as you spell them.' },
  { k: 'voice_engine_picker', v: true, why: 'A button on the voice panel swaps the engine and its model, so you can try each on your own voice.' },
];
const NOAI: Part = { t: 'AI writing stays off', icon: '_x', about: 'Turn it on by hand any time', sets: [
  { k: 'disabled_tools', v: 'AI,AI_REPLY', add: true, own: '', n: 'AI writing and AI reply tools', to: 'Off', why: 'Takes out the tools that write, rewrite and summarise, and Ask AI on selected text. Everything, on Home, turns them back on.' },
  { k: 'ai_strip_suggest', v: false, why: 'Keeps the suggestion strip to the phone’s own words.' },
], gets: [opt(GET.gemma)] };
const TOOLS: Part = { t: 'Every tool on, to go through', icon: 'toolbox', about: 'Everything, on Home, switches them off', sets: [
  { k: 'disabled_tools', v: '', n: 'All 108 tools', to: 'On', why: 'Each has a button to try. Switch off the ones you don’t want on the Everything screen.' },
  { k: 'ai_strip_suggest', v: false, why: 'Keeps the suggestion strip to the phone’s own words, and your typing stays here.' },
], gets: [opt(GET.gemma)] };

export const PACKS: Pack[] = [
  { id: 'best', n: 'Best', icon: '_looks', line: 'The strongest model for typing, swiping, dictation and English to Sinhala, with every tool on to try.', net: 'If the internet drops, dictation and translation switch to the phone. Studio Keyboard also does it at Gemini’s free limit. Typing never needs the internet.',
    jobs: [['Typing', 'Phone, larger model'], ['Swipes', 'Phone, FUTO'], ['Dictation', 'Gemini, then Whisper'], ['Translate', 'English to Sinhala'], ['Tools', 'All on']],
    parts: [FINGERS, CORRECT,
      { t: 'Models for typing', icon: 'ai', about: 'On the phone', gets: [GET.context, GET.swipe, GET.marks] },
      { ...SINHALA, sets: [...SINHALA.sets!, ONLINE], gets: [GET.nllb] },
      { t: 'Dictation, to try', icon: 'voice', about: 'Word for word', words: true, sets: [...VOICE,
        { k: 'offline_fallback', v: true, why: 'The phone takes over when Gemini can’t be reached. In Studio Keyboard, also at its free limit.' },
        { k: 'power_saving_drop_on_device_models', v: false, why: 'Keeps that backup ready in battery saver too.' },
      ], gets: [GET.gemini, GET.whisper, GET.points, opt(GET.turbo), opt(GET.parakeet)] }, TOOLS, TRY],
    not: [['Eager fixes', 'They catch more, and they turn names and slang into other words.'], ['Trying the next service', 'It would send your words to one you didn’t pick.']] },
  { id: 'touch', n: 'Big fingers', icon: 'letters', line: 'Only the touch and correction settings. Nearly all of it works straight away.', net: 'It never needs the internet once the three small models are in.',
    jobs: [['Typing', 'Phone, larger model'], ['Swipes', 'Phone, FUTO'], ['Dictation', 'As you have it'], ['Translate', 'As you have it'], ['AI writing', 'As you have it']],
    parts: [FINGERS, CORRECT, { t: 'Models to download', icon: 'ai', about: 'On the phone', gets: [GET.context, GET.swipe, GET.marks] }, TRY], not: [['Eager fixes', 'They catch more, and they turn names and slang into other words.']] },
  { id: 'phone', n: 'Phone only', icon: 'privacy', line: 'The best that runs on the phone. Your words stay on it.', net: 'Works the same with or without the internet.',
    jobs: [['Typing', 'Phone, larger model'], ['Swipes', 'Phone, FUTO'], ['Dictation', 'Phone, Parakeet'], ['Translate', 'Phone, slower'], ['AI writing', 'Off']],
    parts: [FINGERS, CORRECT, { ...SINHALA, sets: [...SINHALA.sets!, { ...ONLINE, v: 'ON_DEVICE', to: 'This phone', why: 'Nothing you translate leaves it.' }], gets: [GET.nllb, opt(GET.trans)] },
      { t: 'Dictation, to try', icon: 'voice', about: 'Word for word', words: true, sets: [...VOICE, { k: 'voice_system_on_device', v: true, why: 'Android’s own dictation stays on the phone too.' }, { k: 'power_saving_drop_on_device_models', v: false, why: 'Keeps the models ready in battery saver.' }], gets: [GET.parakeet, opt(GET.whisper)] },
      { t: 'Models for typing', icon: 'ai', about: 'On the phone', gets: [GET.context, GET.swipe, GET.marks] }, NOAI],
    not: [['Your online services', 'They stay in the list. Pick the phone’s model for dictation.']] },
  { id: 'light', n: 'Light', icon: 'battery', line: 'Good typing with little battery, memory or waiting.', net: 'Typing and short dictation work offline.',
    jobs: [['Typing', 'Phone, standard model'], ['Swipes', 'Phone, FUTO'], ['Dictation', 'Phone, Whisper Base'], ['Translate', 'As you have it'], ['AI writing', 'As you have it']],
    parts: [FINGERS, CORRECT, { t: 'Go easy on the battery', icon: 'battery', about: 'Small savings', sets: [{ k: 'power_saving_drop_warm_models', v: true, why: 'Lets go of models 15 seconds after the keyboard hides.' }, { k: 'power_saving_drop_on_device_models', v: true, why: 'Rests them in battery saver.' }] },
      { t: 'Models to download', icon: 'ai', about: 'On the phone', gets: [GET.swipe, GET.base] }], not: [['The larger models', 'They cost battery and memory each time they load.']] },
];

const names = (v: unknown) => String(v ?? '').split(',').filter(Boolean);
/** What a line would do now: nothing when it's already so, or already further along. */
export const now = (d: Doc, s: Set): unknown => { const v = val(d, s.k); return s.add ? v ?? s.own : v === undefined && typeof s.v === 'number' ? num(d, s.k) : v; };
export const already = (d: Doc, s: Set) => { const v = now(d, s); return s.add ? names(s.v).every(x => names(v).includes(x)) : s.least ? typeof v === 'number' && v >= (s.v as number) : v === s.v; };
/** What goes into the setting: a list keeps what it had. */
export const next = (d: Doc, s: Set) => (s.add ? [...names(now(d, s)), ...names(s.v).filter(x => !names(now(d, s)).includes(x))].join(',') : s.v);
/** The words you want dictation to listen for, as WM Keyboard keeps them: one line, with commas. */
export const WORDS = 'voice_bias_words';
export const wordsOf = (t: string) => t.split(/[,\n]/).map(x => x.trim()).filter(Boolean);
export const size = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${mb} MB`);
