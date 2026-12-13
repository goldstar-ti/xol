// How the popup's entries divide into rows, ported from AlternateRowsTest.kt. Entries fill rows in reading order.
export function evenRowSizes(count: number, rows: number): number[] {
  if (rows <= 0) return [];
  const base = Math.floor(count / rows), longer = count % rows;
  return Array.from({ length: rows }, (_, i) => i < longer ? base + 1 : base);
}

export function fixedAlternateRowSizes(count: number, columns: number, balanced: boolean): number[] {
  if (count <= 0 || columns <= 0) return [];
  const rows = Math.ceil(count / columns);
  return balanced ? evenRowSizes(count, rows) : Array.from({ length: rows }, (_, i) => Math.min(columns, count - i * columns));
}

function wrapped(widths: number[], limit: number): number[] {
  const rows: number[] = [];
  let count = 0, used = 0;
  for (const w of widths) {
    if (count > 0 && used + w > limit) { rows.push(count); count = 0; used = 0; }
    count++; used += w;
  }
  if (count > 0) rows.push(count);
  return rows;
}

export function alternateRowSizes(widths: number[], columns: number, limit: number, balanced = false): number[] {
  if (!widths.length) return [];
  if (columns > 0) return fixedAlternateRowSizes(widths.length, columns, balanced);
  const packed = wrapped(widths, limit);
  if (!balanced || packed.length < 2) return packed;
  const even = evenRowSizes(widths.length, packed.length);
  let start = 0;
  for (const n of even) {
    if (widths.slice(start, start + n).reduce((a, b) => a + b, 0) > limit) return packed;
    start += n;
  }
  return even;
}
