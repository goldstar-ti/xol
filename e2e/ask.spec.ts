import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json', KEY = 'sk-ant-test-0000', QUESTION = 'How do I turn on glide typing?', PAGE = 'accessibility/overview#typing-with-a-screen-reader';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const panel = (p: Page) => p.locator('.xo-help-panel');

const sse = (events: [string, object][]) => events.map(([type, d]) => `event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`).join('');
const start = (id: string, input: number) => ['message_start', { message: { id, type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: input, output_tokens: 1 } } }] as [string, object];
const done = (reason: string, out: number) => [['message_delta', { delta: { stop_reason: reason, stop_sequence: null }, usage: { output_tokens: out } }], ['message_stop', {}]] as [string, object][];
const CALL = sse([start('msg_1', 1000),
  ['content_block_start', { index: 0, content_block: { type: 'tool_use', id: 'toolu_1', name: 'search_manual', input: {} } }],
  ['content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: '{"query":"glide typing"}' } }],
  ['content_block_stop', { index: 0 }], ...done('tool_use', 30)]);
const ANSWER = sse([start('msg_2', 2000),
  ['content_block_start', { index: 0, content_block: { type: 'text', text: '' } }],
  ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'Glide typing is in the ' } }],
  ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: `[Accessibility overview](page:${PAGE}). Check the setting with 1 value.` } }],
  ['content_block_stop', { index: 0 }], ...done('end_turn', 200)]);

// Every call to the API is answered here. No request leaves the browser, and the key is a fake.
async function open(page: Page) {
  const errors: string[] = [], bodies: any[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://api.anthropic.com/**', async route => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = route.request().postDataJSON(); bodies.push(body);
    const last = body.messages[body.messages.length - 1];
    await route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'text/event-stream' }, body: Array.isArray(last.content) && last.content[0]?.type === 'tool_result' ? ANSWER : CALL });
  });
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(settings(page).locator('.wb-row[data-help^="setting:"]').first()).toBeAttached();
  return { errors, bodies };
}

test('ask: save a key, ask, follow the link, keep the thread, then forget the key', async ({ page }) => {
  const { errors, bodies } = await open(page);
  await page.keyboard.press('a');
  await expect(panel(page).getByText('Make a key only for XOL, in its own Console workspace with a spend limit.')).toBeVisible();
  await panel(page).getByLabel('Anthropic API key').fill(KEY);
  await panel(page).getByRole('button', { name: 'Save key' }).click();

  await panel(page).getByLabel('Your question').fill(QUESTION);
  await panel(page).getByRole('button', { name: 'Send', exact: true }).click();
  await expect(panel(page).getByText('Glide typing is in the')).toBeVisible();
  await expect(panel(page).getByText('Cost $0.02')).toBeVisible();
  expect(bodies.length).toBe(2);
  expect(bodies[1].messages.at(-1).content[0].type).toBe('tool_result');

  await panel(page).getByRole('button', { name: 'What was sent' }).click();
  const dialog = page.getByRole('dialog', { name: 'What was sent' });
  await expect(dialog).toContainText(QUESTION);
  await expect(dialog).toContainText('search_manual');
  await expect(dialog).not.toContainText(KEY);
  await dialog.getByRole('button', { name: 'Close' }).click();

  const read = () => page.evaluate(() => new Promise<string>(ok => {
    const r = (globalThis as any).indexedDB.open('xol', 1);
    r.onsuccess = () => { const q = r.result.transaction('s').objectStore('s').get('session'); q.onsuccess = () => ok(JSON.stringify(q.result ?? null)); };
  }));
  await expect.poll(read, { timeout: 10000 }).not.toBe('null');
  const saved = await read();
  expect(saved).not.toContain(KEY);
  expect(saved).not.toContain(QUESTION);

  await panel(page).getByRole('button', { name: 'Accessibility overview' }).click();
  await expect(panel(page).getByRole('searchbox', { name: 'Search the manual' })).toBeVisible();

  await page.reload();
  await expect(page.locator('input[type="file"]').first()).toBeAttached();
  await panel(page).getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(panel(page).getByRole('button', { name: new RegExp(QUESTION.slice(0, 20)) })).toBeVisible();
  await panel(page).getByRole('button', { name: new RegExp(QUESTION.slice(0, 20)) }).click();
  await expect(panel(page).getByText('Cost $0.02')).toBeVisible();


  await panel(page).getByText(/^Settings and spend/).click();
  await panel(page).getByRole('button', { name: 'Forget key' }).click();
  await expect(panel(page).getByLabel('Anthropic API key')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('wmks.askkey'))).toBeNull();
  expect(errors).toEqual([]);
});

test('ask: the Help group has an Ask button, and the panel offers an Ask tab', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Ask', exact: true }).first().click();
  await expect(panel(page).getByRole('button', { name: 'Ask', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await panel(page).getByRole('button', { name: 'Manual', exact: true }).click();
  await expect(panel(page).getByRole('searchbox', { name: 'Search the manual' })).toBeVisible();
});

test('the served page carries the content-security policy that allows only itself and api.anthropic.com', async ({ page }) => {
  await page.goto('./');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("connect-src 'self' https://api.anthropic.com");
  expect(csp).toContain("script-src 'self'");
});
