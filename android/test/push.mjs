// Runs push.sh and sign.sh against a stand-in for adb. `make test` runs it.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url)), PUSH = join(HERE, '../push.sh'), SIGN = join(HERE, '../sign.sh');
const has = c => spawnSync('sh', ['-c', `command -v ${c}`]).status === 0;
const boox = ['boox:5555', 'ONYX', 'NoteAir6C', 'B1'], s26 = ['192.168.1.9:41234', 'samsung', 'SM-S948B', 'R5'];

function setup(devices, { win, exe, state = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'push-')), bin = join(dir, 'bin'), fake = join(dir, 'fake');
  mkdirSync(bin); copyFileSync(join(HERE, 'adb'), join(bin, 'adb')); chmodSync(join(bin, 'adb'), 0o755);
  if (exe) { copyFileSync(join(HERE, 'adb'), join(bin, 'adb.exe')); chmodSync(join(bin, 'adb.exe'), 0o755); writeFileSync(join(bin, 'wslpath'), '#!/bin/sh\necho "W:$2"\n', { mode: 0o755 }); }
  const list = (root, ds, eol) => { mkdirSync(root, { recursive: true }); writeFileSync(join(root, 'devices'), ds.map(d => `${d[0]}\t${state[d[0]] ?? 'device'}${eol}\n`).join('')); for (const [s, maker, model, no] of ds) { mkdirSync(join(root, s)); writeFileSync(join(root, s, 'ro.product.manufacturer'), maker + eol); writeFileSync(join(root, s, 'ro.product.model'), model + eol); writeFileSync(join(root, s, 'ro.serialno'), no + eol); } };
  list(fake, devices, ''); if (win) list(join(fake, 'win'), win, '\r');
  const apk = join(dir, 'app.apk'); writeFileSync(apk, 'apk');
  const run = (env = {}) => { const r = spawnSync('bash', [PUSH], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}:/usr/bin:/bin`, HOME: dir, FAKE: fake, APK: apk, NO_SIGN: '1', WAIT: '0', ...env } }); return { ...r, out: r.stdout + r.stderr }; };
  const log = (w = '') => { const f = join(fake, w, 'log'); return existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n') : []; };
  return { run, log, fake, apk };
}
const did = (log, what) => log.filter(l => l.split('|')[2].startsWith(what)).map(l => l.split('|')[1]);

test('installs on the phone and opens the app, though the Boox is listed first', () => {
  const t = setup([boox, s26]), r = t.run();
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(did(t.log(), 'install'), [s26[0]]);
  assert.deepEqual(did(t.log(), 'shell am start'), [s26[0]]);
});
test('a phone listed twice, once by a name with a space in it, is one phone', () => {
  const t = setup([['adb-R5-abc (2)._adb-tls-connect._tcp', ...s26.slice(1)], s26]), r = t.run();
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(did(t.log(), 'install'), ['adb-R5-abc (2)._adb-tls-connect._tcp']);
});
test('with only the Boox connected it installs nothing and says what it saw', () => {
  const t = setup([boox]), r = t.run();
  assert.notEqual(r.status, 0);
  assert.deepEqual(did(t.log(), 'install'), []);
  assert.match(r.out, /NoteAir6C/);
});
test('a phone waiting for its allow prompt is named as such', () => {
  const t = setup([s26], { state: { [s26[0]]: 'unauthorized' } }), r = t.run();
  assert.notEqual(r.status, 0);
  assert.match(r.out, /192\.168\.1\.9:41234.*unauthorized/);
});
test('two phones of the same model need SERIAL, and SERIAL picks one', () => {
  const other = ['10.0.0.7:5555', 'samsung', 'SM-S948B', 'R6'], t = setup([s26, other]);
  assert.notEqual(t.run().status, 0);
  assert.deepEqual(did(t.log(), 'install'), []);
  assert.equal(t.run({ SERIAL: other[0] }).status, 0);
  assert.deepEqual(did(t.log(), 'install'), [other[0]]);
});
test('a copy signed with another key is left alone unless FRESH=1', () => {
  const t = setup([s26]); writeFileSync(join(t.fake, 'fail'), 'adb: failed to install app.apk: Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE: signatures do not match]\n');
  const r = t.run();
  assert.notEqual(r.status, 0);
  assert.deepEqual(did(t.log(), 'uninstall'), []);
  assert.match(r.out, /FRESH=1/);
  const f = t.run({ FRESH: '1' });
  assert.equal(f.status, 0, f.out);
  assert.deepEqual(did(t.log(), 'uninstall'), [s26[0]]);
});
test('any other failed install shows what adb said and starts nothing', () => {
  const t = setup([s26]); writeFileSync(join(t.fake, 'fail'), 'Failure [INSTALL_FAILED_INSUFFICIENT_STORAGE]\n');
  const r = t.run();
  assert.notEqual(r.status, 0);
  assert.match(r.out, /INSUFFICIENT_STORAGE/);
  assert.deepEqual(did(t.log(), 'shell am start'), []);
});
test('an app that closes at once fails the push and shows the crash', () => {
  const t = setup([s26]); writeFileSync(join(t.fake, 'crash'), 'FATAL EXCEPTION: main in com.goldstarti.wmstudio\n');
  const r = t.run();
  assert.notEqual(r.status, 0);
  assert.match(r.out, /FATAL EXCEPTION/);
});
test("uses Windows' adb when the phone is connected there and not in WSL", () => {
  const t = setup([], { win: [boox, s26], exe: true }), r = t.run();
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(did(t.log('win'), 'install'), [s26[0]]);
  assert.match(t.log('win').join('\n'), new RegExp(`install -r W:${t.apk}`));
});
test('a missing APK stops before the phone is touched', () => {
  const t = setup([s26]), r = t.run({ APK: '/nowhere/app.apk' });
  assert.notEqual(r.status, 0);
  assert.deepEqual(did(t.log(), 'install'), []);
});
test('finds the JDK and SDK in the usual home folders, newest first, and lets the environment win', () => {
  const home = mkdtempSync(join(tmpdir(), 'tools-')), put = f => { mkdirSync(join(home, f, '..'), { recursive: true }); writeFileSync(join(home, f), '#!/bin/sh\n', { mode: 0o755 }); };
  for (const f of ['android-sdk/build-tools/34.0.0/aapt2', 'android-sdk/build-tools/35.0.0/aapt2', 'jdk/jdk-9.0.1/bin/javac', 'jdk/jdk-17.0.21.1+2/bin/javac', 'other/bin/javac']) put(f);
  const bare = join(home, 'bare'); mkdirSync(bare); for (const c of ['bash', 'ls', 'sort', 'tail']) symlinkSync(execFileSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).trim(), join(bare, c));
  const find = (env = {}) => execFileSync('/bin/bash', ['-c', `. "${join(HERE, '../tools.sh')}"; command -v aapt2; command -v javac; echo "$ANDROID_HOME"`], { encoding: 'utf8', env: { PATH: bare, HOME: home, ...env } }).trim().split('\n').map(x => x.replace(home, '~'));
  assert.deepEqual(find(), ['~/android-sdk/build-tools/35.0.0/aapt2', '~/jdk/jdk-17.0.21.1+2/bin/javac', '~/android-sdk']);
  assert.equal(find({ JAVA_HOME: join(home, 'other') })[1], '~/other/bin/javac');
});
test('the signing key is made once, outside the repository, and readable only by its owner', { skip: !has('apksigner') || !has('keytool') || !has('aapt2') }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'sign-')), key = join(dir, 'key/signing.keystore'), env = { ...process.env, HOME: dir, STUDIO_KEYSTORE: key }, jar = process.env.RES_JAR || process.env.ANDROID_JAR;
  if (!jar) return;
  execFileSync('aapt2', ['link', '-o', join(dir, 'raw.apk'), '--manifest', join(HERE, 'tiny.xml'), '-I', jar]);
  const sign = o => { execFileSync('bash', [SIGN, join(dir, 'raw.apk'), join(dir, o)], { env }); return /certificate SHA-256 digest: (\w+)/.exec(execFileSync('apksigner', ['verify', '--min-sdk-version', '30', '--print-certs', join(dir, o)], { encoding: 'utf8' }))[1]; };
  assert.equal(sign('a.apk'), sign('b.apk'));
  assert.equal(statSync(key).mode & 0o077, 0);
  assert.equal(statSync(key + '.pass').mode & 0o077, 0);
  assert.equal(execFileSync('git', ['status', '--porcelain', '--', '..'], { cwd: HERE, encoding: 'utf8' }).includes('keystore'), false);
});
