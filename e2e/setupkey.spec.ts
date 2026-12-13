import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';
const card = (p: Page) => p.locator('section.xo-widget').filter({ has: p.getByRole('group', { name: 'Layers' }) });
const keys = (p: Page) => card(p).locator('.xo-board .xo-key');

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await page.getByRole('button', { name: /^Sample \d+ layers?$/ }).click();
  await card(page).getByRole('button', { name: 'Fit keyboard' }).click();
  await expect(keys(page).first()).toBeVisible();
}

test('changes a label on three keys in one wizard and undoes it', async ({ page }) => {
  await open(page);
  const was = await Promise.all([0, 1, 2].map(n => keys(page).nth(n).textContent()));
  await keys(page).first().click();
  await page.getByRole('button', { name: 'Set up this key' }).click();
  const wiz = page.getByRole('dialog', { name: 'Set up a key' });
  await wiz.getByRole('button', { name: 'Change what a key types' }).click();
  await wiz.getByRole('textbox', { name: 'Label', exact: true }).fill('Z');
  await wiz.getByRole('textbox', { name: 'Label', exact: true }).blur();
  await wiz.getByRole('textbox', { name: 'Shift label' }).fill('Y');
  await wiz.getByRole('textbox', { name: 'Shift label' }).blur();
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Keys I pick on the drawing' }).click();
  await wiz.locator('.xo-board .xo-key').nth(1).click();
  await wiz.locator('.xo-board .xo-key').nth(2).click();
  await expect(wiz.getByText('3 keys will change.')).toBeVisible();
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Finish' }).click();
  const offer = page.getByRole('dialog').filter({ hasText: 'Show me where these live?' });
  await offer.getByRole('button', { name: 'Cancel' }).click();
  await expect(wiz).toBeHidden();
  for (const n of [0, 1, 2]) await expect(keys(page).nth(n)).toContainText('Z');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  const undo = page.getByRole('button', { name: 'Undo' });
  await page.keyboard.press('Control+z');
  await expect(keys(page).nth(0)).toContainText('Z');
  for (const n of [1, 2]) await expect(keys(page).nth(n)).toHaveText(was[n]!);
  await page.keyboard.press('Control+z');
  for (const n of [0, 1, 2]) await expect(keys(page).nth(n)).toHaveText(was[n]!);
  await expect(undo).toBeDisabled();
});
