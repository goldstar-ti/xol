// The Ask tools' data, taken from the running app: the manual search index and pages, help entries, the key bridge, the open file and the personal-data switch.
import { loadPage, sectionOf } from './help';
import { findEntry } from './helpfallback';
import { loadSearch } from './manualload';
import { usePersonal, sections } from './personal';
import { loadFields } from './redact';
import { search } from './search';
import { useStore } from './store';
import type { Data } from './asktools';

export const live: Data = {
  search: async q => { const ix = await loadSearch(); if (!ix) throw new Error('The manual search index did not load. Check the connection, then try again.'); return search(ix, q, 8); },
  page: async p => loadPage(p),
  section: sectionOf,
  entry: async id => (await findEntry(id)).entry,
  fields: loadFields,
  ctx: () => {
    const { doc, themeId } = useStore.getState();
    return { doc, themeId, personal: usePersonal.getState().show, sections: doc ? sections(doc) : [] };
  },
};
