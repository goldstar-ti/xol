// Every action has a demo that plays. A demo starts by itself within a second or so, so the list is shared between four browsers.
import { app, MINI, ok, start, to } from './lib.mjs';
const { b, p, errs, open } = await app();
await open('mini.wmconfig.json', MINI); await to(p, 'Keys'); await p.click('text=See what keys can do'); await p.waitForSelector('.act');
const acts = await p.locator('.act').count(), ids = new Set(), stuck = [];
const play = async (p, from) => { for (let i = from; i < acts; i += 4) {
  await p.locator('.act').nth(i).click(); const d = p.locator('.sheet .demo'), id = await d.getAttribute('data-demo'); ids.add(id);
  if (process.env.SHOTS) { await p.waitForTimeout(1300); const n = p.locator('.sheet .d-box'); for (let j = 0; j < 3; j++) { await n.screenshot({ path: `${process.env.SHOTS}/${String(i).padStart(3, '0')}-${id.replace(/\W/g, '_')}-${j}.png` }); await p.waitForTimeout(1200); } }
  else { await p.waitForFunction(() => +document.querySelector('.sheet .demo').dataset.frame > 0, null, { timeout: 2500 }).catch(() => stuck.push(id)); }
} };
const others = await Promise.all([1, 2, 3].map(app)); await Promise.all([play(p, 0), ...others.map(async (o, n) => { await to(o.p, 'Keys'); await o.p.click('text=See what keys can do'); await o.p.waitForSelector('.act'); await play(o.p, n + 1); errs.push(...o.errs); await o.b.close(); })]);
ok(`all ${acts} demos are different and play (195)`, acts === 195 && ids.size === 195 && !stuck.length); if (stuck.length) console.log(stuck);
await p.fill('#find-act', 'torch'); ok('search finds the torch', (await p.locator('.act b').allInnerTexts()).join() === 'Torch'); await p.fill('#find-act', ''); await p.click('.sheet .d-box'); ok('a tap pauses', await p.locator('.d-pause').count() === 1); await p.click('[aria-label=Close]');
{ const { b: b2, p: q } = await start(500, 1083, { reducedMotion: 'reduce' }); await q.goto(new URL('../dist/index.html', import.meta.url).href); await to(q, 'Keys'); await q.click('text=See what keys can do'); await q.waitForTimeout(1800); const f0 = await q.locator('.sheet .demo').getAttribute('data-frame'); await q.click('.sheet >> text=Next'); ok('with motion turned off nothing moves until Next', f0 === '0' && await q.locator('.sheet .demo').getAttribute('data-frame') === '1'); await b2.close(); }
ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await b.close();
