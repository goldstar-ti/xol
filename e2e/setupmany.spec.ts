import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';
const card = (p: Page) => p.locator('section.xo-widget').filter({ has: p.getByRole('group', { name: 'Layers' }) });
const keys = (p: Page) => card(p).locator('.xo-board .xo-key');
// Backspace, ?123 and globe: the mini fixture's only keys with no long-press list, so a pattern has them to fill.
const K = [27, 28, 30];

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await page.getByRole('button', { name: /^Sample \d+ layers?$/ }).click();
  await card(page).getByRole('button', { name: 'Fit keyboard' }).click();
  await expect(keys(page).first()).toBeVisible();
}

test('gives two of three keys a long-press list from a pattern and undoes it step by step', async ({ page }) => {
  await open(page);
  await keys(page).nth(K[0]).click();
  for (const n of K.slice(1)) await keys(page).nth(n).click({ modifiers: ['Control'] });
  await page.getByRole('button', { name: /^Wizards/ }).click();
  await page.getByRole('button', { name: 'Start Set up several keys' }).click();
  const wiz = page.getByRole('dialog', { name: 'Set up several keys' });
  await wiz.getByRole('button', { name: 'Give each key its own version of one thing' }).click();
  await wiz.getByRole('button', { name: 'Every key pops up a list when held' }).click();
  await expect(wiz.getByText('3 keys are to fill.')).toBeVisible();
  await wiz.getByRole('button', { name: 'Next' }).click();
  const cells = wiz.getByRole('button', { name: /^Long press, / });
  await cells.nth(0).click();
  await wiz.getByRole('textbox', { name: 'Long press' }).fill('a b');
  await page.keyboard.press('Enter');
  await expect(cells.nth(0)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(wiz.locator('[data-cell="0,1"]')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(cells.nth(0)).toBeFocused();
  await cells.nth(1).focus();
  await page.keyboard.press('Enter');
  await wiz.getByRole('textbox', { name: 'Long press' }).fill('c');
  await page.keyboard.press('Escape');
  await expect(wiz).toBeVisible();
  await expect(cells.nth(1)).toBeFocused();
  await expect(wiz.getByText('to fill')).toHaveCount(2);
  await cells.nth(1).click();
  await wiz.getByRole('textbox', { name: 'Long press' }).fill('c d');
  await page.keyboard.press('Enter');
  await expect(wiz.getByText('to fill')).toHaveCount(1);
  await wiz.getByRole('button', { name: 'Open large' }).nth(2).click();
  await expect(wiz.getByRole('region', { name: 'Key open large' })).toBeVisible();
  await wiz.getByRole('button', { name: 'Back to the grid' }).click();
  await expect(wiz.getByText('to fill')).toHaveCount(1);
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('dialog').filter({ hasText: 'Show me where these live?' }).getByRole('button', { name: 'Show me where' }).click();
  const tour = page.getByRole('dialog', { name: 'Tour' });
  await expect(tour).toContainText('1 of');
  await expect(page.locator('[data-tour]')).toHaveCount(1);
  await tour.getByRole('button', { name: 'Done' }).first().click();
  await expect(tour).toBeHidden();
  await expect(page.locator('[data-tour]')).toHaveCount(0);
  await expect(wiz).toBeHidden();
  const one = async (n: number) => { await card(page).locator('.xo-board').click({ position: { x: 1, y: 1 } }); await keys(page).nth(K[n]).click(); };
  const lp = (n: number, c: string) => one(n).then(() => page.getByRole('button', { name: `Long press character ${c}` }));
  await expect(await lp(0, 'a')).toBeVisible();
  await expect(await lp(1, 'd')).toBeVisible();
  await one(2);
  await expect(page.getByRole('button', { name: /^Long press character / })).toHaveCount(0);
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Control+z');
  await one(0);
  await expect(page.getByRole('button', { name: 'Long press character a' })).toHaveCount(0);
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});
