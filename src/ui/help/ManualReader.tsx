// The manual reader: contents, search and one page at a time with the reading controls. Shown in the Manual card and on a help panel's Manual tab.
import { useEffect, useMemo, useRef, useState } from 'react';
import { go as visit, back, forward, type Hist } from '../../lib/helpwin';
import { loadPage, type Page } from '../../lib/help';
import { loadIndex } from '../../lib/manualload';
import { groups, homeOf, ref, unref, type Entry } from '../../lib/manualnav';
import { useReading } from '../../lib/readstate';
import { IconBtn } from '../wb';
import { Concepts, Glossary, loadConcepts, type ConceptData } from './Concepts';
import { ManualContents } from './ManualContents';
import { SearchBox, SearchResults, useSearch, type Pick } from './ManualSearch';
import { ManualText, useDark, useShots } from './ManualText';
import { ReadingBar, ReadingToggle } from './ReadingBar';
import { ReadWrap } from './ReadingWrap';

const WEB = 'https://wmkeyboard.pages.dev/';

export function ManualReader({ start, onNav }: { start?: string; onNav?(path: string): void }) {
  const [list, setList] = useState<Entry[]>(), [data, setData] = useState<ConceptData>(), [hist, setHist] = useState<Hist>({ ids: [start ?? ''], at: 0 }), [menu, setMenu] = useState(false);
  const [got, setGot] = useState<{ path: string; page?: Page }>(), shots = useShots(), dark = useDark(), reading = useReading(s => s.open), box = useRef<HTMLDivElement>(null);
  const s = useSearch(data?.glossary ?? []), tree = useMemo(() => groups(list ?? []), [list]);
  useEffect(() => { void loadIndex().then(setList); void loadConcepts().then(setData); }, []);
  const [path, anchor] = unref(hist.ids[hist.at] || (list && homeOf(list)) || ''), real = !!path && !path.startsWith('@');
  useEffect(() => { if (!real) return; let live = true; void loadPage(path).then(page => live && setGot({ path, page })); return () => { live = false; }; }, [path, real]);
  useEffect(() => { if (real) onNav?.(path); }, [path, real]); // eslint-disable-line react-hooks/exhaustive-deps
  const here = got?.path === path ? got : undefined;
  useEffect(() => {
    const b = box.current, el = anchor && b?.querySelector(`[data-anchor="${CSS.escape(anchor)}"]`);
    if (b && (here || !real)) b.scrollTop = el ? el.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop : 0;
  }, [hist, here, real, anchor]);

  const open = (p: string, a = '') => { setHist(h => visit(h, ref(p, a))); setMenu(false); };
  const pick = ({ path: p, anchor: a }: Pick) => { s.setQ(''); open(p, a); };
  const body = !real ? (path === '@glossary' ? <Glossary key={anchor} data={data} start={anchor} /> : <Concepts data={data} />)
    : !here ? <p className="wb-intro">Loading the manual page.</p>
    : !here.page ? <p className="wb-intro">The manual page {path} was not found. Rebuild the manual pages and reload.</p>
    : <ReadWrap><ManualText nodes={here.page.body} shots={shots} dark={dark} go={open} />
      <p className="xo-mr-foot"><a className="xo-mt-link" href={`${WEB}${path === 'index' ? '' : `${path}/`}`} target="_blank" rel="noreferrer">Open this page on the web</a>
        <span>From the WM Keyboard manual, © 2026 Wasi Master, MIT licence.</span></p></ReadWrap>;
  return <div className="xo-mr" data-menu={menu ? '' : undefined}>
    <header className="xo-mr-bar">
      <span className="xo-mr-menu"><button className="wb-btn" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? 'Hide contents' : 'Show contents'}</button></span>
      <IconBtn bare icon="back" label="Go back" disabled={hist.at === 0} onClick={() => setHist(back)} />
      <IconBtn bare icon="forward" label="Go forward" disabled={hist.at === hist.ids.length - 1} onClick={() => setHist(forward)} />
      <SearchBox s={s} onPick={pick} />
      <ReadingToggle />
    </header>
    <div className="xo-mr-main">
      <ManualContents groups={tree} path={path} onGo={open} />
      <div ref={box} className="xo-mr-page">
        {reading && <ReadingBar />}
        {s.q.trim() ? <SearchResults s={s} onPick={pick} /> : body}
      </div>
    </div>
  </div>;
}
