import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';
const card = (p: Page, id: string) => p.locator(`section[data-card="${id}"]`);
const pop = (p: Page) => p.locator('.xo-help-pop');

async function open(page: Page, url = './') {
  await page.addInitScript(`if (!localStorage.getItem('wmks.help')) localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, labelDelay: 0, richDelay: 0 }))})`);
  await page.goto(url);
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(card(page, 'timing')).toBeAttached();
}

test('a card title opens help for the card, and the title still drags the card', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await open(page);

  const title = card(page, 'timing').locator('h2');
  await expect(title).toHaveAttribute('data-help', 'card:timing');
  await title.click({ modifiers: ['Alt'] });
  await expect(pop(page)).toBeVisible();
  await expect(pop(page).getByRole('heading', { level: 3 }).first()).toHaveText('Timing');
  await expect(pop(page).locator('.wb-tag').first()).toHaveText('card');
  const summary = (JSON.parse(readFileSync('src/schema/help/cards.json', 'utf8')) as Record<string, { summary: string }>)['card:timing'].summary;
  expect(summary.length).toBeGreaterThan(20);
  await expect(pop(page)).toContainText(summary);
  await expect(pop(page).getByRole('button', { name: 'Show me' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(pop(page)).toHaveCount(0);

  const before = (await card(page, 'timing').boundingBox())!, t = (await title.boundingBox())!;
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await page.mouse.move(t.x + t.width / 2 + 40, t.y + t.height / 2 + 30, { steps: 5 });
  await page.mouse.up();
  const after = (await card(page, 'timing').boundingBox())!;
  expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

test('the Help review card has a Sample filter and a readiness line', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await open(page, './?helpsample');
  await page.getByRole('button', { name: 'Show Help review on the canvas' }).click();
  const review = card(page, 'help-review');
  await expect(review.getByTestId('readiness')).toContainText(/^[A-Z][\w ]*: \d+ of \d+ sample entries approved, \d+ flagged left\./);
  const all = await review.locator('.xo-help-list .xo-item').count();
  await review.getByRole('group', { name: 'Show' }).getByRole('button', { name: 'Sample' }).click();
  const some = await review.locator('.xo-help-list .xo-item').count();
  expect(some).toBeGreaterThan(0);
  const flagged = Number(/(\d+) flagged left/.exec(await review.getByTestId('readiness').innerText())?.[1] ?? 0);
  expect(some).toBeLessThanOrEqual(Math.min(30 + flagged, all));
  expect(some).toBeLessThan(all);
  expect(errors).toEqual([]);
});
