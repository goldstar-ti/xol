import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json', INTERNAL = 'advanced_open';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const row = (p: Page, k: string) => settings(p).locator(`.wb-row[data-help="setting:${k}"]`);
const toggle = (p: Page) => settings(p).locator('.wb-row[data-help^="setting:"] input.wb-toggle').first();
const pop = (p: Page) => p.locator('.xo-help-pop');
const filter = (p: Page, q: string) => settings(p).getByRole('searchbox', { name: 'Filter settings' }).fill(q);

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.addInitScript(`localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, labelDelay: 0, richDelay: 0 }))})`);
  await page.goto('./?helpsample');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(toggle(page)).toBeAttached();
}

// The sample ids that have no control in the app: give the first toggle the id, then Alt and click it.
async function helpFor(page: Page, id: string) {
  await toggle(page).evaluate((el, v) => el.closest('.wb-row')!.setAttribute('data-help', v), id);
  await toggle(page).click({ modifiers: ['Alt'] });
  await expect(pop(page)).toBeVisible();
}

test('a bounded number box has a scale under it and its row is no taller than a toggle row', async ({ page }) => {
  await open(page);
  const toggleRow = (await toggle(page).locator('xpath=ancestor::div[contains(@class,"wb-row")][1]').boundingBox())!;
  await filter(page, 'arrow_row_height');
  const r = row(page, 'arrow_row_height');
  await expect(r.locator('.xo-scale')).toHaveCount(1);
  const box = (await r.boundingBox())!, num = (await r.locator('input[type="number"]').boundingBox())!, scale = (await r.locator('.xo-scale').boundingBox())!;
  expect(box.height).toBeLessThanOrEqual(toggleRow.height);
  expect(scale.y + scale.height).toBeGreaterThan(num.y + num.height - 1);
});

test('help for a number shows the value guide against the value, and a related entry opens in the same popover', async ({ page }) => {
  await open(page);
  await filter(page, 'arrow_row_height');
  await row(page, 'arrow_row_height').locator('label').click({ modifiers: ['Alt'] });
  await expect(pop(page)).toBeVisible();
  await expect(pop(page).getByRole('heading', { level: 3 }).first()).toHaveText('Arrow row height');
  await expect(pop(page).locator('.xo-help-from, p:text-matches("^Default:")').first()).toBeVisible();
  const link = pop(page).locator('.xo-help-links button');
  await expect(link).not.toHaveText('setting:key_height');
  await link.click();
  await expect(pop(page).getByRole('heading', { level: 3 }).first()).not.toHaveText('Arrow row height');
});

test('a flagged entry from a newer app shows the version alert, the status mark, a QR code and a note button', async ({ page }) => {
  await open(page);
  await helpFor(page, 'setting:sample_haptics');
  await expect(pop(page).locator('.wb-alert', { hasText: 'your backup is from 0.6.8' })).toContainText('Update WM Keyboard on the phone');
  await expect(pop(page)).toContainText('Flagged by the checker');
  await pop(page).getByRole('button', { name: 'Show a QR code to open this on the phone' }).click();
  await expect(pop(page).locator('svg.xo-qr-code path')).toHaveCount(1);
  await expect(pop(page).locator('.xo-qr a')).toHaveAttribute('href', /^https:\/\/wmkeyboard\.pages\.dev\/open\/\?route=sample%2Fhaptics/);
  await pop(page).getByRole('button', { name: 'This did not help' }).click();
  await pop(page).getByRole('textbox', { name: 'What did not help' }).fill('The sample says nothing about the buzz length.');
  await pop(page).getByRole('button', { name: 'Save note' }).click();
  await expect(pop(page)).toContainText('Noted. Export the notes from the Help review card.');
  expect(await page.evaluate(() => localStorage['wmks.helpreview'])).toContain('The sample says nothing about the buzz length.');
});

test('internal settings stay hidden until the switch shows them', async ({ page }) => {
  await open(page);
  await filter(page, INTERNAL);
  await expect(row(page, INTERNAL)).toHaveCount(0);
  await settings(page).getByRole('button', { name: 'Show internal settings' }).click();
  await expect(row(page, INTERNAL)).toHaveCount(1);
});
