import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, file: string) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(file);
  await expect(page.getByRole('button', { name: /^Wizards/ })).toBeVisible();
}

test('builds a high contrast theme from a theme file and undoes it in one step', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page, 'fixtures/public/mini.wmtheme.json');
  await page.getByRole('button', { name: /^Wizards/ }).click();
  await page.getByRole('button', { name: 'Start Build a theme' }).click();
  const wiz = page.getByRole('dialog', { name: 'Build a theme' });
  await wiz.getByRole('button', { name: 'Start from a colour' }).click();
  await wiz.getByRole('button', { name: 'Start from High contrast' }).click();
  const panel = wiz.getByRole('region', { name: 'Contrast' });
  await expect(panel.locator('li')).toHaveCount(5);
  await expect(panel.locator('li[data-verdict="poor"]')).toHaveCount(0);
  await expect(panel.getByText('Good for all labels')).toHaveCount(5);
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Finish' }).click();
  const offer = page.getByRole('dialog').filter({ hasText: 'Show me where these live?' });
  await offer.getByRole('button', { name: 'Cancel' }).click();
  await expect(wiz).toBeHidden();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeEnabled();
  await page.keyboard.press('Control+z');
  await expect(undo).toBeDisabled();
  expect(errors).toEqual([]);
});

test('says why the wizard cannot start when the file has no theme', async ({ page }) => {
  await open(page, 'fixtures/public/mini.wmlayouts.json');
  await page.getByRole('button', { name: /^Wizards/ }).click();
  await expect(page.getByRole('button', { name: 'Start Build a theme' })).toBeDisabled();
  await expect(page.getByText('Open a theme file or a backup with a theme to build a theme.')).toBeVisible();
});
