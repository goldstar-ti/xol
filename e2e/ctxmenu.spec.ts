import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json', K = 'long_press_delay';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const toggle = (p: Page) => settings(p).locator('.wb-row[data-help^="setting:"] input.wb-toggle').first();
const row = (p: Page) => settings(p).locator(`.wb-row[data-help="setting:${K}"]`);
const filter = (p: Page) => settings(p).getByRole('searchbox', { name: 'Filter settings' });
const menu = (p: Page) => p.getByRole('menu');
const pop = (p: Page) => p.locator('.xo-help-pop');
const panel = (p: Page) => p.locator('.xo-help-panel');

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.addInitScript(`localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, labelDelay: 0, richDelay: 0 }))})`);
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(toggle(page)).toBeAttached();
  await narrow(page, K);
}
async function narrow(page: Page, text: string) {
  await filter(page).fill(text);
  const top = () => page.locator('.xo-canvas').evaluate(c => c.scrollTop);
  await expect.poll(async () => { const a = await top(); await page.waitForTimeout(200); return a === await top(); }).toBe(true);
}

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('the context menu opens with help beside it, runs entries, and leaves text boxes alone', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page);
  const input = row(page).locator('input[type="number"]');

  await row(page).locator('label').click({ button: 'right' });
  await expect(menu(page)).toBeVisible();
  await expect(pop(page)).toBeVisible();
  await expect.poll(async () => { const a = await menu(page).boundingBox(), b = await pop(page).boundingBox(); return !!a && !!b && !overlap(a, b); }).toBe(true);
  const ctl = (await input.boundingBox())!;
  expect(overlap((await menu(page).boundingBox())!, ctl)).toBe(false);
  expect(overlap((await pop(page).boundingBox())!, ctl)).toBe(false);
  await expect(menu(page).getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menu(page).getByRole('menuitem').nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await expect(pop(page)).toBeVisible();

  await row(page).locator('label').click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: /^Pin help for/ }).click();
  await expect(panel(page)).toHaveCount(1);
  await narrow(page, '');
  await settings(page).locator('.wb-row[data-help^="setting:"]').filter({ has: page.locator('input.wb-toggle') }).first().locator('label').click({ button: 'right' });
  await expect(menu(page)).toBeVisible();
  await expect(pop(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await panel(page).getByRole('button', { name: 'Close help window' }).click();
  await expect(panel(page)).toHaveCount(0);
  await narrow(page, K);

  await row(page).locator('label').click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem', { name: /^Reset .* to the default/ })).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Escape');
  await input.fill('777');
  await input.blur();
  await expect(input).toHaveValue('777');
  await row(page).locator('label').click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: /^Reset .* to the default/ }).click();
  await expect(input).not.toHaveValue('777');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(input).toHaveValue('777');

  await page.locator('section[data-card="timing"] .xo-widget-body').click({ button: 'right', position: { x: 1, y: 1 } });
  const hide = menu(page).getByRole('menuitem', { name: 'Hide the Timing card' });
  await expect(hide).toBeVisible();
  await hide.click();
  await expect(page.locator('section[data-card="timing"]')).toHaveCount(0);

  await filter(page).click({ button: 'right' });
  await expect(menu(page)).toHaveCount(0);

  await page.locator('section[data-card="corners"] input[type="number"][data-help^="theme:"], section[data-card="corners"] [data-help^="theme:"] input[type="number"]').first().click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem', { name: /^Reset .* to the default/ })).toBeVisible();
  await page.keyboard.press('Escape');

  await narrow(page, '');
  await toggle(page).focus();
  await page.keyboard.press('Shift+F10');
  await expect(menu(page)).toBeVisible();
  await expect(menu(page).getByRole('menuitem').first()).toBeFocused();
  expect(errors).toEqual([]);
});
