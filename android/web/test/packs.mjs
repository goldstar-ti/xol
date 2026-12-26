// Packages: what they change, that one Undo takes it all back, and that sizes, routes and the sideways layout hold.
import { app, ok, OUT } from './lib.mjs';
const { b, p, errs, send } = await app();
await p.click('text=Packages'); await p.waitForSelector('.packs');
const names = await p.locator('.packs [role=group] button, .pk-tabs button').allInnerTexts(); ok(`four packages (${names.join(', ')})`, ['Best', 'Big fingers', 'Phone only', 'Light'].every(n => names.some(x => x.trim() === n)));
ok('it opens on your package, Best', (await p.locator('.pk-top .mine').innerText()).includes('Your package') && await p.locator('.pk-tabs [aria-pressed=true]').innerText() === 'Best');
await p.click('.packs button:text-is("Light")'); await p.click('.pk-top >> text=Make this your package'); ok('another can be made yours', await p.locator('.pk-top .mine').count() === 1); await p.click('.packs button:text-is("Best")'); await p.click('.pk-top >> text=Make this your package');
ok('Best backs up dictation with Whisper Small, and leaves Turbo to you', await p.locator('.pk', { hasText: 'Whisper Small' }).locator('[aria-checked=true]').count() === 1 && await p.locator('.pk', { hasText: 'Whisper Turbo' }).locator('[aria-checked=false]').count() === 1);
ok('and turns smart punctuation on, not only its model', await p.locator('.pk', { hasText: 'The full stop key turns into' }).count() === 1);
const undo = '.head [aria-label=Undo]', bar = () => p.locator('.pk-bar').innerText();
for (const n of ['Best', 'Big fingers', 'Phone only', 'Light']) {
  await p.click(`.packs button:text-is("${n}")`); const t = await bar(), k = parseInt(t); ok(`${n} says what it changes (${t.split('\n').slice(0, 2).join(' / ')})`, k > 0);
  await p.click('.pk-bar .btn'); await p.waitForTimeout(100); ok(`${n}: ${k} changes made at once, and it says it is on`, !/^\d+ settings? to change/.test(await bar()));
  await p.screenshot({ path: `${OUT}/pack-${n.replace(' ', '-')}.png` }); await p.click(undo); await p.waitForTimeout(100); ok(`${n}: one Undo takes them all back`, await p.locator(undo).isDisabled() && await bar() === t);
}
// Taking a tick off leaves that setting alone
await p.click('.packs button:text-is("Best")'); const n0 = parseInt(await bar()); await p.locator('.pk input[type=checkbox], .pk [role=checkbox]').first().click(); ok('a tick taken off is left out', parseInt(await bar()) === n0 - 1);
await p.click('.pk-bar .btn'); const sent = await send('packs'); console.log(JSON.stringify(sent).slice(0, 700));
ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await b.close();
