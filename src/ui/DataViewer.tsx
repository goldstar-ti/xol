// file: src/ui/DataViewer.tsx
// The Personal data card: one section of the backup in a tree, read-only until the person allows editing for that section.
import { removeAt, sections, setAt, sizeText, unlock, usePersonal } from '../lib/personal';
import { useStore } from '../lib/store';
import { useConfirm } from './Confirm';
import { JsonTree } from './JsonTree';
import { Head, Row, Tag } from './wb';

export function DataViewer() {
  const doc = useStore(s => s.doc), edit = useStore(s => s.edit), { show, selected } = usePersonal(), [dialog, ask] = useConfirm();
  if (!doc) return null;
  if (!show) return <p className="wb-empty">Personal data is hidden. Turn on Show personal data in the Your data card, then choose a section.</p>;
  const sec = sections(doc).find(x => x.name === selected);
  if (!sec) return <p className="wb-empty">Choose a section in the Your data card to read it here.</p>;
  const allow = async () => {
    const ok = await ask({ title: `Allow editing ${sec.name}?`, message: `This section holds your personal data. Changes go into your backup when you save it, and the phone does not check them. Undo reverts an edit. Do not change a value you do not understand.`, save: 'Allow editing' });
    if (ok === 'save') unlock(sec.name);
  };
  return <div className="xo-bleed">
    {dialog}
    <div className="xo-block xo-inset">
      <Head title={sec.name} note={`${sec.count.toLocaleString()} · ${sizeText(sec.size)}`}><Tag>{sec.editable ? 'Editable' : 'Read-only'}</Tag></Head>
      <Row label="Allow editing" set={sec.editable}>
        <input className="wb-toggle" type="checkbox" aria-label="Allow editing" checked={sec.editable} disabled={sec.editable} data-tip={sec.editable ? 'Undo the edits to go back to the original' : undefined} onChange={allow} />
      </Row>
    </div>
    <section className="xo-scroll">
      <JsonTree name={sec.name} value={sec.value} editable={sec.editable} onSet={(p, v) => edit(d => setAt(d, p, v))} onDelete={p => edit(d => removeAt(d, p))} />
    </section>
  </div>;
}
