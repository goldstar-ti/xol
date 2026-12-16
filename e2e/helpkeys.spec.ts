import { expect, test, type Locator, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json', K = 'long_press_delay', MAX = '3000 ms';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const toggle = (p: Page) => settings(p).locator('.wb-row[data-help^="setting:"] input.wb-toggle').first();
const row = (p: Page) => settings(p).locator(`.wb-row[data-help="setting:${K}"]`);
const timing = (p: Page) => p.locator('section[data-card="timing"]');
const readout = (p: Page) => timing(p).locator('.wb-lane').filter({ has: p.locator('label', { hasText: /^Long press$/ }) }).locator('.xo-val');
const pop = (p: Page) => p.locator('.xo-help-pop');
const panel = (p: Page) => p.locator('.xo-help-panel');
const HELP = { hover: true, labelDelay: 0, richDelay: 0 };

const watch = (page: Page) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  return errors;
};
async function start(page: Page, help: object = HELP, file = true) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.addInitScript(`localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify(help))})`);
  await page.goto('./');
  if (!file) return;
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(toggle(page)).toBeAttached();
}
// Tab until the control is focused, as a person would.
async function tabTo(page: Page, target: Locator, from?: Locator) {
  await (from ?? settings(page).getByRole('searchbox', { name: 'Filter settings' })).focus();
  for (let i = 0; i < 40; i++) { if (await target.evaluate(e => e.ownerDocument.activeElement === e)) return; await page.keyboard.press('Tab'); }
  throw new Error('Tab never reached the control.');
}
const dockedPanel = (key: string, dock: string) => ({ key, hist: { ids: [`setting:${K}`], at: 0 }, box: { x: 100, y: 100, w: 400, h: 300 }, locked: false, dock });

test('F1 moves focus into the help, Tab reaches its buttons, and Escape gives focus back', async ({ page }) => {
  const errors = watch(page);
  await start(page);
  await tabTo(page, toggle(page));
  await page.keyboard.press('F1');
  await expect(pop(page)).toBeVisible();
  await expect(pop(page).locator('section.xo-help-win')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pop(page)).toHaveCount(0);
  await expect(toggle(page)).toBeFocused();

  await page.keyboard.press('F1');
  await expect(pop(page).locator('section.xo-help-win')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(pop(page)).toHaveCount(0);

  await tabTo(page, toggle(page));
  await page.keyboard.press('F1');
  const pin = pop(page).getByRole('button', { name: 'Pin help' });
  for (let i = 0; i < 12 && !(await pin.evaluate(e => e.ownerDocument.activeElement === e)); i++) await page.keyboard.press('Tab');
  await expect(pin).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  await expect(pop(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('two saved 900 px docks on a 1280 px view leave the canvas a third of the width, and a docked panel shows with no file open', async ({ page }) => {
  const errors = watch(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  const help = { ...HELP, docks: { left: 900, right: 900, top: 320, bottom: 320 }, panels: [dockedPanel('a', 'left'), dockedPanel('b', 'right')] };
  await start(page, help);
  await expect(panel(page)).toHaveCount(2);
  const canvas = page.locator('.xo-canvas');
  await expect.poll(async () => (await canvas.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(1280 / 3 - 1);

  await page.setViewportSize({ width: 992, height: 800 });
  await expect.poll(async () => (await canvas.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(992 / 3 - 1);

  const bare = await page.context().newPage();
  const bareErrors = watch(bare);
  await start(bare, { ...HELP, panels: [dockedPanel('a', 'left')] }, false);
  await expect(bare.locator('.wb-empty')).toBeVisible();
  await expect(panel(bare)).toBeVisible();
  await expect(panel(bare)).toHaveClass(/xo-help-docked/);
  await bare.getByRole('button', { name: 'Open a file or a saved session' }).hover();
  await expect(bare.locator('.xo-help-tip, .xo-help-pop')).toBeVisible();
  expect(errors).toEqual([]);
  expect(bareErrors).toEqual([]);
});

test('Show me hides a card it unhid when it stops, and an edit to the shown field ends it', async ({ page }) => {
  const errors = watch(page);
  await start(page);
  await timing(page).getByRole('button', { name: 'Hide Timing' }).click();
  await expect(timing(page)).toHaveCount(0);
  await settings(page).getByRole('searchbox', { name: 'Filter settings' }).fill(K);
  const show = async () => {
    await row(page).locator('label').click({ modifiers: ['Alt'] });
    await pop(page).getByRole('button', { name: 'Show me', exact: true }).click();
    await expect(timing(page)).toBeVisible();
  };

  await show();
  await panel(page).getByRole('button', { name: 'Stop showing' }).click();
  await expect(timing(page)).toHaveCount(0);

  await panel(page).getByRole('button', { name: 'Close help' }).click();
  await show();
  await panel(page).getByRole('button', { name: 'Show the highest' }).click();
  await expect(readout(page)).toHaveText(MAX);
  const handle = timing(page).locator('[aria-label="Long press"]').first();
  await handle.focus();
  await handle.press('ArrowLeft');
  await expect(panel(page).getByRole('button', { name: 'Show me', exact: true })).toBeVisible();
  await expect(timing(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});
