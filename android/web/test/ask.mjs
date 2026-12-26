// Asking. Every built-in answer is done both ways: by the button, and by hand, pressing what the ring points at. Both must end in the same layout and settings, and one Undo must take back the first.
import { app, ok, to } from './lib.mjs';
const QS = ['How do I add a new row?', 'Make the keys taller', 'Add an exclamation mark next to the full stop', 'Put é on a hold of e', 'Put ~ on a hold of n', 'Turn the number row off', 'Space out the toolbar buttons', 'delete the q key', 'I want a dark theme', 'bigger letters please', 'arrow keys', 'wider gaps between keys', 'show the number row'];
// Four phones at once, each with its share of the questions.
let same = 0, all = 0, bad = [], hand = 0, set = 0;
const part = async qs => {
const { b, p, errs } = await app();
const state = () => p.evaluate(() => { const s = JSON.parse(window.__state); return JSON.stringify([s.doc.layouts.map(l => ({ ...l, id: 0 })), s.doc.settings, s.doc.themes.map(t => ({ ...t, id: 0 }))]); }), settle = () => p.waitForTimeout(900);
const ask = async q => { if (!await p.locator('#ask').count()) { await to(p, 'Home'); await p.click('.how'); } await p.fill('#ask', q); await p.keyboard.press('Enter'); await p.waitForTimeout(60); };
const undo = async () => { await to(p, 'Keys'); for (let i = 0; i < 60 && await p.locator('.head [aria-label=Undo]').isEnabled(); i++) await p.click('.head [aria-label=Undo]'); };
await to(p, 'Keys'); await p.click('.panel >> text=New row'); await undo(); await settle(); const fresh = await state();
const say = () => p.locator('.tour b').innerText();
for (const q of qs) {
  await ask(q); const n = await p.locator('.plan').count(); if (!n) { bad.push(`${q}: no answer`); continue; }
  for (let i = 0; i < n; i++) {
    all++; await ask(q); const name = await p.locator('.plan h3').nth(i).innerText(); await p.locator('.plan').nth(i).locator('text=Do it for me').click(); await settle(); const done = await state(), changed = done !== fresh; if (!changed && /already/.test(await p.locator('.toast').innerText().catch(() => ''))) { set++; all--; await p.click('.sheet [aria-label=Close]'); continue; }
    await to(p, 'Keys'); if (changed) await p.click('.head [aria-label=Undo]'); await settle(); const back = await state() === fresh; await undo();
    await ask(q); await p.locator('.plan').nth(i).locator('text=Show me how').click(); let last = '', stuck = 0, k = 0;
    for (; k < 90 && await p.locator('.tour').count(); k++) {
      const s = await say().catch(() => ''); if (!s) break; stuck = s === last ? stuck + 1 : 0; last = s; if (stuck > 5) break;
      const ring = await p.locator('.tour-ring').boundingBox().catch(() => null), typed = /^(?:Type) (.+?) here$/.exec(s), slide = /^Set |\bout\b/.test(s);
      if (typed && ring) { await p.mouse.click(ring.x + ring.width / 2, ring.y + ring.height / 2); await p.keyboard.press('Control+A'); await p.keyboard.type(typed[1]); hand++; }
      else if (ring && !slide && !/^Hold|^Type what/.test(s)) { await p.mouse.click(ring.x + ring.width / 2, ring.y + ring.height / 2); hand++; }
      else if (s.startsWith('Type what')) { await p.click('.tour >> text=Stop'); break; }
      else await p.click('.tour >> text=Do this step');
      await p.waitForTimeout(280);
    }
    await settle(); const end = await state(), eq = end === done; if (eq && changed && back) same++; else bad.push(`${q} / ${name}: ${!changed ? 'changed nothing' : !back ? 'one undo did not take it back' : `by hand differs, stopped at "${last}" after ${k}`}`);
    if (await p.locator('.tour').count()) await p.click('.tour >> text=Stop'); await undo();
  }
}
return { b, p, errs, ask, settle };
};
const [{ b, p, errs, ask, settle }, ...rest] = await Promise.all([0, 1, 2, 3].map(i => part(QS.filter((_, n) => n % 4 === i))));
ok(`${same} of ${all} answers end the same by button and by hand (${hand} real presses, ${set} already so)`, same === all); bad.forEach(x => console.log('  ', x));
// Claude's side, with a stand-in: in the app the question is handed over and the reply pasted back
await p.evaluate(() => { window.Android.ask = t => { window.__asked = t; return ''; }; window.Android.clip = () => window.__clip; });
await ask('swap my tab to a clipboard tool'); await p.click('.said-list >> text=Ask Claude'); const text = await p.evaluate(() => window.__asked);
ok(`the question carries the layout and matching settings (${text.length} characters)`, /r1: q/.test(text) && /clipboard/.test(text) && text.endsWith('They ask: swap my tab to a clipboard tool') && !/undefined|\[object/.test(text));
const paste = async t => { await p.evaluate(x => { window.__clip = x; }, t); await p.click('.said-list >> text=Paste the reply'); await p.waitForTimeout(80); };
await paste('no answer at all'); ok('a reply with no answer in it is turned away', await p.locator('.toast').innerText().then(t => /no answer/.test(t)));
await paste('Here you go:\n```json\n' + JSON.stringify({ say: 'This adds a <b>row</b>.', options: [{ name: 'Brackets', moves: [{ do: 'row', at: 1, keys: [{ shows: '(' }, { shows: ')', hold: [']', '}'] }, { does: 'emoji', width: 99 }] }, { do: 'set', key: 'key_height', value: 9999 }] }, { name: 'Bad', moves: [{ do: 'set', key: 'no_such_setting', value: 1 }] }, { name: 'Worse', moves: [{ do: 'run', code: 'alert(1)' }] }] }) + '\n```');
ok('only changes this app knows are offered, as plain text', await p.locator('.plan').count() === 1 && (await p.locator('.asked').innerText()).includes('<b>row</b>'));
await p.click('.plan >> text=Do it for me'); await settle(); const doc = await p.evaluate(() => JSON.parse(window.__state).doc), top = doc.layouts[0].layers.letters.rows[0];
ok(`numbers are kept in range (${top.map(k => k.width)}, ${doc.settings.key_height.value})`, top.length === 3 && top[2].width === 12 && top[2].action.type === 'emoji' && doc.settings.key_height.value === 100);
// The Back button ends the steps first, and the card never sits on the thing it points at
await to(p, 'Home'); await p.click('.how'); await p.fill('#ask', 'Space out the toolbar buttons'); await p.keyboard.press('Enter'); await p.locator('.plan >> text=Show me how').first().click(); let over = 0, seen = 0;
for (let k = 0; k < 12 && await p.locator('.tour').count(); k++) { await p.waitForTimeout(300); const [r, c] = await Promise.all(['.tour-ring', '.tour'].map(x => p.locator(x).boundingBox({ timeout: 300 }).catch(() => null))); if (r && c) { seen++; if (r.y < c.y + c.height && c.y < r.y + r.height) over++; } if (k < 3) await p.click('.tour >> text=Do this step'); else break; }
ok(`the card keeps clear of what it points at (${over} of ${seen})`, seen > 2 && !over);
await p.evaluate(() => window.studio.back()); await p.waitForTimeout(100); ok('Back ends the steps', !await p.locator('.tour').count());
// On claude.ai, Claude answers here. A stand-in gives a good answer, a poor one and a refusal.
{ const a = await app(), q = a.p; await q.evaluate(() => { const n = window.__n = []; window.claude = { use: async () => ({ limits: async () => ({ tools: {} }), json: async (text, o) => { n.push([text.length, await o.tools[0].execute({ words: 'toolbar height' })]); if (n.length === 1) return { say: 'One change.', options: [{ name: 'Taller toolbar', moves: [{ do: 'set', key: 'toolbar_height', value: 50 }] }] }; if (n.length === 2) return { say: 'Try this.', options: [{ name: 'x', moves: [{ do: 'set', key: 'nope', value: 1 }] }] }; throw Object.assign(new Error('x'), { code: 'rate_limited' }); } }) }; });
  const go = async t => { await q.fill('#ask', t); await q.keyboard.press('Enter'); await q.waitForTimeout(250); }; await q.click('.how'); await go('could the strip be a bit roomier'); const n = await q.evaluate(() => window.__n);
  ok('Claude can look settings up, and its answer gets both buttons', /toolbar_height/.test(n[0][1]) && await q.locator('.plan >> text=Do it for me').count() === 1 && await q.locator('.plan >> text=Show me how').count() === 1);
  await go('and something odd'); ok('a change this app does not have is never offered', !await q.locator('.plan').count() && /could not use/.test(await q.locator('.asked').innerText())); await go('once more'); ok('a limit is said in plain words', /at its limit/.test(await q.locator('.warn').innerText())); rest.push(a); }
errs.push(...rest.flatMap(r => r.errs)); ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await Promise.all([b, ...rest.map(r => r.b)].map(x => x.close()));
