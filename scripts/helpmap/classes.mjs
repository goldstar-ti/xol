// file: scripts/helpmap/classes.mjs
// Step 5: sort a key into credential, internal or yours. Credentials never get help text.
import { readFileSync } from 'node:fs';

const secret = new RegExp(readFileSync(new URL('../../src/lib/personal.ts', import.meta.url), 'utf8').match(/SECRET = \/(.*)\/;/)[1]);
const WORDS = /(?:^|_)(?:api_?key|token|secret|credentials?|bearer)(?:_|$)|_key_id$|_(?:user|username|auth)$/;
// Whole name parts that name a credential, wherever the key is edited.
const NAMED = /(?:^|_)(?:account|login|email|pass|passcode|pw|pat)(?:_|$)/;
const ALWAYS = /(?:password|passphrase|secret|token)$/;
const TEXT = /^(?:TextFieldSetting|ApiKeyField|StoredTextField|SheetField|DialogField|ControlSetting)$/;
const STATE = [
  [/_version$/, 'a version counter the app bumps when it migrates or reloads data'],
  [/(?:^|_)last_|_last$/, 'remembers the last thing used'],
  [/_(?:done|settled|shown|seen|dismissed)$|^onboarding_/, 'a first-run or shown-once flag'],
  [/_shuffled_at(?:_elapsed)?$|_recents?$|^recent_|_marks$|_achievements$|_result$/, 'a timestamp, history or tally the app keeps for itself'],
  [/_(?:x|y)$|_(?:y|x)_bias$|_snap$/, 'a position the app saves when the user drags a control'],
];

export function classify(key, type, row) {
  const strLike = type === 'string' || type === 'stringSet';
  // A password, passphrase, secret or token is a credential whatever row edits it; `_key` names also cover choices, so those need a text row.
  if (strLike && (ALWAYS.test(key) || NAMED.test(key))) return { cls: 'credential', why: 'holds a password, secret, token or account name' };
  if (strLike && (secret.test(key) || WORDS.test(key)) && (!row || !row.comp || TEXT.test(row.comp)))
    return { cls: 'credential', why: 'holds a key, token, password or account name' };
  if (row) return { cls: 'yours' };
  const s = STATE.find(([re]) => re.test(key));
  return s ? { cls: 'internal', why: s[1] } : null;
}

const RUNTIME_FILE = /^(?:\w*Service|\w*Controller|\w*State|\w*Runner|\w*Worker|\w*Receiver)\.kt$/;

// A key with no row is internal when its own setters are called only by the keyboard itself, never by a settings screen.
export function usage(appFiles, shared) {
  const names = new Map();
  return (key, tr) => {
    const set = [...(tr?.setters ?? [])].filter(s => /^set[A-Z]/.test(s) && (shared.setters.get(s) ?? 1) <= 2);
    if (!set.length) return null;
    const users = new Set();
    for (const s of set) {
      if (!names.has(s)) names.set(s, appFiles.filter(f => new RegExp(`\\b${s}\\(`).test(f.text)).map(f => f.rel));
      names.get(s).forEach(r => users.add(r));
    }
    const list = [...users];
    if (!list.length || !list.every(r => RUNTIME_FILE.test(r.split('/').pop()))) return null;
    return { cls: 'internal', why: `${set.join(', ')} is called only from ${list.map(r => r.split('/').pop()).sort().join(', ')}, which are not settings screens` };
  };
}
