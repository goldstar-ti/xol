// file: scripts/helpmap/screens.mjs
// Step 2: every settings row composable whose first argument is R.string.<res>, with the properties and setters its body reads.
const ROW = /\b([A-Za-z]\w*)\(\s*(?:\w+\s*=\s*)?(?:stringResource\(\s*)?R\.string\.(\w+)/g;
const DENY = /^(?:put|stringResource|getString|listOf|mapOf|pairOf|Text|SettingsGroup|SettingsScreen|Section\w*|ExpandableCard|ImportProposal|KeyActionOption|BuiltInToolText|Phrase|Command|Triple|Pair|to|Icon|ConfirmDeleteDialog|\w*Dialog|MenuItem|EditorMenuItem|Error|FeatureLibraryInfo|Snackbar\w*|toast\w*)$/;
const MAX = 2500;
const CHAIN = /(?<![\w.])([a-z]\w*(?:\.[a-z]\w*)+)/g;
const NAMED = /(?<![\w.])([a-z]\w*)\s*=(?![=>])/g;
const SETTER = /\.(set[A-Z]\w*|update[A-Z]\w*|toggle[A-Z]\w*|save[A-Z]\w*|pick[A-Z]\w*)\(/g;
const LOCAL = /\b[a-z]\w{2,}\b/g;

function extent(text, open) {
  let depth = 0, i = open;
  const walk = (o, c) => {
    for (; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') { i++; while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1; continue; }
      if (ch === o) depth++;
      else if (ch === c && --depth === 0) return i + 1;
    }
    return i;
  };
  const end = walk('(', ')');
  const rest = text.slice(end).match(/^\s*\{/);
  if (!rest) return end;
  i = end + rest[0].length - 1; depth = 0;
  return walk('{', '}');
}

const grab = (s, re, map) => [...s.matchAll(re)].map(map);

function locals(lines, from, ids) {
  const out = [];
  for (const id of ids) {
    const re = new RegExp(`\\bval\\s+${id}\\b(?:\\s*:[^=]+)?\\s*(?:=|by)`);
    for (let j = from; j >= 0 && j > from - 150; j--) {
      if (re.test(lines[j])) {
        const ind = lines[j].search(/\S/);
        let e = j + 1;
        while (e < lines.length && e < j + 8 && lines[e].search(/\S/) > ind) e++;
        out.push(lines.slice(j, e).join('\n'));
        break;
      }
    }
  }
  return out.join('\n');
}

export function rows(files) {
  const out = [];
  for (const f of files) {
    if (/SettingsSearch|SettingsRowIcons/.test(f.rel)) continue;
    for (const m of f.text.matchAll(ROW)) {
      if (DENY.test(m[1])) continue;
      const open = m.index + m[1].length;
      const body = f.text.slice(open, extent(f.text, open));
      if (body.length > MAX) continue;
      const line = f.text.slice(0, m.index).split('\n').length;
      const ids = [...new Set(body.match(LOCAL) ?? [])];
      const ctx = body + '\n' + locals(f.lines, line - 1, ids);
      out.push({
        res: m[2], comp: m[1], at: `${f.rel}:${line}`,
        setters: new Set(grab(ctx, SETTER, x => x[1])),
        chains: [...new Set(grab(ctx, CHAIN, x => x[1]).concat(grab(ctx, NAMED, x => x[1])))].map(c => c.split('.')),
      });
    }
  }
  return out;
}
