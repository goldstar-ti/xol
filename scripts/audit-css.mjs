// file: scripts/audit-css.mjs
// Fails when a declaration in src/app.css is overridden by another rule. Serves dist/ under /xol/,
// opens each fixture and tab in headless Chrome, and checks every app declaration against computed style.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { layoutCheck, settleCheck } from './audit-layout.mjs';
import { spacingCheck } from './audit-spacing.mjs';

const split = (s, sep) => {
  const out = []; let depth = 0, at = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++; else if (s[i] === ')') depth--;
    else if (s[i] === sep && !depth) { out.push(s.slice(at, i).trim()); at = i + 1; }
  }
  return [...out, s.slice(at).trim()].filter(Boolean);
};

const rules = readFileSync('src/app.css', 'utf8').split('\n').flatMap((text, i) => {
  const line = text.replace(/\/\*.*?\*\//g, '').trim();
  if (!line) return [];
  const m = /^(.+?)\s*\{(.*)\}$/.exec(line);
  if (!m) throw new Error(`src/app.css:${i + 1} is not a one-line rule, so the audit cannot name it.`);
  const decls = split(m[2], ';').map(d => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]);
  return split(m[1], ',').map(selector => ({ line: i + 1, selector, decls }));
});

const allowed = new Set([...readFileSync('docs/AUDIT.md', 'utf8').matchAll(/^- `([^`]+)` `([^`]+)`/gm)].map(m => `${m[1]} ${m[2]}`));
const ghostOk = [...readFileSync('docs/AUDIT.md', 'utf8').matchAll(/^- ghost `([^`]+)`/gm)].map(m => m[1]);
const fixtures = readdirSync('fixtures/public').filter(f => f.endsWith('.json'));

function probe(rules, fixtures, ghostOk, layoutCheck, settleCheck, spacingCheck) {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async f => { for (let i = 0; i < 400 && !f(); i++) await wait(25); if (!f()) throw new Error('timed out'); };
  const snap = (el, p) => { const cs = getComputedStyle(el), o = { [p]: cs.getPropertyValue(p) }; for (const k of cs) o[k] = cs.getPropertyValue(k); return o; };
  const name = el => el.tagName.toLowerCase() + [...el.classList].map(c => `.${c}`).join('');
  const found = new Map(), fails = new Map(), layout = new Set();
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
  const sweep = (where) => { layoutCheck(where, ghostOk).concat(spacingCheck(where)).forEach(m => layout.add(m)); rules.forEach(r => {
    let list = [];
    try { list = [...document.querySelectorAll(r.selector)]; } catch { return; }
    if (list.length) found.set(`${r.line} ${r.selector}`, true);
    list.slice(0, 20).forEach(el => check(r, el));
  }); };
  return (async () => {
    await until(() => document.querySelector('input[type=file]'));
    sweep('start');
    for (const f of fixtures) {
      const text = await (await fetch(`/xol/__fx/${f}`)).text(), dt = new DataTransfer();
      dt.items.add(new File([text], f, { type: 'application/json' }));
      const input = document.querySelector('input[type=file]');
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(300);
      for (const tab of ['Layouts', 'Themes', 'Settings', 'Changes']) {
        document.querySelector(`nav button[aria-label="${tab}"]`).click();
        await wait(300);
        sweep('start');
      }
      document.querySelector('nav button[aria-label="Layouts"]').click();
      await wait(300);
      const keys = [...document.querySelectorAll('.xo-key')], press = (el, o) => ['pointerdown', 'pointerup'].forEach(t => el?.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, ...o })));
      for (const [n, el, o] of [[1, keys[0], {}], [2, keys[1], { ctrlKey: true }]]) {
        if (!el) break;
        press(el, o); await wait(300);
        if (!/selected/.test(document.querySelector('.xo-widget-body h2')?.textContent ?? '')) layout.add(`start: ${f} did not select ${n} key for the Inspector sweep`);
        sweep('start');
      }
      press(document.querySelector('.xo-board'), {}); await wait(100);
      const names = [...document.querySelectorAll('button[aria-expanded]')].find(b => b.textContent === 'Name options');
      if (names) { names.click(); await wait(300); sweep('start'); names.click(); await wait(100); }
      if (f === fixtures[0]) {
        document.querySelector('nav button[aria-label="Layouts"]').click();
        await wait(300);
        (await settleCheck('start')).forEach(m => layout.add(m));
      }
    }
    return { layout: [...layout], fails: [...fails.values()], unmatched: rules.filter(r => !found.has(`${r.line} ${r.selector}`)).length, total: rules.length };
  })();
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const script = `<script>(${probe})(${JSON.stringify(rules)}, ${JSON.stringify(fixtures)}, ${JSON.stringify(ghostOk)}, ${layoutCheck}, ${settleCheck}, ${spacingCheck}).then(r => r, e => ({ error: String(e) })).then(r => { const p = document.createElement('pre'); p.id = 'audit'; p.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(r)))); document.body.append(p); });</script>`;
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.startsWith('/xol/__fx/') ? join('fixtures/public', path.slice(10)) : join('dist', path.replace(/^\/xol\/?/, '') || 'index.html');
  if (!existsSync(file) || file.includes('..') || !path.startsWith('/xol/')) return res.writeHead(404).end();
  let body = readFileSync(file);
  if (file === join('dist', 'index.html')) body = body.toString().replace('</body>', `${script}</body>`);
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
});

const cache = join(homedir(), '.cache/ms-playwright');
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', ...(existsSync(cache) ? readdirSync(cache).filter(d => d.startsWith('chromium-')).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(p => p && existsSync(p));
if (!chrome) throw new Error('No Chrome found. Set CHROME to a Chrome or Chromium binary, or install google-chrome.');
if (!existsSync('dist/index.html')) throw new Error('dist/ is missing. Run npm run build first.');

// The probe runs in real time over the DevTools protocol. It used to run under --virtual-time-budget with
// --dump-dom, where timers race ahead of rendering: a ResizeObserver could miss a whole wait, so the settle
// check saw stale frames as flicker on CI, and locally Chrome dumped the page before the probe had finished.
async function probeAt(width, url) {
  const proc = spawn(chrome, ['--headless', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=0', `--window-size=${width},900`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let log = '';
  try {
    const ws = await new Promise((ok, fail) => {
      proc.stderr.on('data', d => { log += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(log); if (m) ok(m[1]); });
      proc.on('exit', () => fail(new Error(`Chrome exited before it opened DevTools.\n${log.slice(-600)}`)));
    });
    const targets = await (await fetch(`http://${new URL(ws).host}/json/list`)).json(), page = targets.find(t => t.type === 'page');
    const sock = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map(); let id = 0;
    await new Promise((ok, fail) => { sock.onopen = ok; sock.onerror = () => fail(new Error('Could not reach the page over DevTools.')); });
    sock.onmessage = e => { const msg = JSON.parse(e.data); waiting.get(msg.id)?.(msg); waiting.delete(msg.id); };
    const send = (method, params = {}) => new Promise(ok => { waiting.set(++id, ok); sock.send(JSON.stringify({ id, method, params })); });
    await send('Page.navigate', { url });
    for (const until = Date.now() + 600000; Date.now() < until; await new Promise(r => setTimeout(r, 500))) {
      const v = (await send('Runtime.evaluate', { expression: "document.getElementById('audit')?.textContent ?? ''" })).result?.result?.value;
      if (v) return sock.close(), v;
    }
    throw new Error(`The probe produced no result in 10 minutes at ${width} wide.\n${log.slice(-600)}`);
  } finally { if (proc.exitCode === null) { proc.kill(); await new Promise(r => proc.once('exit', r)); } }   // the next width reuses the profile, so wait for its lock to go
}

await new Promise(r => server.listen(0, '127.0.0.1', r));
const profile = mkdtempSync(join(tmpdir(), 'xol-audit-'));
const result = { layout: [], fails: [], unmatched: 0, total: rules.length };
for (const width of [1280, 1920]) {
  const text = await probeAt(width, `http://127.0.0.1:${server.address().port}/xol/`);
  const r = JSON.parse(Buffer.from(text, 'base64').toString('utf8'));
  if (r.error) throw new Error(`The probe failed at ${width} wide: ${r.error}`);
  result.layout.push(...r.layout.map(l => `${width} wide, ${l}`));
  result.fails.push(...r.fails.filter(f => !result.fails.some(g => g.line === f.line && g.selector === f.selector && g.prop === f.prop)));
  result.unmatched = Math.max(result.unmatched, r.unmatched);
}
server.close(); rmSync(profile, { recursive: true, force: true });

const bad = result.fails.filter(f => !allowed.has(`${f.selector} ${f.prop}`));
for (const f of bad) console.error(`src/app.css:${f.line} ${f.selector} { ${f.prop} } is overridden on ${f.el}\n    ${f.changes.join('\n    ')}`);
console.log(`${result.total - result.unmatched} of ${result.total} selectors matched an element, ${result.unmatched} matched none. ${result.fails.length - bad.length} allowed overrides, ${bad.length} failures.`);
for (const l of result.layout) console.error(l);
console.log(`${result.layout.length} layout failures.`);
process.exit(bad.length || result.layout.length ? 1 : 0);
