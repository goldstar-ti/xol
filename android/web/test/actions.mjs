// Every action that can be set is put on a key and sent.
import { app, MINI, ok } from './lib.mjs';
const { b, p, errs, open, send } = await app();
await open('mini.wmconfig.json', MINI); await p.click('.toast'); await p.click('nav >> text=Keys'); await p.click('text=See what keys can do'); await p.waitForSelector('.act'); const acts = await p.locator('.act').count(); await p.click('[aria-label=Close]');
const usable = []; let done = 0;
{ const spots = ['0:0', '0:1', '0:2', '0:3', '0:4', '0:5', '0:6', '0:7', '0:8', '0:9', '1:0', '1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7', '1:8'].slice(0, await p.locator('.key[data-a^="0:"], .key[data-a^="1:"]').count());
  let left = true;
  while (left) { for (const a of spots) { if (!await p.locator(`[data-a="${a}"]`).count()) continue;
    await p.click('nav >> text=Keys'); await p.click(`[data-a="${a}"]`); await p.click('.seg >> text=Does'); await p.click('text=Choose from all'); await p.waitForSelector('.act');
    let used = false; for (; done < acts && !used; done++) { await p.locator('.act').nth(done).click(); const b = p.locator('text=Use on this key'); if (await b.count()) { usable.push(await p.locator('.sheet .demo').getAttribute('data-demo')); await b.click(); used = true; } else if (await p.locator('text=This key does this now').count()) usable.push('same'); }
    if (!used) { await p.click('[aria-label=Close]'); left = false; break; } } await send(`acts${String(done).padStart(3, '0')}`); } }
ok(`186 actions can be put on a key (${usable.length})`, usable.length === 186);
ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await b.close();
