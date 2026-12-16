import { expect, test, type Locator, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json', ADVICE_H = 24;
const card = (p: Page, id: string) => p.locator(`section[data-card="${id}"]`);
const line = (p: Page, id: string) => card(p, id).locator('.xo-advice');
const menu = (p: Page) => p.getByRole('menu');
const settings = (p: Page) => p.getByRole('dialog', { name: 'Help settings' });

async function open(page: Page) {
  await page.addInitScript(`if (!localStorage.getItem('wmks.help')) localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, labelDelay: 0, richDelay: 0 }))})`);
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(card(page, 'timing')).toBeAttached();
}
// A card's box in canvas coordinates, so scrolling does not move it.
const at = async (p: Page, c: Locator) => {
  const canvas = p.locator('.xo-canvas'), cb = (await canvas.boundingBox())!, b = (await c.boundingBox())!, top = await canvas.evaluate(e => e.scrollTop);
  return { x: b.x - cb.x, y: b.y - cb.y + top, width: b.width, height: b.height };
};
const where = (p: Page, id: string) => at(p, card(p, id));
// The card whose top is nearest below `id`, sharing a column with it.
async function below(p: Page, id: string) {
  const me = await where(p, id), seen: { id: string; x: number; y: number; width: number }[] = [];
  for (const c of await p.locator('section[data-card]').all()) { const b = await at(p, c); seen.push({ id: (await c.getAttribute('data-card'))!, ...b }); }
  return seen.filter(o => o.id !== id && o.x < me.x + me.width && me.x < o.x + o.width && o.y >= me.y + me.height).sort((a, c) => a.y - c.y)[0].id;
}

test('every visual card shows a line of advice that can be hidden per card or for all', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await open(page);

  await expect(line(page, 'timing')).toHaveText(/^Drag a lime dot to set a delay\./);
  const next = await below(page, 'timing'), before = await where(page, 'timing'), nextBefore = await where(page, next);
  await line(page, 'timing').getByRole('button', { name: 'Hide this advice' }).click();
  await expect(line(page, 'timing')).toHaveCount(0);
  await expect.poll(async () => before.height - (await where(page, 'timing')).height).toBeGreaterThan(ADVICE_H - 1);
  expect(Math.abs(before.height - (await where(page, 'timing')).height - ADVICE_H)).toBeLessThanOrEqual(1);
  await expect.poll(async () => nextBefore.y - (await where(page, next)).y).toBeGreaterThan(ADVICE_H - 1);
  expect(Math.abs(nextBefore.y - (await where(page, next)).y - ADVICE_H)).toBeLessThanOrEqual(1);

  await page.reload();
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(card(page, 'timing')).toBeAttached();
  await expect(line(page, 'timing')).toHaveCount(0);
  await expect(line(page, 'corners')).toBeVisible();

  await page.getByRole('button', { name: 'Help settings' }).click();
  await settings(page).getByRole('button', { name: 'Show hidden advice again' }).click();
  await expect(settings(page).getByRole('button', { name: 'Show hidden advice again' })).toBeDisabled();
  await settings(page).locator('input[aria-label="Show advice on cards"]').uncheck();
  await settings(page).getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('.xo-advice')).toHaveCount(0);

  await page.getByRole('button', { name: 'Help settings' }).click();
  await settings(page).locator('input[aria-label="Show advice on cards"]').check();
  await settings(page).getByRole('button', { name: 'Close' }).click();
  const cards = await page.locator('section[data-card]').count();
  expect(cards).toBeGreaterThan(5);
  const withLine = await page.locator('section[data-card]:has(.xo-advice)').count();
  expect(withLine).toBeGreaterThan(5);
  for (const c of await page.locator('section[data-card]:has(.xo-advice)').all()) await expect(c.locator(':scope > .xo-advice')).toHaveCount(1);
  await expect(page.locator('section[data-card="outline"] .xo-advice')).toHaveCount(0);

  await card(page, 'corners').locator('.xo-widget-body').click({ button: 'right', position: { x: 1, y: 1 } });
  await menu(page).getByRole('menuitem', { name: 'Hide the advice on this card' }).click();
  await expect(line(page, 'corners')).toHaveCount(0);
  await expect(line(page, 'timing')).toBeVisible();
  expect(errors).toEqual([]);
});
