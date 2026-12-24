import { app, MINI, ok, OUT, to } from './lib.mjs'; import fs from 'fs';
const HERE = new URL('.', import.meta.url).pathname; fs.rmSync(OUT, { recursive: true, force: true });
const { b, p, errs, open, box, send } = await app();
const row = (r) => p.locator(`.key[data-a^="${r}:"]`).evaluateAll(e => e.map(k => k.innerText.trim().split('\n').pop()));
const count = async () => +(await p.locator('.head em').innerText().catch(() => '0'));

// 1. starting from nothing: the shipped QWERTY
await to(p, 'Keys');
let k = await box('[data-a="0:4"]'); await p.mouse.click(k.cx, k.cy);
let h = await box('.pull'); const before = (await box('[data-a="0:4"]')).width;
await p.mouse.move(h.cx, h.cy); await p.mouse.down(); await p.mouse.move(h.cx + 30, h.cy, { steps: 6 }); await p.mouse.up();
ok('lime handle widens the key', +(await p.locator('output.big').innerText()) > 1.3); ok('one undo step for the whole pull', await count() === 1);
await p.click('[aria-label=Undo]'); ok('undo puts it back', await count() === 0 && Math.abs((await box('[data-a="0:4"]')).width - before) < 0.5);
k = await box('[data-a="0:0"]'); const spot = await box('[data-a="1:4"]');
await p.mouse.move(k.cx, k.cy); await p.mouse.down(); await p.waitForTimeout(380); await p.mouse.move(spot.cx - 8, spot.cy, { steps: 8 }); await p.mouse.up();
ok('hold and drag moves q to row two', (await row(1)).join('') === 'asdfqghjkl' && (await row(0)).join('') === 'wertyuiop');
await p.click('.board', { position: { x: 2, y: 1 } }).catch(() => {}); await to(p, 'Keys');
const chip = await box('.chip >> text=Tab'), dest = await box('[data-a="3:1"]');
await p.mouse.move(chip.cx, chip.cy); await p.mouse.down(); await p.mouse.move(dest.x - 2, dest.cy, { steps: 8 }); await p.mouse.up();
ok('a new Tab key drops on the bottom row', (await row(3))[1] === 'Tab');
await p.click('text=Hold >> nth=0'); await p.fill('#hold-add', '← →'); await p.click('text=Add >> nth=-1'); ok('hold list takes two at once', await p.locator('.tile').count() === 2);
await to(p, 'Keys'); await p.click('text=Several'); for (const a of ['0:0', '0:1', '0:2']) await p.click(`[data-a="${a}"]`); await p.click('text=Wider'); ok('several keys widen together', (await p.locator('h2').first().innerText()) === '3 keys picked');
const m1 = await box('[data-a="2:1"]'), m2 = await box('[data-a="2:5"]'); await p.mouse.move(m1.cx, m1.cy); await p.mouse.down(); await p.mouse.move(m2.cx, m2.cy, { steps: 14 }); await p.mouse.up(); ok('a drag paints a selection', (await p.locator('h2').first().innerText()) === '8 keys picked');
await send('scratch');
ok('nothing left to send afterwards', await count() === 0);

// 2. a backup with a layout, a theme and settings
await open('mini.wmconfig.json', MINI); await p.waitForTimeout(100); await to(p, 'Keys');
const layoutName = await p.locator('.name').innerText(); console.log('opened layout', layoutName);
await p.click('[data-a="0:1"]'); await p.click('.seg >> text=Key'); await p.fill('#key-label', 'ß');
await to(p, 'Looks'); await p.click('.looks .wide'); const sp = await box('[data-a="1:2"]'); await p.mouse.click(sp.cx, sp.cy); await p.click('.sw button >> nth=8');
await to(p, 'Size'); const gr = await box('.grip'); await p.mouse.move(gr.cx, gr.cy); await p.mouse.down(); await p.mouse.move(gr.cx, gr.cy - 40, { steps: 8 }); await p.mouse.up();
await to(p, 'Settings'); await p.click('[aria-label="Find by word"]'); await p.fill('#find', 'autocorrect'); await p.locator('.onoff button[aria-pressed=false]').first().click();
await p.click('.head >> text=Send'); await p.click('[aria-label=Close]');
await send('backup');
// 3. a settings-only read: a theme edit must go as its own file
const cfg = JSON.parse(fs.readFileSync(MINI)); delete cfg.sections.themes; fs.writeFileSync(OUT + '/_noth.json', JSON.stringify(cfg));
await open('wm-keyboard-export.json', OUT + '/_noth.json'); await to(p, 'Looks'); await p.click('.looks .wide'); await p.click('.sw button >> nth=6'); await to(p, 'Size'); await p.click('[aria-label="More: Key height"]'); await send('nothemes'); fs.rmSync(OUT + '/_noth.json');
// 4. the real keyboard opening must not move the tools
await to(p, 'Keys'); await p.click('[data-a="0:1"]'); const y0 = (await box('nav')).y; await p.evaluate(() => window.studio.on('ime', '334')); await p.waitForTimeout(60); const y1 = (await box('nav')).y; ok(`tools stay put when the keyboard opens (${y0} to ${y1})`, Math.abs(y1 - y0) <= 14); await p.evaluate(() => window.studio.on('ime', '0'));
// 5. what it refuses and keeps
await open('bad.json', HERE + '../package.json'); ok('a wrong file is refused in words', /not a WM Keyboard/.test(await p.locator('.toast').innerText()));
await p.waitForTimeout(900); ok('work is kept', (await p.evaluate(() => window.__state?.length)) > 1000);
ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await b.close();
