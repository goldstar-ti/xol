// Answers to "how do I...". The common ones are built in and work offline. Anything else goes to Claude, which gets the question, the layout and the settings that match, and answers in moves (plan.ts).
import { layerNames, ROWS, allLayouts, allThemes, type Row } from './core/doc';
import type { Key, Layer } from './core/types';
import { ACTIONS } from './data/demos';
import { P, valOf } from './find';
import { check, findKey, nowLayer, type Answer, type Move, type Option } from './plan';
import { layoutNow, st } from './state';
import { PARTS as COLOURS } from './theme';

export const EXAMPLES = ['How do I add a new row?', 'Make the keys taller', 'Add an exclamation mark next to the full stop', 'Put ~ on a hold of n', 'Turn the number row off', 'Space out the toolbar buttons'];

// ---- built-in answers
const opt = (name: string, ...moves: Move[]): Option => ({ name, moves });
const set = (key: string, value: string | number | boolean): Move => ({ do: 'set', key, value });
const row = (k: string) => ROWS.find(r => r.k === k)!;
const by = (k: string, d: number): Move => { const r = row(k), [a, z] = r.r!, v = valOf(st().doc!, r), now = typeof v === 'number' ? v : a; return set(k, +Math.min(z, Math.max(a, now + d)).toFixed(2)); };
const quoted = (q: string) => /["“'‘]([^"”'’]{1,16})["”'’]/.exec(q)?.[1];
type Recipe = [RegExp, (q: string, m: RegExpExecArray) => Omit<Answer, 'from'> | null];
const MARKS: Record<string, string> = { 'exclamation mark': '!', 'question mark': '?', comma: ',', 'full stop': '.', period: '.', hyphen: '-', dash: '-', underscore: '_', slash: '/', 'at sign': '@', hash: '#', 'dollar sign': '$', colon: ':', semicolon: ';', apostrophe: "'", 'plus sign': '+', 'equals sign': '=' };
const mark = (s: string) => MARKS[s.trim().toLowerCase().replace(/^(an?|the) /, '').replace(/ key$/, '')] ?? ([...s.trim().replace(/^(an?|the) /i, '').replace(/ key$/i, '')].length <= 2 ? s.trim().replace(/^(an?|the) /i, '').replace(/ key$/i, '') : quoted(s) ?? '');
const RECIPES: Recipe[] = [
  [/^(?!.*\b(remove|delete|hide|off)\b).*\bnumber row\b/, () => ({ say: 'The number row sits above the letters.', options: [opt('Show the number row', set('number_row', true)), opt('Make it taller', set('number_row', true), by('number_row_height', 6))] })],
  [/\b(remove|delete|hide|off)\b.*\bnumber row\b|\bnumber row\b.*\boff\b/, () => ({ say: 'You can bring it back the same way.', options: [opt('Turn the number row off', set('number_row', false))] })],
  [/\barrow (key|row)|\bcursor keys\b/, () => ({ say: 'WM Keyboard has a ready-made row of arrow keys.', options: [opt('Arrow keys row', set('arrow_row', true)), opt('Arrow keys row, on top', set('arrow_row', true), set('arrow_row_on_top', true))] })],
  [/\b(add|new|another|extra|insert|make|create)\b.*\brow\b/, () => ({ say: 'There is more than one kind of row. Pick the one you mean.', options: [opt('An empty row to fill yourself', { do: 'row', keys: [] }), opt('A row of punctuation', { do: 'row', keys: [...'!?-_/@#:;'].map(shows => ({ shows })) }), opt('The symbol row', set('symbol_row_enabled', true)), opt('An arrow keys row', set('arrow_row', true))] })],
  [/\b(?:add|put|insert)\b (.+?)(?: key)? (?:next to|beside|after|to the right of) (.+?)$/, (_, m) => { const l = nowLayer(), k = mark(m[1]), near = findKey(l, mark(m[2])); if (!k || !near) return null; const [r, i] = near.split(':').map(Number); return { say: `It goes just after ${mark(m[2])}. The other keys on that row get a little narrower.`, options: [opt(`Add ${k}`, { do: 'add', row: r + 1, index: i + 2, key: { shows: k } })] }; }],
  [/\b(?:add|put|get) (.+?) (?:on|to|under|as) (?:a |the )?(?:long press|hold|holding)(?: of| on| for)? (.+?)$|\bhold (.+?) (?:for|to type|to get) (.+?)$/, (_, m) => { const [c, on] = m[1] ? [mark(m[1]), mark(m[2])] : [mark(m[4]), mark(m[3])], l = nowLayer(), a = c && on && findKey(l, on); if (!a) return null; const [r, i] = a.split(':').map(Number), key = (r < 0 ? l.numberRow! : l.rows[r])[i]; if (key.longPress.includes(c)) return { say: `Holding ${on} already offers ${c}. You can have it come first.`, options: key.longPress[0] === c ? [] : [opt(`Put ${c} first`, { do: 'key', key: on, set: { hold: [c, ...key.longPress.filter((x: string) => x !== c)] } })] };
    return { say: `Holding ${on} will offer ${c} too.`, options: [opt(`Add ${c} to ${on}`, { do: 'key', key: on, set: { hold: [...new Set([...key.longPress, c])] } })] }; }],
  [/\b(delete|remove) (?:the )?(.+?) key\b/, (_, m) => { const k = mark(m[2]) || m[2], l = nowLayer(); return findKey(l, k) ? { say: 'The other keys on that row spread out to fill the gap.', options: [opt(`Delete ${k}`, { do: 'delete', keys: [k] })] } : null; }],
  [/\b(taller|bigger|larger|higher|increase)\b.*\b(keys?|keyboard|rows?)\b|\b(keys?|keyboard|rows?)\b.*\b(taller|bigger|larger|higher)\b/, () => ({ say: 'Key height changes every letter row together.', options: [opt('A little taller', by('key_height', 4)), opt('Much taller', by('key_height', 10))] })],
  [/\b(shorter|smaller|lower|less space)\b.*\b(keys?|keyboard|rows?)\b|\b(keys?|keyboard|rows?)\b.*\b(shorter|smaller|lower)\b/, () => ({ say: 'Key height changes every letter row together.', options: [opt('A little shorter', by('key_height', -4)), opt('Much shorter', by('key_height', -10))] })],
  [/\b(letters?|text|font|labels?)\b.*\b(bigger|larger|increase)\b|\b(bigger|larger|increase)\b.*\b(letters?|text|font|labels?)\b/, () => ({ say: 'This is the size of the letters on the keys.', options: [opt('Bigger letters', by('font_scale', 0.15)), opt('Bigger and bold', by('font_scale', 0.15), set('bold_key_labels', true))] })],
  [/\b(spac|gap|spread|apart)\w*\b.*\btool ?bar\b|\btool ?bar\b.*\b(spac|gap|spread|apart)/, () => ({ say: 'The toolbar can share out its width, or give each button a fixed width you choose.', options: [opt('Fixed width, wider buttons', set('toolbar_greedy', 'FIXED'), by('toolbar_tool_width', 8)), opt('Spread across the whole width', set('toolbar_greedy', 'SPREAD'))] })],
  [/\b(spac|gap|spread|apart)\w*\b.*\bkeys?\b|\bkeys?\b.*\b(spac|gap|spread|apart)/, () => ({ say: 'This is the gap between all the keys.', options: [opt('Wider gaps', by('key_gap_scale', 0.3)), opt('Narrower gaps', by('key_gap_scale', -0.3))] })],
  [/\bdark\b.*\b(theme|keyboard|mode)\b|\b(theme|keyboard|mode)\b.*\bdark\b/, () => ({ say: 'Two dark themes that come with WM Keyboard.', options: [opt('Deep sea', { do: 'theme', id: 'builtin_deep_sea' }), opt('Nord', { do: 'theme', id: 'builtin_nord' })] })],
];
export function builtIn(q: string): Answer | null {
  const s = q.trim().toLowerCase().replace(/[?!.]+$/, '');
  for (const [re, f] of RECIPES) { const m = re.exec(s); if (m) try { const a = f(q, m); if (a) return { ...a, options: a.options.map(o => ({ ...o, moves: o.moves.map(check) })), from: 'here' }; } catch { /* not this one */ } }
  return null;
}

// ---- settings that match the words
const SKIP = new Set('how do does i can you the a an to of in on for my me is it and or with that this what where when make change set turn please want would like from by be are have get put add new off more less so up down not any key keys keyboard setting settings'.split(' '));
const stem = (w: string) => w.replace(/(ings?|ed|es|s)$/, '');
export function matching(q: string, n: number): Row[] {
  const raw = q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1), ws = raw.filter(w => !SKIP.has(w)).map(stem), use = ws.length ? ws : raw.map(stem); if (!use.length) return [];
  return ROWS.map(r => { const name = `${r.n} ${r.w ?? ''} ${r.k.replace(/_/g, ' ')}`.toLowerCase(), rest = `${r.d ?? ''} ${P[r.h].n} ${r.p}`.toLowerCase(); let v = 0; for (const w of use) v += name.includes(w) ? 3 : rest.includes(w) ? 1 : 0; return [v + (v && r.l !== 2 ? 0.5 : 0), r] as const; }).filter(x => x[0] >= Math.min(3, use.length * 2)).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}

// ---- asking Claude
const line = (r: Row) => { const v = valOf(st().doc!, r); return [r.k, `"${r.n}"`, r.u === 'b' ? 'true/false' : r.u === 'c' ? r.o!.map(o => `${o[0]}=${o[1]}`).join('/') : r.u === 'n' ? `${r.r![0]} to ${r.r![1]} step ${r.r![2]} ${r.r![3]}` : 'open only', v === undefined ? '' : `now ${v}`, r.d ?? ''].filter(Boolean).join(' | '); };
const show = (k: Key) => { const n = k.label?.trim() || ACTIONS.find(a => JSON.stringify(a.action) === JSON.stringify(k.action))?.id || k.action.type; return n + (k.width !== 1 ? `(${k.width})` : '') + (k.longPress.length ? `[hold ${k.longPress.slice(0, 5).join('')}]` : ''); };
const grid = (l: Layer) => [...(l.numberRow ? [`r0 (number row): ${l.numberRow.map(show).join('  ')}`] : []), ...l.rows.map((r, i) => `r${i + 1}: ${r.map(show).join('  ')}`)].join('\n');
export function prompt(q: string, before: { q: string; a: string }[], tool: boolean): string {
  const s = st(), d = s.doc!, lo = layoutNow(d, s.layoutId);
  return `You answer questions inside WM Keyboard Studio, a phone app that edits the layouts, theme and settings of the WM Keyboard for Android. Work out what the person wants and answer with changes the app can make. The app shows them your words and your changes, then offers two buttons: do it for me, or show me how. Nothing changes until they press one, and everything can be undone.

Reply with one JSON object only, no other text:
{"say": "one to three short plain sentences", "options": [{"name": "a few words", "moves": [ ... ]}]}
Give one option when the wish is clear, and two to four when it could mean different things. Give an empty options list when this app can't do it, and say in "say" where it is done, only if you are sure. Never invent a setting key, an action id or a feature. Write in Australian English, in plain words, with no emojis, and keep "so", "nobody" and "nothing" out of it.

Moves:
{"do":"set","key":SETTING_KEY,"value":V}   use the stored value shown for a choice
{"do":"open","key":SETTING_KEY}   for a setting marked open only
{"do":"row","at":N,"keys":[KEY,...]}   a new row. at is its place counted from 1 under the number row; leave it out for the bottom. At most 8 rows
{"do":"add","row":N,"index":I,"key":KEY}   row 0 is the number row
{"do":"key","key":WHICH,"set":KEY}   only the parts that change. hold replaces the whole list
{"do":"move","key":WHICH,"row":N,"index":I}   {"do":"delete","keys":[WHICH,...]}
{"do":"theme","id":ID}   {"do":"layout","id":ID}
{"do":"colour","part":PART,"which":NAME,"colour":"#rrggbb"}   {"do":"shape","corners":0-28,"edge":0-4,"shape":"ROUNDED|SHARP|PILL|SQUIRCLE|CIRCLE|CUT|HEXAGON|OVAL"}
The key moves also take "layer". KEY is {"shows":text,"types":text if different,"width":1 is one letter,"hold":[texts],"swipe":{"up","down","left","right"},"does":ACTION_ID}. WHICH is what the key shows, or its place as r2k3. Moves run in order, and places count after the moves before them.

Layout in use here: ${lo.name}. Layers: ${layerNames(lo).map(x => `${x[0]} (${x[1]})`).join(', ')}. Now on ${s.layer}:
${grid(nowLayer())}

Themes: ${allThemes(d).map(t => `${t.id}=${t.name}`).join(', ')}. In use: ${s.themeId}.
Layouts: ${allLayouts(d).slice(0, 30).map(l => `${l.id}=${l.name}`).join(', ')}.
Colour parts: ${COLOURS.map(p => `${p.id} (${p.name}: ${p.f.map(f => f[1]).join(', ')})`).join('; ')}.
Action ids: ${ACTIONS.filter(a => !a.ask).map(a => `${a.id}=${a.name}`).join(', ')}.

Settings that match the words${tool ? '. There are 1,366 in all: call find_settings to look for others before you say one does not exist' : ', out of 1,366'}:
${matching([q, ...before.map(b => b.q)].join(' '), tool ? 30 : 60).map(line).join('\n') || '(none matched)'}
${before.length ? `\nEarlier in this conversation:\n${before.slice(-3).map(b => `They asked: ${b.q}\nYou answered: ${b.a}`).join('\n')}\n` : ''}
They ask: ${q}`;
}
/** Reads an answer, however it is wrapped, and checks every move in it. */
export function read(text: unknown): Answer {
  let x: any = text;
  if (typeof text === 'string') { const a = text.indexOf('{'), z = text.lastIndexOf('}'); if (a < 0 || z < a) throw new Error('That text has no answer in it. Copy Claude’s whole reply, then paste it here.'); try { x = JSON.parse(text.slice(a, z + 1)); } catch { throw new Error('That answer was cut short. Copy Claude’s whole reply, then paste it here.'); } }
  if (typeof x?.say !== 'string') throw new Error('That is not an answer this app can read.');
  const options: Option[] = [], bad: string[] = [];
  for (const o of Array.isArray(x.options) ? x.options.slice(0, 4) : []) try { const moves = (Array.isArray(o?.moves) ? o.moves : []).slice(0, 40).map(check); if (moves.length) options.push({ name: String(o.name ?? 'Do this').slice(0, 60), moves }); } catch (e) { bad.push((e as Error).message); }
  return { say: x.say.slice(0, 700) + (bad.length && !options.length ? `\n\nThis app could not use the changes it suggested. ${bad[0]}` : ''), options, from: 'claude' };
}
type Sample = { json(input: string, o: object): Promise<unknown>; limits(): Promise<{ tools?: unknown }> };
declare global { interface Window { claude?: { use(name: string): Promise<unknown> } } }
let got: Promise<Sample | null> | undefined;
/** Claude, where this page can reach it itself: on claude.ai, on the plan of whoever has it open. Null in the Android app. */
export const claude = () => (got ??= window.claude ? (window.claude.use('sample') as Promise<Sample | null>).catch(() => null) : Promise.resolve(null));
const WHY: Record<string, string> = { not_granted: 'Claude was not allowed for this page. Reload it to be asked again.', rate_limited: 'Claude is at its limit just now. Try again in a while.', session_expired: 'Sign in to Claude again, then try once more.', refused: 'Claude would not answer that one. Try other words.', sampling_disabled: 'Claude is not available on this account.', invalid_json: 'That answer came back unreadable. Ask it again.' };
export async function askClaude(q: string, before: { q: string; a: string }[], signal: AbortSignal): Promise<Answer> {
  const c = await claude(); if (!c) throw new Error('Claude can’t be reached from here.');
  const tools = !!(await c.limits().catch(() => null))?.tools;
  try {
    return read(await c.json(prompt(q, before, tools), { signal, cache: false, ...(tools ? { tools: [{ name: 'find_settings', description: 'Finds WM Keyboard settings by word. Returns up to 25 lines: key, name, values, value now, what it does.', inputSchema: { type: 'object', properties: { words: { type: 'string' } }, required: ['words'] }, execute: (i: any) => matching(String(i.words ?? ''), 25).map(line).join('\n') || 'No setting matches those words.' }] } : {}) }));
  } catch (e) { const code = (e as { code?: string }).code; if (code === 'cancelled') throw e; throw new Error(code ? WHY[code] ?? 'Claude did not answer. Try again.' : (e as Error).message); }
}
