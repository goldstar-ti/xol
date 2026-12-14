import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const toggle = (p: Page) => settings(p).locator('.wb-row[data-help^="setting:"] input.wb-toggle').first();
const pop = (p: Page) => p.locator('.xo-help-pop');

async function open(page: Page, delays?: { labelDelay: number; richDelay: number }) {
  await page.addInitScript('delete window.showSaveFilePicker');
  if (delays) await page.addInitScript(`localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, ...delays }))})`);
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(toggle(page)).toBeAttached();
}

test('hovering a setting shows the label, then its help beside it, and both go when the pointer leaves', async ({ page }) => {
  await open(page);
  await toggle(page).hover();
  await expect(page.getByRole('tooltip')).toBeVisible({ timeout: 1000 });
  await expect(pop(page)).toBeVisible({ timeout: 3000 });
  await expect(pop(page).getByRole('heading', { level: 3 })).not.toBeEmpty();
  const a = (await toggle(page).boundingBox())!, b = (await pop(page).boundingBox())!;
  expect(a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height, 'the help covers the control').toBe(false);
  await page.mouse.move(2, 2);
  await expect(pop(page)).toBeHidden();
  await expect(page.getByRole('tooltip')).toBeHidden();
});

test('Alt and click opens help and leaves the toggle as it was', async ({ page }) => {
  await open(page);
  const was = await toggle(page).isChecked();
  await toggle(page).click({ modifiers: ['Alt'] });
  await expect(pop(page)).toBeVisible();
  await expect(toggle(page)).toBeChecked({ checked: was });
});

test('h turns hover help off, so hovering opens nothing', async ({ page }) => {
  await open(page, { labelDelay: 300, richDelay: 1000 });
  await page.keyboard.press('h');
  await expect(page.getByRole('button', { name: 'Hover help' })).toHaveAttribute('aria-pressed', 'false');
  await toggle(page).hover();
  await page.waitForTimeout(1500);   // longer than both delays: a negative check has to wait
  await expect(page.getByRole('tooltip')).toBeHidden();
  await expect(pop(page)).toBeHidden();
});

test('F1 opens help for the focused control and Escape closes it', async ({ page }) => {
  await open(page, { labelDelay: 300, richDelay: 1000 });
  await toggle(page).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(toggle(page)).toBeFocused();
  await page.keyboard.press('F1');
  await expect(pop(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pop(page)).toBeHidden();
});

test('no element carries a title attribute', async ({ page }) => {
  await open(page);
  await expect(page.locator('[title]')).toHaveCount(0);
});
