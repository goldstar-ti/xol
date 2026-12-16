import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const toggle = (p: Page) => settings(p).locator('.wb-row[data-help^="setting:"] input.wb-toggle').first();
const reader = (p: Page) => p.locator('.xo-mr');
const current = (p: Page) => reader(p).locator('.xo-mr-item[aria-current="page"]');

async function open(page: Page, file = true) {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.addInitScript(`if (!localStorage.getItem('wmks.help')) localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, labelDelay: 200, richDelay: 600 }))})`);
  await page.goto('./');
  if (file) { await page.locator('input[type="file"]').first().setInputFiles(FIXTURE); await expect(toggle(page)).toBeAttached(); }
  return errors;
}

test('g shows the Manual card with the contents and the home page, and the card keeps working without console errors', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('g');
  await expect(reader(page).getByRole('navigation', { name: 'Manual contents' })).toBeVisible();
  await expect(reader(page).locator('.xo-mt').first()).toBeVisible();
  await expect(reader(page).getByRole('link', { name: 'Open this page on the web' })).toHaveAttribute('href', 'https://wmkeyboard.pages.dev/');
  await expect(reader(page).getByText('MIT licence.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('searching glide opens the first result with its heading in view', async ({ page }) => {
  await open(page);
  await page.keyboard.press('g');
  await reader(page).getByRole('searchbox', { name: 'Search the manual' }).fill('glide');
  const first = reader(page).getByRole('list', { name: 'Search results' }).getByRole('button').first();
  await expect(first).toBeVisible();
  const heading = (await first.locator('.xo-mr-hit-title').textContent())!.split(' / ').slice(1).join(' / ');
  await reader(page).getByRole('searchbox').press('Enter');
  await expect(reader(page).getByRole('list', { name: 'Search results' })).toBeHidden();
  if (heading) await expect(reader(page).locator('.xo-mt-h, .xo-mr-gloss dt', { hasText: heading }).first()).toBeInViewport();
  else await expect(reader(page).locator('.xo-mt').first()).toBeInViewport();
});

test('an internal link opens inside the reader and Back returns', async ({ page }) => {
  await open(page);
  await page.keyboard.press('g');
  await expect(reader(page).locator('.xo-mt-link').first()).toBeVisible();
  const was = await current(page).textContent();
  await reader(page).locator('button.xo-mt-link').first().click();
  await expect(current(page)).not.toHaveText(was!);
  await reader(page).getByRole('button', { name: 'Go back' }).click();
  await expect(current(page)).toHaveText(was!);
});

test('a pinned help panel can show the Manual tab, and keeps it after a reload', async ({ page }) => {
  await open(page);
  await toggle(page).click({ modifiers: ['Alt'] });
  await page.locator('.xo-help-pop').getByRole('button', { name: 'Pin help' }).click();
  const panel = page.locator('.xo-help-panel');
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: 'Manual', exact: true }).click();
  await expect(panel.getByRole('searchbox', { name: 'Search the manual' })).toBeVisible();
  await page.reload();
  await expect(panel.getByRole('searchbox', { name: 'Search the manual' })).toBeVisible();
  await panel.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(panel.locator('.xo-hentry')).toBeVisible();
});

test('with no file open, g opens a help panel on the Manual tab', async ({ page }) => {
  const errors = await open(page, false);
  await expect(page.getByText('Drop a .wmconfig.json')).toBeVisible();
  await page.keyboard.press('g');
  await expect(page.locator('.xo-help-panel').getByRole('searchbox', { name: 'Search the manual' })).toBeVisible();
  expect(errors).toEqual([]);
});
