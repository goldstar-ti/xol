import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const mini = JSON.parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
mini.sections.settings.toolbox_order = { type: 'string', value: 'Clipboard,Emoji,Search,Settings' };
const FILE = { name: 'tools.wmconfig.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mini)) };

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FILE);
  await page.getByRole('button', { name: /^Sample \d+ layers?$/ }).click();
  await expect(page.locator('section.xo-widget').first()).toBeVisible();
}

test('moves the first tool down one place from the Toolbars wizard and undoes it in one step', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page);
  const order = (root: Page | ReturnType<Page['locator']>) => root.locator('.xo-sortlist li').allInnerTexts();
  const card = page.locator('section.xo-widget[data-card="rows"]'), was = await order(card);
  expect(was.length).toBeGreaterThan(1);
  await page.getByRole('button', { name: /^Wizards/ }).click();
  await page.getByRole('button', { name: 'Start Toolbars' }).click();
  const wiz = page.getByRole('dialog', { name: 'Toolbars' });
  await wiz.getByRole('button', { name: "Choose and order the toolbar's tools" }).click();
  await wiz.locator('.xo-sortlist .xo-grab').first().focus();
  await page.keyboard.press('ArrowDown');
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('dialog').filter({ hasText: 'Show me where these live?' }).getByRole('button', { name: 'Cancel' }).click();
  await expect(wiz).toBeHidden();
  const moved = [was[1], was[0], ...was.slice(2)];
  await expect.poll(() => order(card)).toEqual(moved);
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Control+z');
  await expect.poll(() => order(card)).toEqual(was);
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  expect(errors).toEqual([]);
});

test.describe('on the large screen', () => {
  test.use({ viewport: { width: 5042, height: 2018 } });
  test('the Rows and toolbar stage stays at its default width while the Placement stage is drawn larger', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: /^Wizards/ }).click();
    await page.getByRole('button', { name: 'Start Toolbars' }).click();
    const wiz = page.getByRole('dialog', { name: 'Toolbars' });
    await wiz.getByRole('button', { name: "Choose and order the toolbar's tools" }).click();
    expect((await wiz.locator('.xo-wiz-cardfit').boundingBox())!.width).toBeLessThanOrEqual(340);
    await wiz.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: /^Wizards/ }).click();
    await page.getByRole('button', { name: 'Start Size and position' }).click();
    const size = page.getByRole('dialog', { name: 'Size and position' });
    await size.getByRole('button', { name: 'Keep it clear of the gesture bar' }).click();
    expect((await size.locator('.xo-wiz-cardfit').boundingBox())!.width).toBeGreaterThan(600);
  });
});
