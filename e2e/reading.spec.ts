import { expect, test, type Locator, type Page } from '@playwright/test';

const FIXTURE = 'fixtures/public/mini.wmconfig.json', ID = 'setting:sample_haptics';
const settings = (p: Page) => p.locator('section.xo-widget').filter({ hasText: 'Every setting is listed here' });
const toggle = (p: Page) => settings(p).locator('.wb-row[data-help^="setting:"] input.wb-toggle').first();
const pop = (p: Page) => p.locator('.xo-help-pop');

async function open(page: Page) {
  await page.addInitScript('delete window.showSaveFilePicker');
  await page.addInitScript(`localStorage.setItem('wmks.help', ${JSON.stringify(JSON.stringify({ hover: true, labelDelay: 0, richDelay: 0 }))})`);
  await page.goto('./?helpsample');
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE);
  await expect(toggle(page)).toBeAttached();
}

async function helpFor(page: Page, id: string) {
  await toggle(page).evaluate((el, v) => el.closest('.wb-row')!.setAttribute('data-help', v), id);
  await toggle(page).click({ modifiers: ['Alt'], force: true });
  await expect(pop(page)).toBeVisible();
}

const css = (el: Locator, prop: string) => el.evaluate((e, p) => e.ownerDocument.defaultView!.getComputedStyle(e).getPropertyValue(p), prop);
const measures = async (w: Locator) => [await css(w.locator('.xo-hentry'), 'font-size'), await css(w.locator('.xo-hentry'), 'line-height'), await css(w.locator('.xo-hentry'), 'row-gap'), await css(w.locator('.xo-hentry h3').first(), 'font-family')];
const para = (w: Locator) => w.locator('.xo-hentry > p').first();
const bar = (w: Locator) => w.locator('.xo-readbar');

// Every <use> in the bar must point at a symbol that exists in the sprite.
const resolves = async (page: Page, w: Locator) => {
  const hrefs = await bar(w).locator('use').evaluateAll(us => us.map(u => u.getAttribute('href')!)), sprite = await (await page.request.get(new URL(hrefs[0].split('#')[0], page.url()).href)).text();
  return { count: hrefs.length, missing: hrefs.filter(h => !sprite.includes(`id="${h.split('#')[1]}"`)) };
};

test('the reading bar restyles help, saves its settings and is shared by every window', async ({ page }) => {
  await open(page);
  await helpFor(page, ID);
  const w = pop(page), before = await measures(w);

  await w.getByRole('button', { name: 'Reading settings', exact: true }).click();
  await expect(bar(w)).toBeVisible();
  const row = await resolves(page, w);
  expect(row.count).toBeGreaterThan(20);
  expect(row.missing).toEqual([]);
  expect(await measures(w)).toEqual(before);

  await w.getByRole('button', { name: 'Change the size' }).click();
  await w.getByRole('slider', { name: 'Size' }).fill('20');
  await expect(para(w)).toHaveCSS('font-size', '20px');
  await w.getByRole('button', { name: 'Change the size' }).click();

  const font = w.getByRole('button', { name: 'Change the font' }), width = w.getByRole('button', { name: 'Change the letter width' });
  await font.click();
  await w.getByRole('group', { name: 'Font' }).getByRole('button', { name: 'Literata' }).click();
  await expect(para(w)).toHaveCSS('font-family', /Literata/);
  await expect(w.locator('.xo-hentry h3').first()).toHaveCSS('font-family', /Literata/);
  await font.click();
  await expect(width).toHaveAttribute('aria-disabled', 'true');
  await width.click({ force: true });
  await expect(w.locator('.xo-readpanel')).toHaveCount(0);
  await font.click();
  await w.getByRole('group', { name: 'Font' }).getByRole('button', { name: 'Roboto Flex', exact: true }).click();
  await font.click();
  await expect(width).not.toHaveAttribute('aria-disabled', 'true');

  await w.getByRole('button', { name: 'Change the columns' }).click();
  await w.getByRole('slider', { name: 'Columns' }).fill('2');
  const spread = await w.locator('.xo-read').evaluate(el => {
    const lefts = [...el.querySelectorAll('.xo-hentry > *')].map(e => e.getBoundingClientRect()), first = lefts[0], r = el.getBoundingClientRect();
    return { right: first.right, far: Math.max(...lefts.map(b => b.left)), mid: r.left + r.width / 2 };
  });
  expect(spread.far).toBeGreaterThan(spread.right);
  expect(spread.far).toBeGreaterThan(spread.mid - 2);
  await w.getByRole('slider', { name: 'Columns' }).fill('1');
  await w.getByRole('button', { name: 'Change the columns' }).click();

  await w.getByRole('button', { name: 'Show minus and plus pairs' }).click();
  expect((await resolves(page, w)).missing).toEqual([]);
  await w.getByRole('button', { name: 'Increase the size' }).click();
  await expect(para(w)).toHaveCSS('font-size', '21px');

  await w.getByRole('button', { name: 'Show six icons and a panel' }).click();
  expect((await resolves(page, w)).missing).toEqual([]);
  const before6 = await w.locator('.xo-readrow').first().locator('button').evaluateAll(bs => bs.findIndex(b => b.getAttribute('aria-label') === 'More reading settings'));
  expect(before6).toBe(6);

  await w.getByRole('button', { name: 'Saved reading settings' }).click();
  await w.getByRole('textbox', { name: 'Preset name' }).fill('Big');
  await w.getByRole('button', { name: 'Save these settings' }).click();
  await w.getByRole('button', { name: 'Reset reading settings' }).click();
  await expect(para(w)).toHaveCSS('font-size', '12px');
  await w.getByRole('button', { name: 'Apply Big' }).click();
  await expect(para(w)).toHaveCSS('font-size', '21px');

  await page.reload();
  await open(page);
  await helpFor(page, ID);
  await expect(para(pop(page))).toHaveCSS('font-size', '21px');
  await pop(page).getByRole('button', { name: 'Reading settings', exact: true }).click();
  await expect(pop(page).getByRole('button', { name: 'More reading settings' })).toBeVisible();

  await pop(page).getByRole('button', { name: 'Pin help' }).click();
  const panel = page.locator('.xo-help-panel');
  await expect(para(panel)).toHaveCSS('font-size', '21px');
  await panel.getByRole('button', { name: /^Switch to Stay mode/ }).click();
  await helpFor(page, 'setting:key_height');
  await expect(para(pop(page))).toHaveCSS('font-size', '21px');
  await expect(para(panel)).toHaveCSS('font-size', '21px');
});

test('a greyed control says why in the bar, and Escape closes only the open panel', async ({ page }) => {
  await open(page);
  await helpFor(page, ID);
  const w = pop(page);
  await w.getByRole('button', { name: 'Reading settings', exact: true }).click();
  await w.getByRole('button', { name: 'Change the font' }).click();
  await w.getByRole('group', { name: 'Font' }).getByRole('button', { name: 'Literata' }).click();
  await w.getByRole('button', { name: 'Change the font' }).click();
  await w.getByRole('button', { name: 'Change the letter width' }).hover();
  await expect(w.locator('.xo-read-note')).toContainText('Literata');
  await page.mouse.move(0, 0);
  await w.getByRole('button', { name: 'Change the size' }).click();
  await expect(w.locator('.xo-readpanel')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(w.locator('.xo-readpanel')).toHaveCount(0);
  await expect(w).toBeVisible();
});
