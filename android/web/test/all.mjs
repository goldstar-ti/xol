// Everything, and New: the list adds up, downloads show how they stand, tools switch, and a keyboard put away comes back as it was.
import fs from 'fs';
import { app, ok, MINI } from './lib.mjs';
const { b, p, errs, open, to } = await app();
const state = () => p.evaluate(() => JSON.parse(window.__state)), tab = t => p.click(`.al-tabs >> text=${t}`), tell = s => p.evaluate(x => window.studio.on('addons', JSON.stringify(x)), s);
await open('mini', MINI); await to('Home');
await p.click('.pair >> text=Everything'); const top = () => p.locator('.al-sum').innerText();
ok('191 add-ons, 205 MB', /191 add-ons, 205 MB/.test(await top())); let n = 0; for (const t of ['Words', 'Looks', 'Sounds', 'Plugins']) { await tab(t); n += await p.locator('.al-row').count(); } ok(`every one is in a tab (${n})`, n === 191);
await tab('Words'); ok('what changes your typing comes first', (await p.locator('.al-list section header').allInnerTexts()).slice(0, 2).every(x => x.includes('change what you type')));
ok('no download button outside the keyboard', await p.locator('text=Download all').count() === 0);

// Tools
await tab('Tools'); await p.click('.al-tools >> text=All on'); ok('all 108 on', (await p.locator('.al-tools b').innerText()) === '108 of 108 on');
await p.click('.al-chips >> text=Flashlight'); await p.waitForTimeout(900); let s = await state(); ok('one switched off, by the name WM Keyboard has', s.doc.settings.disabled_tools.value === 'FLASHLIGHT' && s.doc.settings.extensions_enabled.value.includes('INSTRUMENTS'));
await p.click('.al-tools >> text=All off'); ok('All off leaves Settings', (await p.locator('.al-tools b').innerText()) === '1 of 108 on'); await p.click('.head [aria-label=Undo]'); ok('and Undo brings them back', (await p.locator('.al-tools b').innerText()) === '107 of 108 on');

// Downloads, with a stand-in for the keyboard
await p.evaluate(() => { const c = window.__calls = []; Object.assign(window.Android, { addons: (i, sure) => { c.push(['get', JSON.parse(i).length, sure]); if (!sure) window.studio.on('addonsMetered', ''); }, addonsStop: () => c.push(['stop']), addonsSet: (i, on) => c.push(['set', JSON.parse(i), on]), get: () => window.__state }); });
await tab('Words'); await p.click('text=Download all'); await p.waitForSelector('.al-ask'); ok('mobile data asks first, with the size', (await p.locator('.al-ask').innerText()).includes('205 MB')); await p.click('text=Use mobile data');
let c = await p.evaluate(() => window.__calls); ok('then all 191 are asked for', c[1][0] === 'get' && c[1][1] === 191 && c[1][2] === true);
await tell({ '0/texting-shortcuts': { s: 'here', on: true }, 'd/wiktionary': { s: 'going', p: 40 }, 'd/oewn': { s: 'waiting' } }); ok('progress shows', (await p.locator('.al-row', { hasText: 'Wiktionary' }).innerText()).includes('40%') && await p.locator('.al-bar').count() === 1);
await tell({ 'd/oewn': { s: 'waiting' }, '*': { s: 'waiting', why: 'Waiting for Wi-Fi' } }); ok('and what it waits for', (await top()).includes('Waiting for Wi-Fi'));
await p.click('.al-sum >> text=Pause'); await tell({ '0/texting-shortcuts': { s: 'here', on: true }, 'd/wiktionary': { s: 'failed', p: 40, why: 'The connection dropped at 40%' }, 'v/b333': { s: 'here', on: false } });
ok('a dropped one says why, and Carry on is there', (await p.locator('.al-row', { hasText: 'Wiktionary' }).innerText()).includes('dropped') && await p.locator('.al-sum button >> text=Carry on').count() === 1);
await p.click('[aria-label="Texting Shortcuts"]'); c = await p.evaluate(() => window.__calls); ok('a switch turns one off', JSON.stringify(c.at(-1)) === '["set",["0/texting-shortcuts"],false]');

await tab('Looks'); const inUse = { '0/texting-shortcuts': { s: 'here', on: true }, '0/arcade-cabinet': { s: 'here', on: true }, '0/sakura-breeze': { s: 'here', on: false } }; await tell(inUse); ok('a theme says it is in use', (await p.locator('.al-row', { hasText: 'Arcade Cabinet' }).innerText()).includes('In use'));

await p.locator('.al-more header').locator('text=Show').click(); ok('475 more themes, in packs', (await p.locator('.al-more').innerText()).includes('475') && await p.locator('.al-more .al-row').count() === 42);
await p.locator('.al-more .al-row', { hasText: 'Gradients' }).locator('text=Get').click(); ok('one pack is asked for by itself, with its own size', JSON.stringify((await p.evaluate(() => window.__calls)).at(-1)) === '["get",1,false]' && (await p.locator('.al-ask').innerText()).includes('4.3 MB')); await p.click('text=Wait for Wi-Fi');
await tell({ ...inUse, 'r/Gradients': { s: 'here', on: false } }); await p.locator('.al-more .al-row', { hasText: 'Gradients' }).locator('text=Remove').click(); ok('and it can be taken out again', JSON.stringify((await p.evaluate(() => window.__calls)).at(-1)) === '["set",["r/Gradients"],false]'); ok('packs are not counted among the 191', /of 191/.test(await top())); await tell(inUse);

// New, and back again
await p.waitForTimeout(900); const before = (await state()).doc; await to('Home'); await p.click('.pair >> text=Keyboards'); await p.click('.bd-new'); await p.fill('.bd-make input >> nth=0', 'Work'); await p.fill('.bd-make input >> nth=1', 'Trial'); await p.click('text=Save and start fresh'); await p.waitForSelector('.bd-one >> nth=1'); await p.waitForTimeout(1000);
s = await state(); const old = s.boards.find(x => x.name === 'Work');
ok('the old one is saved, whole', JSON.stringify(old.settings) === JSON.stringify(before.settings) && JSON.stringify(old.layouts) === JSON.stringify(before.layouts) && JSON.stringify(old.themes) === JSON.stringify(before.themes) && old.on.join() === '0/texting-shortcuts');
ok('the new one has every tool off but Settings', s.doc.settings.disabled_tools.value.split(',').length === 107 && !s.doc.settings.disabled_tools.value.split(',').includes('SETTINGS'));
c = await p.evaluate(() => window.__calls); ok('and add-ons off, none removed: a theme goes with the settings', JSON.stringify(c.at(-1)) === '["set",["0/texting-shortcuts"],false]');
ok('own layouts and themes are still there to pick', s.doc.layouts.length === before.layouts.length && s.doc.themes.length === before.themes.length);
await to('Size'); await p.locator('.sl-row .sq').last().click(); await p.click('nav .to-home'); await p.click('.pair >> text=Keyboards');
await p.locator('.bd-one', { hasText: 'Work' }).locator('text=Use').click(); await p.waitForTimeout(1300); s = await state();
ok('Use puts the old one back exactly', JSON.stringify(s.doc.settings) === JSON.stringify(before.settings) && JSON.stringify(s.doc.layouts) === JSON.stringify(before.layouts)); ok('and the new one kept its change', s.boards.find(x => x.name === 'Trial') && s.board === old.id);
await p.locator('.bd-one', { hasText: 'Trial' }).locator('text=Delete').click(); ok('delete asks once more', (await state()).boards.length === 2); await p.locator('.bd-one', { hasText: 'Trial' }).locator('text=Delete it').click(); await p.waitForTimeout(900); ok('then it goes', (await state()).boards.length === 1);

// What is not part of a keyboard stays as it is now, whichever one is in use.
const lock = { type: 'boolean', value: true }; await p.evaluate(([f, l]) => { const j = JSON.parse(f); j.sections.settings.app_lock_enabled = l; j.sections.settings.onboarding_done = l; window.__files.l = JSON.stringify(j); window.studio.on('file', JSON.stringify({ id: 'l', name: 'locked' })); }, [fs.readFileSync(MINI, 'utf8'), lock]); await p.waitForTimeout(300); await to('Home'); await p.click('.pair >> text=Keyboards'); await p.click('.bd-new'); await p.click('text=Save and start fresh'); await p.waitForTimeout(1200); s = await state();
ok('the app lock and first-time screens are left alone', s.doc.settings.app_lock_enabled?.value === true && s.doc.settings.onboarding_done?.value === true);

// A save that can't be read back changes nothing.
await p.evaluate(() => { window.Android.get = () => '{"boards":[]}'; }); const same = JSON.stringify((await state()).doc); await p.click('.bd-new'); await p.click('text=Save and start fresh'); await p.waitForSelector('text=could not be read back'); ok('a save that fails leaves the keyboard alone', JSON.stringify((await state()).doc) === same);
ok('no errors', errs.length === 0); if (errs.length) console.log(errs); await b.close();
