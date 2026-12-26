// Packages: settings and models chosen to go together. Each says what it is for, what it changes and why, and what it leaves alone.
// Figures come from WM Keyboard's own source: its model lists, and the tests its authors ran.
import { num, ROW } from './core/doc';
import type { Doc } from './core/types';
import { val } from './find';

/** `least` only ever raises a number, so a keyboard you have already made bigger stays that way. */
export type Set = { k: string; v: string | number | boolean; why: string; least?: true; off?: true };
/** where: runs on the phone, or online. need: what only you can do first. */
export type Get = { id: string; n: string; mb: number; why: string; where: 'phone' | 'online'; at: string; need?: string; off?: true };
export type Part = { t: string; icon: string; about: string; sets?: Set[]; gets?: Get[] };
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
  whisper: { id: 'whisper', n: 'Whisper Small', mb: 264, why: 'WM Keyboard’s own pick: the best accuracy that still runs well on a phone. It finishes a phrase you had already spoken when the internet dropped.', where: 'phone', at: 'provider/voice/whisper' },
  turbo: { id: 'turbo', n: 'Whisper Turbo', mb: 574, why: 'More accurate, but each phrase takes several seconds.', where: 'phone', at: 'provider/voice/whisper' },
  parakeet: { id: 'parakeet', n: 'Parakeet Ultra', mb: 719, why: 'Shows the words as you speak, with punctuation. One of the most accurate for its size. Add it as a voice engine and put it first.', where: 'phone', at: 'provider/voice/parakeet' },
  base: { id: 'base', n: 'Whisper Base', mb: 82, why: 'Quick and light. Fine for short messages.', where: 'phone', at: 'provider/voice/whisper' },
  gemma: { id: 'gemma', n: 'Gemma 4 E4B', mb: 3660, why: 'The best writer in the phone list, and it can read pictures.', where: 'phone', at: 'provider/ai/on_device_ai', need: 'A phone with 8 GB of memory or more' },
  small: { id: 'small', n: 'Qwen 3 0.6B', mb: 347, why: 'Small enough for quick fixes. Weak at long writing.', where: 'phone', at: 'provider/ai/on_device_ai' },
  trans: { id: 'trans', n: 'Languages for Translate', mb: 30, why: 'About 30 MB each. Pick only the ones you translate.', where: 'phone', at: 'tool/TRANSLATE?setting=tooldetail_translate_engine_title' },
  cloudai: { id: 'cloudai', n: 'An online AI service', mb: 0, why: 'Gemini, Claude, OpenAI and others. The best writing, reading and answers.', where: 'online', at: 'ai', need: 'Your own account with the service. It may charge you' },
  cloudvoice: { id: 'cloudvoice', n: 'An online dictation service', mb: 0, why: 'Gemini, on the same key as its AI, or Groq. Put it first in the list of voice engines.', where: 'online', at: 'voice', need: 'Your own account with the service. It may charge you' },
  compact: { id: 'compact', n: 'Compact QWERTY', mb: 0, why: 'Two letters share a key, so keys are twice as wide, and the keyboard works out which one you meant. In WM Keyboard’s own test the right word went in 97.8% of the time. Add it under your language and switch to it when you like.', where: 'phone', at: 'languages', need: 'It takes some getting used to' },
} satisfies Record<string, Get>;
const opt = (g: Get): Get => ({ ...g, off: true });
const TRY: Part = { t: 'Worth a try', icon: 'rows', about: 'A different keyboard', gets: [opt(GET.compact)] };

export const PACKS: Pack[] = [
  { id: 'best', n: 'Best', icon: '_looks', line: 'The strongest model for each job. Online first, with the phone ready to take over.', net: 'If the internet drops, typing carries on as normal, and dictation, AI and Translate switch to the phone.',
    jobs: [['Typing', 'Phone, larger model'], ['Swipes', 'Phone, FUTO'], ['Dictation', 'Online, then Whisper'], ['Writing', 'Online, then Gemma'], ['Translate', 'Online, then phone']],
    parts: [FINGERS, CORRECT,
      { t: 'When the internet drops', icon: 'data', about: 'The phone takes over', sets: [
        { k: 'offline_fallback', v: true, why: 'Dictation, AI and Translate use the model on your phone when a service doesn’t answer.' },
        { k: 'power_saving_drop_on_device_models', v: false, why: 'Keeps those models ready in battery saver too.' },
      ] },
      { t: 'Models to download', icon: 'ai', about: 'On the phone', gets: [GET.context, GET.swipe, GET.marks, GET.whisper, GET.gemma, opt(GET.turbo), opt(GET.trans)] },
      { t: 'Online services', icon: 'privacy', about: 'These receive the text or speech you give them', gets: [GET.cloudai, GET.cloudvoice] }, TRY],
    not: [['Eager fixes', 'They catch more, and they turn names and slang into other words.'], ['AI on the suggestion strip', 'It would send what you type to a service all day.'], ['Trying the next service', 'It would send your text to one you didn’t pick for that request.']] },
  { id: 'touch', n: 'Big fingers', icon: 'letters', line: 'Only the touch and correction settings. Nearly all of it works straight away.', net: 'It never needs the internet once the three small models are in.',
    jobs: [['Typing', 'Phone, larger model'], ['Swipes', 'Phone, FUTO'], ['Dictation', 'As you have it'], ['Writing', 'As you have it'], ['Translate', 'As you have it']],
    parts: [FINGERS, CORRECT, { t: 'Models to download', icon: 'ai', about: 'On the phone', gets: [GET.context, GET.swipe, GET.marks] }, TRY], not: [['Eager fixes', 'They catch more, and they turn names and slang into other words.']] },
  { id: 'phone', n: 'Phone only', icon: 'privacy', line: 'The best that runs on the phone. Your words stay on it.', net: 'Works the same with or without the internet.',
    jobs: [['Typing', 'Phone, larger model'], ['Swipes', 'Phone, FUTO'], ['Dictation', 'Phone, Parakeet'], ['Writing', 'Phone, Gemma'], ['Translate', 'Phone']],
    parts: [FINGERS, CORRECT, { t: 'Keep it on the phone', icon: 'privacy', about: 'Turns off what sends text out', sets: [
      { k: 'voice_system_on_device', v: true, why: 'Android’s own dictation stays on the phone too.' }, { k: 'ai_tool_web_search', v: false, why: 'The AI doesn’t search the web with your words.' }, { k: 'ai_tool_web_fetch', v: false, why: 'Or open web pages.' }, { k: 'ai_memory_cloud', v: false, why: 'Saved facts stay with the phone’s own model.' }, { k: 'power_saving_drop_on_device_models', v: false, why: 'Keeps the models ready in battery saver.' },
    ] }, { t: 'Models to download', icon: 'ai', about: 'On the phone', gets: [GET.context, GET.swipe, GET.marks, GET.parakeet, GET.gemma, GET.trans] }],
    not: [['Your online services', 'They stay in the list. Pick the phone’s model in AI, Dictation and Translate.']] },
  { id: 'light', n: 'Light', icon: 'battery', line: 'Good typing with little battery, memory or waiting.', net: 'Typing and short dictation work offline.',
    jobs: [['Typing', 'Phone, standard model'], ['Swipes', 'Phone, FUTO'], ['Dictation', 'Phone, Whisper Base'], ['Writing', 'Phone, small model'], ['Translate', 'As you have it']],
    parts: [FINGERS, CORRECT, { t: 'Go easy on the battery', icon: 'battery', about: 'Small savings', sets: [{ k: 'power_saving_drop_warm_models', v: true, why: 'Lets go of models 15 seconds after the keyboard hides.' }, { k: 'power_saving_drop_on_device_models', v: true, why: 'Rests them in battery saver.' }] },
      { t: 'Models to download', icon: 'ai', about: 'On the phone', gets: [GET.swipe, GET.base, opt(GET.small)] }], not: [['The larger models', 'They cost battery and memory each time they load.']] },
];

/** What a line would do now: nothing when it's already so, or already further along. */
export const now = (d: Doc, s: Set): unknown => { const v = val(d, s.k); return v === undefined && typeof s.v === 'number' ? num(d, s.k) : v; };
export const already = (d: Doc, s: Set) => { const v = now(d, s); return s.least ? typeof v === 'number' && v >= (s.v as number) : v === s.v; };
export const known = (s: Set) => ROW.has(s.k);
export const size = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${mb} MB`);
