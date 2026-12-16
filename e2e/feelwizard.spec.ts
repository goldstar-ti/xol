import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await page.getByRole('button', { name: /^Sample \d+ layers?$/ }).click();
  await expect(page.locator('section.xo-widget').first()).toBeVisible();
}

test('sets a patient long press from a starting point and undoes it', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page);
  const canvas = page.locator('section.xo-widget[data-card="timing"]'), was = await canvas.innerText();
  await page.getByRole('button', { name: /^Wizards/ }).click();
  await page.getByRole('button', { name: 'Start Typing feel' }).click();
  const wiz = page.getByRole('dialog', { name: 'Typing feel' });
  await wiz.getByRole('button', { name: 'Fewer accidental long presses' }).click();
  await expect(wiz.locator('.xo-wiz-cardstage')).toBeVisible();
  await wiz.getByRole('button', { name: 'Start from Patient' }).click();
  await expect(wiz.getByRole('spinbutton', { name: 'Long press delay' }).last()).toHaveValue('500');
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Finish' }).click();
  const offer = page.getByRole('dialog').filter({ hasText: 'Show me where these live?' });
  await offer.getByRole('button', { name: 'Cancel' }).click();
  await expect(wiz).toBeHidden();
  await expect(canvas).toContainText('500');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Control+z');
  expect(await canvas.innerText()).toBe(was);
  expect(errors).toEqual([]);
});
