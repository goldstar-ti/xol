import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json', K = 'long_press_delay', MAX = '3000 ms';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const toggle = (p: Page) => settings(p).locator('.wb-row[data-help^="setting:"] input.wb-toggle').first();
const row = (p: Page) => settings(p).locator(`.wb-row[data-help="setting:${K}"]`);
const timing = (p: Page) => p.locator('section[data-card="timing"]');
const readout = (p: Page) => timing(p).locator('.wb-lane').filter({ has: p.locator('label', { hasText: /^Long press$/ }) }).locator('.xo-val');
const panel = (p: Page) => p.locator('.xo-help-panel');
const undo = (p: Page) => p.getByRole('button', { name: 'Undo', exact: true });

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.addInitScript(`localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, labelDelay: 0, richDelay: 0 }))})`);
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(toggle(page)).toBeAttached();
}

const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const start = async (page: Page) => { await panel(page).getByRole('button', { name: 'Show the highest' }).click(); await expect(readout(page)).toHaveText(MAX); };

test('Show me previews a value without touching the document, and Keep writes it in one undo step', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page);
  await timing(page).getByRole('button', { name: 'Hide Timing' }).click();
  await expect(timing(page)).toHaveCount(0);
  await settings(page).getByRole('searchbox', { name: 'Filter settings' }).fill(K);
  const box = row(page).locator('input[type="number"]'), old = await box.inputValue();
  await row(page).locator('label').click({ modifiers: ['Alt'] });
  await expect(page.locator('.xo-help-pop')).toBeVisible();

  await page.locator('.xo-help-pop').getByRole('button', { name: 'Show me', exact: true }).click();
  await expect(page.locator('.xo-help-pop')).toHaveCount(0);
  await expect(panel(page)).toHaveCount(1);
  await expect(timing(page)).toBeVisible();
  const marked = timing(page).locator('[data-showme]');
  await expect(marked.first()).toBeAttached();
  await expect.poll(async () => !overlap((await panel(page).boundingBox())!, (await marked.first().boundingBox())!)).toBe(true);

  await start(page);
  await expect(panel(page).getByRole('status')).toContainText('Showing the highest, 3000 ms, on the Timing card.');
  await expect(undo(page)).toBeDisabled();
  await expect(box).toHaveValue(old);

  await panel(page).getByRole('button', { name: 'Stop showing' }).click();
  await expect(timing(page)).toHaveCount(0);
  await page.getByRole('group', { name: 'Hidden widgets' }).getByRole('button', { name: /Timing/ }).click();
  await expect(readout(page)).not.toHaveText(MAX);
  await expect(page.locator('[data-showme]')).toHaveCount(0);

  await panel(page).getByRole('button', { name: 'Show me', exact: true }).click();
  await start(page);
  await panel(page).getByRole('button', { name: 'Close help window' }).click();
  await expect(readout(page)).not.toHaveText(MAX);
  await expect(page.locator('[data-showme]')).toHaveCount(0);

  await row(page).locator('label').click({ modifiers: ['Alt'] });
  await page.locator('.xo-help-pop').getByRole('button', { name: 'Show me', exact: true }).click();
  await start(page);
  await page.keyboard.press('Escape');
  await expect(readout(page)).not.toHaveText(MAX);
  await expect(panel(page)).toHaveCount(1);

  await panel(page).getByRole('button', { name: 'Show me', exact: true }).click();
  await start(page);
  await panel(page).getByRole('button', { name: 'Keep this value' }).click();
  await expect(readout(page)).toHaveText(MAX);
  await expect(page.locator('[data-showme]')).toHaveCount(0);
  await expect(undo(page)).toBeEnabled();
  await undo(page).click();
  await expect(readout(page)).not.toHaveText(MAX);
  await expect(box).toHaveValue(old);
  expect(errors).toEqual([]);
});
