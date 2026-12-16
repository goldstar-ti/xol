import { expect, test, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const toggle = (p: Page, n = 0) => settings(p).locator('.wb-row[data-help^="setting:"] input.wb-toggle').nth(n);
const pop = (p: Page) => p.locator('.xo-help-pop');
const panel = (p: Page) => p.locator('.xo-help-panel');
const title = (p: Page) => panel(p).first().locator('.xo-help-title');
const width = (p: Page) => p.locator('.xo-canvas').evaluate(e => e.clientWidth);

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.addInitScript(`if (!localStorage.getItem('wmks.help')) localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, labelDelay: 200, richDelay: 600 }))})`);
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(toggle(page)).toBeAttached();
}
async function pin(page: Page, n = 0) {
  await toggle(page, n).hover();
  await expect(pop(page)).toBeVisible({ timeout: 3000 });
  await pop(page).getByRole('button', { name: 'Pin help' }).click();
  await expect(panel(page)).toBeVisible();
  await expect(pop(page)).toBeHidden();
}
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y); await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 4 }); await page.mouse.up();
}
const grab = async (page: Page) => { const b = (await title(page).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

test('a pinned panel stays when the pointer leaves and after a reload', async ({ page }) => {
  await open(page);
  await pin(page);
  const was = await title(page).textContent();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(500);   // a negative check has to wait past the popover's 200 ms close
  await expect(panel(page)).toBeVisible();
  await page.reload();
  await expect(panel(page)).toBeVisible();
  await expect(title(page)).toHaveText(was!);
});

test('Follow sends the next help to the panel, Back returns, Lock holds it, and Stay opens a popover', async ({ page }) => {
  await open(page);
  await pin(page);
  await expect(title(page)).not.toHaveText('Help');
  const first = await title(page).textContent();
  await page.mouse.move(2, 2);
  await toggle(page, 1).hover();
  await expect(title(page)).not.toHaveText(first!, { timeout: 3000 });
  await expect(title(page)).not.toHaveText('Help');
  await expect(pop(page)).toBeHidden();
  const second = await title(page).textContent();
  await panel(page).getByRole('button', { name: 'Go back' }).click();
  await expect(title(page)).toHaveText(first!);
  await panel(page).getByRole('button', { name: 'Go forward' }).click();
  await expect(title(page)).toHaveText(second!);
  await panel(page).getByRole('button', { name: 'Go back' }).click();
  await panel(page).getByRole('button', { name: 'Lock this panel to its topic' }).click();
  await page.mouse.move(2, 2);
  await toggle(page, 2).hover();
  await expect(pop(page)).toBeVisible({ timeout: 3000 });
  await expect(title(page)).toHaveText(first!);
  await page.keyboard.press('Escape');
  await expect(pop(page)).toBeHidden();
  await expect(panel(page)).toBeVisible();
  await panel(page).getByRole('button', { name: /Switch to Stay mode/ }).click();
  await page.mouse.move(2, 2);
  await toggle(page, 1).hover();
  await expect(pop(page)).toBeVisible({ timeout: 3000 });
  await expect(title(page)).toHaveText(first!);
});

test('dragging a panel to the right edge docks it and narrows the canvas, the splitter resizes it, and dragging it out floats it again', async ({ page }) => {
  await open(page);
  await pin(page);
  const full = await width(page), vw = page.viewportSize()!.width;
  await drag(page, await grab(page), { x: vw - 4, y: 400 });
  const area = page.locator('.xo-hdock-area[data-edge="right"]');
  await expect(area).toBeVisible();
  await expect(panel(page)).toHaveClass(/xo-help-docked/);
  const dock = (await area.boundingBox())!, docked = await width(page);
  expect(full - docked).toBeGreaterThanOrEqual(dock.width - 2);
  for (const c of await page.locator('[data-card]').all()) {
    const b = (await c.boundingBox())!;
    expect(b.x < dock.x + dock.width && dock.x < b.x + b.width && b.y < dock.y + dock.height && dock.y < b.y + b.height, 'a card lies under the dock').toBe(false);
  }
  const split = (await area.getByRole('separator').boundingBox())!;
  await drag(page, { x: split.x + split.width / 2, y: split.y + 100 }, { x: split.x + split.width / 2 - 100, y: split.y + 100 });
  expect(Math.abs(docked - (await width(page)) - 100)).toBeLessThanOrEqual(8);
  await drag(page, await grab(page), { x: vw / 2, y: 600 });
  await expect(area).toHaveCount(0);
  await expect(panel(page)).not.toHaveClass(/xo-help-docked/);
  await expect.poll(() => width(page)).toBe(full);
});

test('a panel docks to the bottom edge and the canvas gets shorter, not wider', async ({ page }) => {
  await open(page);
  await pin(page);
  const high = await page.locator('.xo-canvas').evaluate(e => e.clientHeight), vh = page.viewportSize()!.height;
  await drag(page, await grab(page), { x: 800, y: vh - 4 });
  await expect(page.locator('.xo-hdock-area[data-edge="bottom"]')).toBeVisible();
  expect(high - await page.locator('.xo-canvas').evaluate(e => e.clientHeight)).toBeGreaterThan(200);
});
