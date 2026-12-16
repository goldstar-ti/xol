import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json', KEY = 'sk-ant-test-0000';
const panel = (p: Page) => p.locator('.xo-help-panel');
const timing = (p: Page) => p.locator('section[data-card="timing"]');
const readout = (p: Page, label: string) => timing(p).locator('.wb-lane').filter({ has: p.locator('label', { hasText: new RegExp(`^${label}$`) }) }).locator('.xo-val');
const undo = (p: Page) => p.getByRole('button', { name: 'Undo', exact: true });

const sse = (events: [string, object][]) => events.map(([type, d]) => `event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`).join('');
const start = (id: string) => ['message_start', { message: { id, type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1 } } }] as [string, object];
const done = (reason: string) => [['message_delta', { delta: { stop_reason: reason, stop_sequence: null }, usage: { output_tokens: 20 } }], ['message_stop', {}]] as [string, object][];
const call = (id: string, name: string, input: object) => sse([start(`msg_${id}`),
  ['content_block_start', { index: 0, content_block: { type: 'tool_use', id: `toolu_${id}`, name, input: {} } }],
  ['content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(input) } }],
  ['content_block_stop', { index: 0 }], ...done('tool_use')]);
const say = (id: string, t: string) => sse([start(`msg_${id}`), ['content_block_start', { index: 0, content_block: { type: 'text', text: '' } }],
  ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: t } }], ['content_block_stop', { index: 0 }], ...done('end_turn')]);
const PROPOSE = call('p', 'propose_changes', { changes: [
  { field: 'long_press_delay', value: 800, why: 'Slower holds stop accidental long presses.' },
  { field: 'multitap_timeout_ms', value: 1500, why: 'More time between taps.' },
  { field: 'key_debounce_ms', value: 9000, why: 'Ignore fast repeats.' }] });

// Every call to the API is answered here. No request leaves the browser, and the key is a fake.
async function open(page: Page) {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://api.anthropic.com/**', async route => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const { messages } = route.request().postDataJSON(), first = messages.filter((m: any) => typeof m.content === 'string').at(-1).content, last = messages.at(-1);
    const result = Array.isArray(last.content) && last.content[0]?.type === 'tool_result';
    const body = first.startsWith('Change') ? (result ? say('a', 'I listed three changes. Nothing changes until you apply them.') : PROPOSE)
      : result ? say('b', 'The Timing card shows it.') : call('s', 'show_me', { field: 'long_press_delay' });
    await route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'text/event-stream' }, body });
  });
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(timing(page)).toBeVisible();
  await page.keyboard.press('a');
  await panel(page).getByLabel('Anthropic API key').fill(KEY);
  await panel(page).getByRole('button', { name: 'Save key' }).click();
  return errors;
}
const ask = async (page: Page, q: string) => { await panel(page).getByLabel('Your question').fill(q); await panel(page).getByRole('button', { name: 'Send', exact: true }).click(); };

test('ask: a proposed change list previews, applies as one undo step, and show_me spotlights the card', async ({ page }) => {
  const errors = await open(page);
  await expect(panel(page).locator('.xo-help-title')).toHaveText('Ask');
  const before = [await readout(page, 'Long press').textContent(), await readout(page, 'Multitap').textContent()];
  await ask(page, 'Change my long press to 800 and the multitap to 1500.');
  await expect(panel(page).getByText('Proposed changes. Nothing changes until you apply the ticked ones.')).toBeVisible();
  const rows = panel(page).locator('.xo-ask-changes > li');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(2)).toHaveAttribute('data-bad', '');
  await expect(rows.nth(2)).toContainText('Use a value from 0 to 500.');
  await expect(rows.nth(2).getByRole('checkbox')).toBeDisabled();
  await expect(rows.nth(0).getByRole('checkbox')).toBeChecked();

  await panel(page).getByRole('button', { name: 'Preview' }).click();
  await expect(readout(page, 'Long press')).toHaveText('800 ms');
  await expect(readout(page, 'Multitap')).toHaveText('1500 ms');
  await expect(undo(page)).toBeDisabled();
  await rows.nth(1).getByRole('checkbox').uncheck();
  await expect(readout(page, 'Multitap')).toHaveText(before[1]!);
  await expect(readout(page, 'Long press')).toHaveText('800 ms');
  await rows.nth(1).getByRole('checkbox').check();
  await panel(page).getByRole('button', { name: 'Preview' }).click();
  await expect(readout(page, 'Long press')).toHaveText(before[0]!);
  await expect(undo(page)).toBeDisabled();

  await panel(page).getByRole('button', { name: 'Apply the ticked changes' }).click();
  await expect(panel(page).getByText('Applied. Press Ctrl Z to undo.')).toBeVisible();
  await expect(readout(page, 'Long press')).toHaveText('800 ms');
  await expect(readout(page, 'Multitap')).toHaveText('1500 ms');
  await undo(page).click();
  await expect(readout(page, 'Long press')).toHaveText(before[0]!);
  await expect(readout(page, 'Multitap')).toHaveText(before[1]!);
  await expect(undo(page)).toBeDisabled();

  await ask(page, 'Where is the long press delay?');
  await panel(page).getByRole('button', { name: 'Show me Press and hold delay' }).click();
  await expect(timing(page).locator('[data-showme]').first()).toBeAttached();
  await expect(panel(page).getByRole('button', { name: 'Show the highest' })).toBeVisible();
  await panel(page).getByRole('button', { name: 'Stop showing' }).click();
  await expect(page.locator('[data-showme]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
