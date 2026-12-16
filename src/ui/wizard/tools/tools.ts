// The Tools wizard as data. No canvas card draws these settings, so every step is a plain fields stage. Credentials (keys, tokens, headers) are never listed.
import { helpId } from '../../../lib/help';
import type { Stop } from '../../../lib/tour';
import type { Step, Wizard } from '../../../lib/wizard';

const step = (id: string, title: string, fields: string[], note?: string): Step => ({ id, title, fields, stage: 'fields', help: fields.map(helpId), note });

const HISTORY = ['clipboard_history', 'clipboard_max_items', 'clipboard_max_text_chars', 'clipboard_expiry_hours', 'clipboard_expiry_minutes', 'clipboard_sensitive_expiry_minutes'];
const PANEL = ['clipboard_view', 'clipboard_grid_columns', 'clipboard_grid_rows', 'clipboard_preview_lines', 'clipboard_panel_extra_height_dp', 'clipboard_show_numbers', 'clipboard_time_label', 'clipboard_line_spacing', 'clipboard_text_only', 'clipboard_search'];
const CLOUD = ['anthropic', 'openai', 'gemini', 'deepseek', 'xai'].map(p => `ai_${p}_model`).concat('ai_compatible_model', 'ai_compatible_url');
const LOCAL = ['ai_ollama_model', 'ai_ollama_url', 'ai_lm_studio_model', 'ai_lm_studio_url'];
const PROMPTS = ['continue', 'explain', 'fix_grammar', 'improve', 'rewrite', 'summarize', 'translate'].map(p => `ai_prompt_${p}`).concat('ai_translate_to');
const TRANSLATE = ['translate_engine', 'translate_target_lang', 'translate_manual', 'translate_live_delay_ms', 'translate_small_panel', 'translate_type_into_field', 'translate_word_at_caret', 'translate_hint_replaces', 'translate_clear_on_insert', 'translate_downloaded_first', 'translate_only_downloaded'];
const SERVER = ['translate_server_url', 'translate_server_model'];

const TOUR: Stop[] = [
  { card: 'settings', steps: ['history', 'panel'], text: 'Open the Tools group and look for the clipboard settings.' },
  { card: 'settings', steps: ['provider', 'cloud', 'local'], text: 'Open the Tools group and look for the AI provider and model settings.' },
  { card: 'settings', steps: ['prompts'], text: 'Open the Tools group and look for the AI prompt settings.' },
  { card: 'settings', steps: ['translate', 'server'], text: 'Open the Tools group and look for the translate settings.' },
];

export const TOOLS: Wizard = {
  id: 'tools', title: 'Tools',
  goals: [
    { id: 'clipboard', text: 'Set up clipboard history', steps: ['history', 'panel'] },
    { id: 'provider', text: 'Choose an AI provider and model', steps: ['provider', 'cloud', 'local'] },
    { id: 'prompts', text: 'Change the AI prompts', steps: ['prompts'] },
    { id: 'translate', text: 'Set up translate', steps: ['translate', 'server'] },
  ],
  steps: [
    step('history', 'Clipboard history', HISTORY),
    step('panel', 'Clipboard panel', PANEL),
    step('provider', 'AI provider', ['ai_provider', 'ai_max_tokens'], 'Provider keys are never shown here. Add them from the settings list.'),
    step('cloud', 'Cloud models', CLOUD),
    step('local', 'Local models', LOCAL),
    step('prompts', 'AI prompts', PROMPTS),
    step('translate', 'Translate', TRANSLATE),
    step('server', 'Translate server', SERVER, 'The server key is never shown here. Add it from the settings list.'),
  ],
  tour: TOUR,
};
