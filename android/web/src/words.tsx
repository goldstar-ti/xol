// Your own words for dictation: names and terms it should listen for, sent with each phrase to whichever engine takes them.
import { useState } from 'react';
import { bridge } from './bridge';
import { useStore } from './core/store';
import { WORDS, wordsOf } from './packs';
import { Pic } from './settings';
import { st, toast } from './state';

export function Words() {
  const kept = useStore(s => String(s.doc!.settings[WORDS]?.value ?? '')), [text, setText] = useState(kept), [was, setWas] = useState(kept), n = wordsOf(text).length;
  if (kept !== was) { setWas(kept); setText(kept); }   // undone, or changed somewhere else
  const keep = () => { const v = wordsOf(text).join(', '); if (v !== kept) st().edit(d => { if (v || st().base!.settings[WORDS]) d.settings[WORDS] = { type: 'string', value: v }; else delete d.settings[WORDS]; }); setText(v); };
  const lang = () => { bridge.buzz(); const why = bridge.link('voice?setting=voice_languages_title'); if (why) toast(why === 'web' ? 'In the app this opens its page in WM Keyboard.' : why); };
  return <div className="words"><label htmlFor="my-words"><b>Your words</b><span>{n ? `${n} word${n > 1 ? 's' : ''}` : 'None yet'}</span></label>
    <textarea id="my-words" rows={3} value={text} placeholder="Names, places and terms it gets wrong, with commas between" autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={e => setText(e.target.value)} onBlur={keep} />
    <p>{n > 100 ? 'Gemini reads the first 100 best, so put the ones that matter most first.' : 'These go first, ahead of the words you type often. Gemini reads up to 100 best.'}</p>
    <button className="tag" onClick={lang}><Pic id="_open" s={16} />The language it listens for</button></div>;
}
