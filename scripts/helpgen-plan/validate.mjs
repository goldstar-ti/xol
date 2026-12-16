// A small JSON Schema validator: type, enum, required, properties, additionalProperties false, items, anyOf. Returns error strings with paths.
const kind = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
const is = (t, v) => t === 'integer' ? Number.isInteger(v) : kind(v) === t;

export function validate(schema, v, path = '$') {
  const errs = [];
  if (schema.anyOf && !schema.anyOf.some(s => !validate(s, v, path).length)) errs.push(`${path}: matches none of the allowed shapes`);
  if (schema.type) {
    const types = [].concat(schema.type);
    if (!types.some(t => is(t, v))) return [...errs, `${path}: expected ${types.join(' or ')}, got ${kind(v)}`];
  }
  if (schema.enum && !schema.enum.includes(v)) errs.push(`${path}: ${JSON.stringify(v)} is not one of ${schema.enum.map(e => JSON.stringify(e)).join(', ')}`);
  if (kind(v) === 'object') {
    for (const k of schema.required ?? []) if (!(k in v)) errs.push(`${path}: missing required ${k}`);
    for (const [k, s] of Object.entries(schema.properties ?? {})) if (k in v) errs.push(...validate(s, v[k], `${path}.${k}`));
    if (schema.additionalProperties === false) for (const k of Object.keys(v)) if (!(k in (schema.properties ?? {}))) errs.push(`${path}: unexpected property ${k}`);
  }
  if (kind(v) === 'array' && schema.items) v.forEach((x, i) => errs.push(...validate(schema.items, x, `${path}[${i}]`)));
  return errs;
}
