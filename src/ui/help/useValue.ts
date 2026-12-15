// The person's value (or the default) for a setting or theme entry, read from the open document.
import { fieldOf } from '../../lib/help';
import { read, type Read } from '../../lib/preview';
import { cur, useStore } from '../../lib/store';

export function useValue(id: string): Read | undefined {
  const doc = useStore(s => s.doc), theme = useStore(s => cur(s).theme);
  return doc && /^(setting|theme):/.test(id) ? read(doc, fieldOf(id), { theme }) : undefined;
}
