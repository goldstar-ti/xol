import { expect, test, type Locator, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json';

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.goto('./');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await page.getByRole('button', { name: /^Sample \d+ layers?$/ }).click();
  await expect(page.locator('section.xo-widget').first()).toBeVisible();
}
const start = async (page: Page) => {
  await page.getByRole('button', { name: /^Wizards/ }).click();
  await page.getByRole('button', { name: 'Start Size and position' }).click();
  return page.getByRole('dialog', { name: 'Size and position' });
};

test('sets the gesture bar gap from a starting point and undoes it in one step', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page);
  const wiz = await start(page);
  await wiz.getByRole('button', { name: 'Keep it clear of the gesture bar' }).click();
  await expect(wiz.locator('.xo-wiz-cardstage')).toBeVisible();
  await wiz.getByRole('button', { name: 'Start from Large' }).click();
  await expect(wiz.getByRole('spinbutton', { name: 'Bottom padding' }).last()).toHaveValue('32');
  await wiz.getByRole('button', { name: 'Next' }).click();
  await wiz.getByRole('button', { name: 'Finish' }).click();
  const offer = page.getByRole('dialog').filter({ hasText: 'Show me where these live?' });
  await offer.getByRole('button', { name: 'Cancel' }).click();
  await expect(wiz).toBeHidden();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeEnabled();
  await page.keyboard.press('Control+z');
  await expect(undo).toBeDisabled();
  expect(errors).toEqual([]);
});

test('Cancel after a drag on the Placement stage leaves the Placement card as it was', async ({ page }) => {
  await open(page);
  const canvas = page.locator('section.xo-widget[data-card="placement"]'), was = await canvas.innerText();
  const wiz = await start(page);
  await wiz.getByRole('button', { name: 'Use it one-handed, floating or split' }).click();
  const dot = wiz.getByRole('button', { name: 'Floating width', exact: true }), by = wiz.getByRole('spinbutton', { name: 'Floating width' }).last(), t = (await dot.boundingBox())!;
  const before = await by.inputValue();
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await page.mouse.move(t.x + t.width / 2 + 40, t.y + t.height / 2, { steps: 5 });
  await page.mouse.up();
  expect(await by.inputValue()).not.toBe(before);
  await wiz.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('dialog').filter({ hasText: 'Cancel this wizard?' }).getByRole('button', { name: 'Discard my changes' }).click();
  await expect(wiz).toBeHidden();
  expect(await canvas.innerText()).toBe(was);
});

const spot = async (wiz: Locator) => {
  await wiz.getByRole('button', { name: 'Keep it clear of the gesture bar' }).click();
  return wiz.getByRole('button', { name: 'Bottom padding', exact: true });
};

const dragOne = async (page: Page) => {
  await open(page);
  const wiz = await start(page), dot = await spot(wiz);
  const box = wiz.getByRole('spinbutton', { name: 'Bottom padding' }).last();
  await box.fill('20'); await box.blur();
  const t = (await dot.boundingBox())!;
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2 - 40, { steps: 8 });
  await page.mouse.up();
  return { moved: t.y - (await dot.boundingBox())!.y, wiz };
};

test.describe('on the Boox tablet', () => {
  test.use({ viewport: { width: 992, height: 1222 }, deviceScaleFactor: 1.875 });
  test('a 40 px drag on the scaled Placement stage moves the spot 40 px', async ({ page }) => {
    expect(Math.abs((await dragOne(page)).moved - 40)).toBeLessThanOrEqual(2);
  });
});

test.describe('on the large screen', () => {
  test.use({ viewport: { width: 5042, height: 2018 } });
  test('the Placement stage is drawn larger than its default, stays inside the dialog and drags 1:1', async ({ page }) => {
    const { moved, wiz } = await dragOne(page);
    expect(Math.abs(moved - 40)).toBeLessThanOrEqual(2);
    const card = (await wiz.locator('.xo-wiz-cardfit').boundingBox())!, box = (await wiz.boundingBox())!;
    expect(card.width).toBeGreaterThan(600);
    expect(card.x).toBeGreaterThanOrEqual(box.x); expect(card.x + card.width).toBeLessThanOrEqual(box.x + box.width);
    expect(card.y + card.height).toBeLessThanOrEqual(box.y + box.height);
  });
});
