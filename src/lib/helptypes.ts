// The help entry the interface reads. Mirrors scripts/helpgen/entry.schema.json; a test fails if the field names differ.
export type EntryStatus = 'draft' | 'checked' | 'flagged' | 'refused' | 'approved' | 'edited' | 'stale';

export type Entry = {
  id: string;
  title: string;
  kind: 'setting' | 'key' | 'concept' | 'action' | 'theme' | 'card';
  summary: string;
  tryIt: string;
  values?: { value: string; meaning: string }[];
  options?: { name: string; meaning: string }[];
  onOff?: { on: string; off: string };
  technical: string;
  path: string[];
  route: string | null;
  since: string | null;
  depends: string[];
  affects: string[];
  manual: { page: string; anchor: string }[];
  shots: string[];
  status: EntryStatus;
  confirmed: boolean;
  basis: string;
  reasons?: string[];
  generated?: Pick<Entry, 'summary' | 'tryIt'> & Partial<Pick<Entry, 'values' | 'options' | 'onOff'>>;
  previous?: Omit<Entry, 'previous'>;
  sourceHash: string;
};
