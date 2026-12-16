import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await page.getByRole('button', { name: /^Sample \d+ layers?$/ }).click();
  await expect(page.locator('section.xo-widget').first()).toBeVisible();
}

test('the AI provider step says provider keys are never shown', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Wizards/ }).click();
  await page.getByRole('button', { name: 'Start Tools' }).click();
  const wiz = page.getByRole('dialog', { name: 'Tools' });
  await wiz.getByRole('button', { name: 'Choose an AI provider and model' }).click();
  await expect(wiz.getByText('Provider keys are never shown here.')).toHaveCount(1);
});

test('sets up clipboard history, shows no credential field and undoes it', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page);
  await page.getByRole('button', { name: /^Wizards/ }).click();
  await page.getByRole('button', { name: 'Start Tools' }).click();
  const wiz = page.getByRole('dialog', { name: 'Tools' });
  await wiz.getByRole('button', { name: 'Set up clipboard history' }).click();
  const box = wiz.getByRole('spinbutton', { name: 'Clipboard max items' }).last();
  await box.fill('50'); await box.blur();
  await expect(box).toHaveValue('50');
  const names = await wiz.locator('input[type="text"], input:not([type]), textarea').evaluateAll(els => els.map(e => `${e.getAttribute('name') ?? ''} ${e.getAttribute('aria-label') ?? ''}`));
  for (const n of names) expect(n).not.toMatch(/key|token|secret|password|auth|headers/i);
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
