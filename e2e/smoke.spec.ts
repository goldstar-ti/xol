import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';
const card = (p: Page) => p.locator('section.xo-widget').filter({ has: p.getByRole('group', { name: 'Layers' }) });
const keys = (p: Page) => card(p).locator('.xo-board .xo-key');

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await page.getByRole('button', { name: /^Sample \d+ layers?$/ }).click();
  await card(page).getByRole('button', { name: 'Fit keyboard' }).click();
  await expect(keys(page).first()).toBeVisible();
}

// Keys are absolutely positioned, so a row is every key sharing one top edge.
async function rows(page: Page) {
  const tops = await Promise.all((await keys(page).all()).map(async k => Math.round((await k.boundingBox())!.y)));
  const count = new Map<number, number>();
  tops.forEach(t => count.set(t, (count.get(t) ?? 0) + 1));
  return [...count.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]);
}

test('drags a key to the next row and undoes it', async ({ page }) => {
  await open(page);
  const before = await rows(page), from = before[0], to = before[0] + before[1];
  expect(before.length).toBeGreaterThan(2);
  await keys(page).nth(to).scrollIntoViewIfNeeded();
  await keys(page).nth(from).scrollIntoViewIfNeeded();
  const first = await keys(page).nth(from).boundingBox(), target = await keys(page).nth(to).boundingBox();
  await page.mouse.move(first!.x + first!.width / 2, first!.y + first!.height / 2);
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => rows(page).then(r => r[1])).toBe(before[1] - 1);
  await page.keyboard.press('Control+z');
  await expect.poll(() => rows(page).then(r => r[1])).toBe(before[1]);
});

test('saves the backup as wmkeyboard-config JSON', async ({ page }) => {
  await open(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save backup' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.json$/);
  const text = await readFile((await file.path())!, 'utf8');
  expect(JSON.parse(text).format).toBe('wmkeyboard-config');
});
