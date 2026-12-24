// file: src/lib/types.ts
export type Obj = Record<string, any>;
export type Pref = { type: 'boolean' | 'int' | 'long' | 'float' | 'string' | 'stringSet'; value: any };
export type Key = Obj & { label: string | null; width: number; rowSpan: number; action: Obj & { type: string }; longPress: string[]; flick: Obj };
export type Layer = Obj & { rows: Key[][]; numberRow: Key[] | null };
export type Layout = Obj & { id: string; name: string; layers: Record<string, Layer> };
export type Theme = Obj & { id: string; name: string; keyOverrides: Record<string, Obj>; assets: Record<string, string> };
export type Doc = {
  kind: 'config' | 'layouts' | 'theme';
  env: Obj;                          // envelope fields: format, version, appVersion, appVersionName, icons
  settings: Record<string, Pref>;    // sections.settings of a config, else {}
  themes: Theme[];
  layouts: Layout[];                 // parsed from settings.custom_layouts.value in a config
  partial?: boolean;                 // a settings backup started beside a layouts file: serialise writes only sections.settings
  extra: Record<string, any>;        // personal sections the person unlocked for editing; serialise takes these before the opaque copy
};
export type Field = { k: string; t: 'colour' | 'float' | 'int' | 'bool' | 'enum' | 'text' | 'json'; g: string; opts?: string[]; nullable?: boolean };
