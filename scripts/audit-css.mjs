// file: scripts/audit-css.mjs
// Fails when a declaration in an app-layer file (src/app.css and the files src/styles/index.css imports into layer app) is overridden by another rule. Serves dist/ under /xol/,
// opens each fixture on the one screen, with every hidden card shown, in headless Chrome, and checks every app declaration against computed style.
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { probeAt } from './audit-chrome.mjs';
import { galleryCheck, gallerySource } from './audit-gallery.mjs';
import { layoutCheck, settleCheck } from './audit-layout.mjs';
import { contrastCheck } from './audit-contrast.mjs';
import { dataStep } from './audit-data.mjs';
import { rules } from './audit-rules.mjs';
import { spacingCheck } from './audit-spacing.mjs';
import { titleCheck } from './audit-title.mjs';

const counters = ['shell bands', 'flush boxes', 'stack margins', 'equal rows', 'equal widths', 'control heights', 'button borders', 'inspector sweeps', 'settle samples', 'drag handles', 'scene heights', 'data viewers', 'contrast checks', 'title checks'];
const allowed = new Set([...readFileSync('docs/AUDIT.md', 'utf8').matchAll(/^- `([^`]+)` `([^`]+)`/gm)].map(m => `${m[1]} ${m[2]}`));
const spaceOk = Object.fromEntries(['margin', 'flush'].map(k => [k, [...readFileSync('docs/AUDIT.md', 'utf8').matchAll(new RegExp(`^- ${k} \`([^\`]+)\``, 'gm'))].map(m => m[1])]));
const fixtures = readdirSync('fixtures/public').filter(f => f.endsWith('.json'));

function probe(rules, fixtures, spaceOk, counters, layoutCheck, settleCheck, spacingCheck, dataStep, contrastCheck, titleCheck) {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async f => { for (let i = 0; i < 400 && !f(); i++) await wait(25); if (!f()) throw new Error('timed out'); };
  const snap = (el, p) => { const cs = getComputedStyle(el), o = { [p]: cs.getPropertyValue(p) }; for (const k of cs) o[k] = cs.getPropertyValue(k); return o; };
  const name = el => el.tagName.toLowerCase() + [...el.classList].map(c => `.${c}`).join('');
  const n = Object.fromEntries(counters.map(k => [k, 0])), found = new Map(), fails = new Map(), layout = new Set();
  const style = document.createElement('style');
  style.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
  document.head.append(style);
  const check = (r, el) => {
    for (const [p, v] of r.decls) {
      const key = `${r.line} ${r.selector} ${p}`;
      if (fails.has(key)) continue;
      const before = snap(el, p), old = el.style.getPropertyValue(p), pri = el.style.getPropertyPriority(p);
      el.style.setProperty(p, v, 'important');
      const after = snap(el, p);
      old ? el.style.setProperty(p, old, pri) : el.style.removeProperty(p);
      const changes = Object.keys(after).filter(k => after[k] !== before[k]).map(k => `${k}: ${before[k]} -> ${after[k]}`);
      if (changes.length) fails.set(key, { line: r.line, selector: r.selector, prop: p, el: name(el), changes: changes.slice(0, 4) });
    }
  };
  const sweep = (where) => { layoutCheck(where, n).concat(spacingCheck(where, n, spaceOk), titleCheck(where, n)).forEach(m => layout.add(m)); rules.forEach(r => {
    let list = [];
    try { list = [...document.querySelectorAll(r.selector)]; } catch { return; }
    if (list.length) found.set(`${r.line} ${r.selector}`, true);
    list.slice(0, 20).forEach(el => check(r, el));
  }); };
  return (async () => {
    await until(() => document.querySelector('input[type=file]'));
    // The seed script left a saved session, so the page opens with the resume notice over the drop area.
    for (let i = 0; i < 80 && !document.querySelector('.xo-notice'); i++) await wait(25);
    if (!document.querySelector('.xo-notice')) layout.add('start: no resume notice, so the notice spacing went unchecked; see the seed script in scripts/audit-css.mjs');
    sweep('start');
    const fail = async where => {   // a file that is not JSON shows the error notice, over the drop area or over the stage
      const dt = new DataTransfer(), input = document.querySelector('input[type=file]');
      dt.items.add(new File(['{'], 'broken.json', { type: 'application/json' }));
      input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(300);
      if (!document.querySelector('.xo-notice')) layout.add(`${where}: a broken file showed no error notice`);
      sweep(where);
    };
    await fail('error');
    for (const f of fixtures) {
      const text = await (await fetch(`/xol/__fx/${f}`)).text(), dt = new DataTransfer();
      dt.items.add(new File([text], f, { type: 'application/json' }));
      const input = document.querySelector('input[type=file]');
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(300);
      for (let b; (b = document.querySelector('.xo-shelf button'));) { b.click(); await wait(50); }
      await wait(300);
      sweep('start');
      const keys = [...document.querySelectorAll('.xo-key')], selected = [], press = (el, o) => ['pointerdown', 'pointerup'].forEach(t => el?.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, ...o })));
      for (const [k, el, o] of keys.length ? [[1, keys[0], {}], [2, keys[1], { ctrlKey: true }]] : []) {
        press(el, o); await wait(300);
        if (el) selected.push(k);
        if (![...document.querySelectorAll('.xo-widget-body h2')].some(h => /selected/.test(h.textContent))) layout.add(`start: ${f} did not select ${k} key for the Inspector sweep`);
        sweep('start');
      }
      if (keys.length && selected.length < 2) layout.add(`start: ${f} has ${keys.length} keys, so the Inspector sweep needs two`);
      n['inspector sweeps'] += selected.length === 2;
      press(document.querySelector('.xo-board'), {}); await wait(100);
      const names = [...document.querySelectorAll('button[aria-expanded]')].find(b => b.textContent === 'Name options');
      if (names) { names.click(); await wait(300); sweep('start'); names.click(); await wait(100); } else layout.add(`start: ${f} has no Name options button for the dialog sweep`);
      if (innerWidth < 1600) {   // every colour mode on every keyboard tab, at one width
        const html = document.documentElement, mode = html.dataset.theme, frame = () => new Promise(requestAnimationFrame), tabs = [...document.querySelectorAll('.xo-tab:not(.xo-tab-add)')], was = tabs.find(t => t.getAttribute('aria-pressed') === 'true');
        for (const tab of tabs.length ? tabs : [null]) {
          if (tab) { tab.click(); await wait(100); }
          for (const m of ['light', 'colourful-light', 'dark', 'colourful-dark']) { html.dataset.theme = m; await frame(); await frame(); contrastCheck(`${f}${tab ? ` ${tab.textContent.trim()}` : ''}`, n).forEach(x => layout.add(x)); }
        }
        if (mode === undefined) delete html.dataset.theme; else html.dataset.theme = mode;
        was?.click(); await wait(100);
      }
      await dataStep(wait, sweep, layout, n);
      if (f === fixtures[0]) {
        (await settleCheck('start', n)).forEach(m => layout.add(m));
        await fail('error');
      }
    }
    return { layout: [...layout], fails: [...fails.values()], matched: [...found.keys()], counts: n };
  })();
}

// Runs before the app: replaces the app's IndexedDB with one holding a saved session, so the app offers to resume it.
// Requests on one database run in order, so the app's own open waits until the seed has written.
const seed = `<script>indexedDB.deleteDatabase('xol'); const r = indexedDB.open('xol', 1); r.onupgradeneeded = () => r.result.createObjectStore('s').put({ format: 'xol-session', version: 1, file: 'seed.wmlayouts.json', doc: null, base: null, versions: [], opaque: null }, 'session'); r.onsuccess = () => r.result.close();</script>`;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const script = `<script>(${probe})(${JSON.stringify(rules)}, ${JSON.stringify(fixtures)}, ${JSON.stringify(spaceOk)}, ${JSON.stringify(counters)}, ${layoutCheck}, ${settleCheck}, ${spacingCheck}, ${dataStep}, ${contrastCheck}, ${titleCheck}).then(r => r, e => ({ error: String(e) })).then(r => { const p = document.createElement('pre'); p.id = 'audit'; p.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(r)))); document.body.append(p); });</script>`;
// The probe and the seed are inline scripts, which the page's content-security policy forbids, so the audit serves the page without that one meta tag.
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.startsWith('/xol/__fx/') ? join('fixtures/public', path.slice(10)) : join('dist', path.replace(/^\/xol\/?/, '') || 'index.html');
  if (!existsSync(file) || file.includes('..') || !path.startsWith('/xol/')) return res.writeHead(404).end();
  let body = readFileSync(file);
  if (file === join('dist', 'index.html')) body = body.toString().replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace('<head>', `<head>${req.url.endsWith('?gallery') ? '' : seed}`).replace('</body>', `${req.url.endsWith('?gallery') ? gallerySource() : script}</body>`);
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
});

if (!existsSync('dist/index.html')) throw new Error('dist/ is missing. Run npm run build first.');

await new Promise(r => server.listen(0, '127.0.0.1', r));
const profile = mkdtempSync(join(tmpdir(), 'xol-audit-'));
const result = { layout: [], fails: [] }, matched = new Set(), counts = Object.fromEntries(counters.map(k => [k, 0]));
for (const width of [1280, 1920]) {
  const text = await probeAt(profile, width, `http://127.0.0.1:${server.address().port}/xol/`);
  const r = JSON.parse(Buffer.from(text, 'base64').toString('utf8'));
  if (r.error) throw new Error(`The probe failed at ${width} wide: ${r.error}`);
  result.layout.push(...r.layout.map(l => `${width} wide, ${l}`));
  result.fails.push(...r.fails.filter(f => !result.fails.some(g => g.line === f.line && g.selector === f.selector && g.prop === f.prop)));
  r.matched.forEach(k => matched.add(k));
  counters.forEach(k => { counts[k] += r.counts[k]; });
}
result.layout.push(...await galleryCheck(profile, `http://127.0.0.1:${server.address().port}/xol/`));
server.close(); rmSync(profile, { recursive: true, force: true });

result.unmatched = rules.filter(r => !matched.has(`${r.line} ${r.selector}`)).length; result.total = rules.length;
for (const k of counters) if (!counts[k]) result.layout.push(`The ${k} check examined nothing in any fixture or width, so it proves nothing. Check its selector and the fixtures.`);
const bad = result.fails.filter(f => !allowed.has(`${f.selector} ${f.prop}`));
for (const f of bad) console.error(`${f.line} ${f.selector} { ${f.prop} } is overridden on ${f.el}\n    ${f.changes.join('\n    ')}`);
console.log(`${result.total - result.unmatched} of ${result.total} selectors matched an element, ${result.unmatched} matched none. ${result.fails.length - bad.length} allowed overrides, ${bad.length} failures.`);
for (const l of result.layout) console.error(l);
console.log(`${result.layout.length} layout failures.`);
process.exit(bad.length || result.layout.length ? 1 : 0);
