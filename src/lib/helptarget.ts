// What the quick label says about a control. Pure: the layer reads these values from the element under the pointer.
export type Target = { help?: string; tip?: string; aria?: string; text?: string; value?: string | boolean | null; keys?: string; secret?: boolean };
export type Described = { line: string; rich: boolean };

const clean = (s?: string | null, max = 80) => { const t = s?.replace(/\s+/g, ' ').trim() ?? ''; return t.length > max ? `${t.slice(0, max - 1)}…` : t; };

export function describe({ help, tip, aria, text, value, keys, secret }: Target): Described {
  const name = clean(tip) || clean(aria) || clean(text), shown = secret ? '' : typeof value === 'boolean' ? (value ? 'On' : 'Off') : clean(value, 60);
  return { line: `${name}${shown ? `: ${shown}` : ''}${clean(keys) ? ` (${clean(keys)})` : ''}`, rich: !!help };
}
