/** Pretvara niz objekata u CSV string (za Excel — odvojen tačka-zapetom, UTF-8 BOM). */
export function toCsv(rows: Record<string, unknown>[], headers?: { key: string; label: string }[]): string {
  if (!rows.length) return '';
  const cols = headers ?? Object.keys(rows[0]).map((k) => ({ key: k, label: k }));
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return s.includes(';') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.map((c) => esc(c.label)).join(';')];
  for (const r of rows) lines.push(cols.map((c) => esc(r[c.key])).join(';'));
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[], headers?: { key: string; label: string }[]) {
  const blob = new Blob([toCsv(rows, headers)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
