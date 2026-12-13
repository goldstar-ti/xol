// One key's own fields, in the order a blank key has them. Never other document data.
import { BLANK_KEY } from '../schema/key.fields';
import type { Key } from './types';

export const exampleOf = (k: Key): Record<string, unknown> => Object.fromEntries(Object.keys(BLANK_KEY).filter(f => f in k).map(f => [f, k[f]]));
export const exampleText = (k: Key) => JSON.stringify(exampleOf(k), null, 2);
